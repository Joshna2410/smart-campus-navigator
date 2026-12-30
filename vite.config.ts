import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const MAX_BODY_BYTES = 64 * 1024;

function isValidPercent(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
}

function round1(value: number): number {
  return Number(value.toFixed(1));
}

function createHotspotCalibrationPlugin(): Plugin {
  return {
    name: 'viit-hotspot-calibration-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__dev/save-hotspots', (req, res) => {
        res.setHeader('Content-Type', 'application/json');

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed. Use POST.' }));
          return;
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;
        let aborted = false;

        req.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > MAX_BODY_BYTES) {
            aborted = true;
            res.statusCode = 413;
            res.end(JSON.stringify({ ok: false, error: 'Payload too large.' }));
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });

        req.on('end', () => {
          if (aborted) return;

          let parsed: unknown;
          try {
            parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: 'Invalid JSON body.' }));
            return;
          }

          if (
            !parsed ||
            typeof parsed !== 'object' ||
            !('hotspots' in parsed) ||
            typeof (parsed as { hotspots: unknown }).hotspots !== 'object' ||
            (parsed as { hotspots: unknown }).hotspots === null ||
            Array.isArray((parsed as { hotspots: unknown }).hotspots)
          ) {
            res.statusCode = 400;
            res.end(
              JSON.stringify({ ok: false, error: 'Expected body shape { hotspots: Record<id, { x, y }> }.' })
            );
            return;
          }

          const incoming = (parsed as { hotspots: Record<string, unknown> }).hotspots;
          const entries = Object.entries(incoming);
          if (entries.length === 0) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: 'No hotspots provided.' }));
            return;
          }

          const rootDir = server.config.root;
          const configPath = path.resolve(rootDir, 'scripts/approved-images.config.json');
          const manifestPath = path.resolve(rootDir, 'src/data/imageManifest.ts');

          let configText: string;
          let manifestText: string;
          let configJson: { assets?: Array<{ id: string; hotspotPercent: { x: number; y: number } | null }> };

          try {
            configText = fs.readFileSync(configPath, 'utf8');
            manifestText = fs.readFileSync(manifestPath, 'utf8');
            configJson = JSON.parse(configText);
          } catch (err) {
            res.statusCode = 500;
            res.end(
              JSON.stringify({
                ok: false,
                error: `Failed to read manifest files: ${err instanceof Error ? err.message : String(err)}`,
              })
            );
            return;
          }

          const validHotspotIds = new Set(
            (configJson.assets ?? []).filter((a) => a.hotspotPercent !== null).map((a) => a.id)
          );

          const normalized = new Map<string, { x: number; y: number }>();
          for (const [assetId, rawCoords] of entries) {
            if (!validHotspotIds.has(assetId)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: `Unknown or non-hotspot asset ID: ${assetId}` }));
              return;
            }
            if (
              !rawCoords ||
              typeof rawCoords !== 'object' ||
              !isValidPercent((rawCoords as { x?: unknown }).x) ||
              !isValidPercent((rawCoords as { y?: unknown }).y)
            ) {
              res.statusCode = 400;
              res.end(
                JSON.stringify({
                  ok: false,
                  error: `Invalid coordinates for ${assetId}. Expected finite x, y in 0..100.`,
                })
              );
              return;
            }
            normalized.set(assetId, {
              x: round1((rawCoords as { x: number }).x),
              y: round1((rawCoords as { y: number }).y),
            });
          }

          let nextConfigText = configText;
          let nextManifestText = manifestText;
          const updatedIds: string[] = [];

          for (const [assetId, coords] of normalized) {
            const xStr = coords.x.toFixed(1);
            const yStr = coords.y.toFixed(1);
            const escapedId = assetId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

            // Update only the matching asset's hotspotPercent in scripts/approved-images.config.json
            const configRegex = new RegExp(
              `("id":\\s*"${escapedId}"[\\s\\S]*?"hotspotPercent":\\s*\\{\\s*"x":\\s*)-?\\d+(?:\\.\\d+)?(,\\s*"y":\\s*)-?\\d+(?:\\.\\d+)?(\\s*\\})`
            );
            if (!configRegex.test(nextConfigText)) {
              res.statusCode = 422;
              res.end(
                JSON.stringify({ ok: false, error: `Could not locate hotspotPercent for ${assetId} in config JSON.` })
              );
              return;
            }
            nextConfigText = nextConfigText.replace(configRegex, `$1${xStr}$2${yStr}$3`);

            // Update only the matching asset's hotspotPercent in src/data/imageManifest.ts
            const manifestRegex = new RegExp(
              `(id:\\s*'${escapedId}'[\\s\\S]*?hotspotPercent:\\s*\\{\\s*x:\\s*)-?\\d+(?:\\.\\d+)?(,\\s*y:\\s*)-?\\d+(?:\\.\\d+)?(\\s*\\})`
            );
            if (!manifestRegex.test(nextManifestText)) {
              res.statusCode = 422;
              res.end(
                JSON.stringify({ ok: false, error: `Could not locate hotspotPercent for ${assetId} in imageManifest.ts.` })
              );
              return;
            }
            nextManifestText = nextManifestText.replace(manifestRegex, `$1${xStr}$2${yStr}$3`);
            updatedIds.push(assetId);
          }

          try {
            // Confirm updated JSON remains valid before writing either file
            JSON.parse(nextConfigText);
            fs.writeFileSync(configPath, nextConfigText, 'utf8');
            fs.writeFileSync(manifestPath, nextManifestText, 'utf8');
          } catch (err) {
            res.statusCode = 500;
            res.end(
              JSON.stringify({
                ok: false,
                error: `Failed to write updated coordinates: ${err instanceof Error ? err.message : String(err)}`,
              })
            );
            return;
          }

          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true, updatedCount: updatedIds.length, updatedIds }));
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [createHotspotCalibrationPlugin()],
  esbuild: {
    jsx: 'automatic',
  },
  server: {
    port: 5173,
    open: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          leaflet: ['leaflet'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
