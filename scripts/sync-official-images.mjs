import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'approved-images.config.json');

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const FORCE = args.includes('--force');
const onlyArg = args.find((a) => a.startsWith('--only='));
const ONLY_IDS = onlyArg
  ? new Set(
      onlyArg
        .slice('--only='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    )
  : null;

/**
 * Pure-Node binary image header + trailer validator (zero extra dependencies).
 * Verifies PNG/JPEG magic bytes, integrity trailer, and extracts real pixel dimensions
 * so HTML error pages saved with image extensions are always rejected.
 */
function inspectImageBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 32) {
    return { valid: false, reason: 'Buffer too small to be a valid image' };
  }

  // PNG validation: signature + IHDR chunk + IEND trailer
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.subarray(0, 8).equals(pngSig)) {
    const chunkType = buf.subarray(12, 16).toString('ascii');
    if (chunkType !== 'IHDR') {
      return { valid: false, reason: 'PNG missing IHDR header' };
    }
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const hasIend = buf.subarray(Math.max(0, buf.length - 16)).includes(Buffer.from('IEND'));
    if (width === 0 || height === 0) {
      return { valid: false, reason: 'PNG has zero pixel dimensions' };
    }
    if (!hasIend) {
      return { valid: false, reason: 'PNG missing IEND trailer (truncated download)' };
    }
    return { valid: true, format: 'image/png', width, height };
  }

  // JPEG validation: SOI (FF D8) + SOF dimension marker + EOI (FF D9)
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    const endsCleanly = buf[buf.length - 2] === 0xff && buf[buf.length - 1] === 0xd9;
    let offset = 2;
    let width = 0;
    let height = 0;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = buf[offset + 1];
      if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      const segLen = buf.readUInt16BE(offset + 2);
      if (segLen < 2) break;
      // SOF0 / SOF1 / SOF2 frame headers contain real height & width
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        height = buf.readUInt16BE(offset + 5);
        width = buf.readUInt16BE(offset + 7);
        break;
      }
      offset += 2 + segLen;
    }
    if (width === 0 || height === 0) {
      return { valid: false, reason: 'JPEG missing readable SOF width/height header' };
    }
    if (!endsCleanly) {
      return { valid: false, reason: 'JPEG missing EOI trailer FF D9 (truncated download)' };
    }
    return { valid: true, format: 'image/jpeg', width, height };
  }

  return { valid: false, reason: 'File signature is neither valid JPEG nor PNG' };
}

function extensionMatchesMime(filename, mime) {
  const ext = path.extname(filename).toLowerCase();
  if (mime === 'image/png') return ext === '.png';
  if (mime === 'image/jpeg') return ext === '.jpg' || ext === '.jpeg';
  return false;
}

async function downloadAndValidate(asset, outDir) {
  const targetPath = path.join(outDir, asset.filename);

  if (!FORCE && fs.existsSync(targetPath)) {
    const existingBuf = fs.readFileSync(targetPath);
    const info = inspectImageBuffer(existingBuf);
    if (info.valid && extensionMatchesMime(asset.filename, info.format)) {
      return {
        ok: true,
        skippedExisting: true,
        localPath: `/images/official/${asset.filename}`,
        mime: info.format,
        bytes: existingBuf.length,
        width: info.width,
        height: info.height,
      };
    }
  }

  const res = await fetch(asset.originalUrl, {
    signal: AbortSignal.timeout(25000),
    headers: { 'User-Agent': 'VIIT-Smart-Campus-Navigator-Approved-Sync/1.0' },
  });

  if (res.status !== 200) {
    return { ok: false, reason: `HTTP ${res.status}` };
  }

  const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (contentType !== 'image/jpeg' && contentType !== 'image/png') {
    return { ok: false, reason: `Unexpected Content-Type: "${contentType}"` };
  }

  if (!extensionMatchesMime(asset.filename, contentType)) {
    return {
      ok: false,
      reason: `Filename extension "${path.extname(asset.filename)}" does not match server MIME "${contentType}"`,
    };
  }

  const expectedLen = Number(res.headers.get('content-length') || 0);
  const buf = Buffer.from(await res.arrayBuffer());

  if (buf.length === 0) {
    return { ok: false, reason: 'Downloaded 0 bytes' };
  }
  if (expectedLen > 0 && buf.length !== expectedLen) {
    return { ok: false, reason: `Byte mismatch: got ${buf.length}, expected ${expectedLen}` };
  }

  const decoded = inspectImageBuffer(buf);
  if (!decoded.valid) {
    return { ok: false, reason: `Image decode validation failed: ${decoded.reason}` };
  }

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(targetPath, buf);

  return {
    ok: true,
    skippedExisting: false,
    localPath: `/images/official/${asset.filename}`,
    mime: decoded.format,
    bytes: buf.length,
    width: decoded.width,
    height: decoded.height,
  };
}

async function main() {
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  const outDir = path.join(ROOT, config.outputDir);
  const statusPath = path.join(ROOT, config.statusOutputFile);

  let approvedCount = 0;
  let skippedUnapproved = 0;
  let downloadedCount = 0;
  let validatedExisting = 0;
  let failedCount = 0;

  const activeAssets = {};

  console.log(`\nVIIT Official Image Sync (${DRY_RUN ? 'DRY RUN — no downloads' : 'LIVE MODE'})`);
  console.log(`Total cataloged assets: ${config.assets.length}`);
  console.log(`Target directory:       ${outDir}`);
  console.log('------------------------------------------------------------------------');

  for (const asset of config.assets) {
    if (ONLY_IDS && !ONLY_IDS.has(asset.id)) continue;

    if (!asset.approved) {
      skippedUnapproved++;
      console.log(`[SKIP · AWAITING PERMISSION] ${asset.id.padEnd(26)} -> ${asset.filename}`);
      continue;
    }

    approvedCount++;
    if (DRY_RUN) {
      console.log(`[READY · APPROVED]           ${asset.id.padEnd(26)} -> ${asset.filename} (${asset.expectedMime})`);
      continue;
    }

    try {
      const result = await downloadAndValidate(asset, outDir);
      if (!result.ok) {
        failedCount++;
        console.log(`[FAIL] ${asset.id}: ${result.reason}`);
        continue;
      }

      if (result.skippedExisting) {
        validatedExisting++;
        console.log(
          `[VALID · EXISTING] ${asset.id.padEnd(26)} ${result.width}x${result.height} ${result.mime} (${result.bytes} B)`
        );
      } else {
        downloadedCount++;
        console.log(
          `[DOWNLOADED & VERIFIED] ${asset.id.padEnd(21)} ${result.width}x${result.height} ${result.mime} (${result.bytes} B)`
        );
      }

      activeAssets[asset.id] = {
        localPath: result.localPath,
        mime: result.mime,
        bytes: result.bytes,
        width: result.width,
        height: decodedOrZero(result.height),
        approvedBy: asset.approvedBy || 'User confirmed permission',
        approvedDate: asset.approvedDate || new Date().toISOString().slice(0, 10),
        attribution: asset.attribution,
        sourcePage: asset.sourcePage,
      };
    } catch (err) {
      failedCount++;
      console.log(`[ERROR] ${asset.id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  console.log('------------------------------------------------------------------------');
  console.log(
    `Summary: approved=${approvedCount} | awaiting-permission=${skippedUnapproved} | downloaded=${downloadedCount} | existing-valid=${validatedExisting} | failed=${failedCount}`
  );

  if (!DRY_RUN) {
    const statusPayload = {
      generatedAt: new Date().toISOString(),
      copyrightNotice: config.copyrightNotice,
      totalDiscovered: config.assets.length,
      approvedCount: Object.keys(activeAssets).length,
      awaitingPermissionCount: config.assets.length - Object.keys(activeAssets).length,
      assets: activeAssets,
    };
    fs.writeFileSync(statusPath, JSON.stringify(statusPayload, null, 2) + '\n', 'utf8');
    console.log(`Updated manifest status file: ${statusPath}`);
  } else {
    console.log('Dry run complete — zero files downloaded, zero files modified.');
  }

  if (failedCount > 0) process.exitCode = 1;
}

function decodedOrZero(n) {
  return Number.isFinite(n) ? n : 0;
}

main();
