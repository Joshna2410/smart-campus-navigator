import QRCode from 'qrcode';
import { CAMPUS_META, CATEGORIES } from '../data/campusData';
import { CampusBuilding } from '../types/campus';

const STORAGE_KEY = 'viit_qr_base_url';

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return '';
  }
}

export function isLocalhostUrl(url: string): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host.endsWith('.local');
  } catch {
    return false;
  }
}

export function getEnvProductionBaseUrl(): string {
  const envVal = (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined) ?? '';
  return normalizeBaseUrl(envVal);
}

export function getSavedQrBaseUrl(): string {
  try {
    return normalizeBaseUrl(window.localStorage.getItem(STORAGE_KEY) ?? '');
  } catch {
    return '';
  }
}

export function saveQrBaseUrl(url: string): void {
  try {
    const cleaned = normalizeBaseUrl(url);
    if (cleaned) {
      window.localStorage.setItem(STORAGE_KEY, cleaned);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Resolves the active QR code base URL:
 * 1. User-saved URL in localStorage (via QR Codes settings bar)
 * 2. VITE_PUBLIC_APP_URL env var (configured at build/deploy time)
 * 3. Current window.location.origin (auto-uses deployed domain; flagged if localhost)
 */
export function resolveInitialQrBaseUrl(): string {
  const saved = getSavedQrBaseUrl();
  if (saved) return saved;
  const envUrl = getEnvProductionBaseUrl();
  if (envUrl) return envUrl;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return normalizeBaseUrl(window.location.origin);
  }
  return '';
}

/**
 * Builds a deep link reusing the app's existing `/map?dest=...` and `/map?from=...&to=...` patterns.
 */
export function buildLocationQrUrl(baseUrl: string, destId: string, fromId?: string): string {
  const base = normalizeBaseUrl(baseUrl);
  const path =
    fromId && fromId !== destId
      ? `/map?from=${encodeURIComponent(fromId)}&to=${encodeURIComponent(destId)}`
      : `/map?dest=${encodeURIComponent(destId)}`;
  return base ? `${base}${path}` : path;
}

export async function generateQrDataUrl(url: string, size = 360): Promise<string> {
  return QRCode.toDataURL(url, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0a1628',
      light: '#ffffff',
    },
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Generates a print-ready labeled PNG card for a single campus location QR code.
 */
export async function generateLabeledQrPngBlob(
  building: CampusBuilding,
  url: string
): Promise<Blob> {
  const width = 720;
  const height = 900;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const cat = CATEGORIES[building.category];
  const isPathPending = !building.entryNodeId;

  // Background card
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Outer border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);

  // Navy header band
  ctx.fillStyle = '#0a1628';
  ctx.fillRect(0, 0, width, 150);

  // Category accent bar
  ctx.fillStyle = isPathPending ? '#d97706' : cat.color;
  ctx.fillRect(0, 150, width, 10);

  // Header brand text
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VIIT SMART CAMPUS NAVIGATOR', width / 2, 52);

  // Short code & category pill text
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${cat.label} · ${building.shortCode}`, width / 2, 88);

  // Path pending note in header if applicable
  ctx.fillStyle = isPathPending ? '#fcd34d' : '#94a3b8';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    isPathPending ? 'Scan to view location (Walking path pending)' : 'Scan for map details & walking directions',
    width / 2,
    122
  );

  // QR image centered
  const qrSize = 460;
  const qrDataUrl = await generateQrDataUrl(url, qrSize);
  const qrImg = await loadImage(qrDataUrl);
  const qrX = (width - qrSize) / 2;
  const qrY = 195;

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.strokeRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // Location name (wrapped if long)
  ctx.fillStyle = '#0f2140';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  const words = building.name.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > width - 80) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  let textY = 716;
  for (const line of lines.slice(0, 2)) {
    ctx.fillText(line, width / 2, textY);
    textY += 40;
  }

  // Deep link subtitle
  ctx.fillStyle = '#475569';
  ctx.font = '500 16px ui-monospace, SFMono-Regular, monospace';
  const maxUrl = url.length > 54 ? `${url.slice(0, 51)}...` : url;
  ctx.fillText(maxUrl, width / 2, height - 86);

  // Footer campus line
  ctx.fillStyle = '#64748b';
  ctx.font = '500 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${CAMPUS_META.name} · ${CAMPUS_META.location}`, width / 2, height - 42);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export QR PNG blob'));
    }, 'image/png');
  });
}

export async function generateWebsiteQrPngBlob(websiteUrl: string): Promise<Blob> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // White poster background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Outer poster frame
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  // Navy header band
  ctx.fillStyle = '#0a1628';
  ctx.fillRect(0, 0, width, 240);

  // Cyan accent bar
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(0, 240, width, 16);

  // Header brand title
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VIGNAN’S INSTITUTE OF INFORMATION TECHNOLOGY', width / 2, 82);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, -apple-system, sans-serif';
  ctx.fillText('VIIT Smart Campus Navigator', width / 2, 152);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('Duvvada, Visakhapatnam · Maps · Routes · Rooms · 360° Views', width / 2, 202);

  // QR code centered
  const qrSize = 640;
  const qrDataUrl = await generateQrDataUrl(websiteUrl, qrSize);
  const qrImg = await loadImage(qrDataUrl);
  const qrX = (width - qrSize) / 2;
  const qrY = 330;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(qrX - 32, qrY - 32, qrSize + 64, qrSize + 64);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(qrX - 32, qrY - 32, qrSize + 64, qrSize + 64);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // Call to action
  ctx.fillStyle = '#0f2140';
  ctx.font = 'bold 44px system-ui, -apple-system, sans-serif';
  ctx.fillText('Scan to Explore VIIT Campus', width / 2, 1085);

  ctx.fillStyle = '#475569';
  ctx.font = '500 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('Find rooms, walking directions, voice guidance & panoramas', width / 2, 1138);

  // Exact website URL
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 26px ui-monospace, SFMono-Regular, monospace';
  const displayUrl = websiteUrl.length > 48 ? `${websiteUrl.slice(0, 45)}...` : websiteUrl;
  ctx.fillText(displayUrl, width / 2, 1218);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Poster-ready QR Code · Opens Navigator Homepage', width / 2, 1280);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate website QR poster PNG'));
    }, 'image/png');
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
}

// Minimal pure-JS CRC32 + uncompressed STORE ZIP writer (zero extra dependencies)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBlob(files: Array<{ name: string; data: Uint8Array }>): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = file.data;
    const crc = crc32(data);

    // Local file header (30 bytes + name)
    const lh = new DataView(new ArrayBuffer(30 + nameBytes.length));
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(4, 20, true);
    lh.setUint16(6, 0, true);
    lh.setUint16(8, 0, true); // STORE
    lh.setUint16(10, 0, true);
    lh.setUint16(12, 0, true);
    lh.setUint32(14, crc, true);
    lh.setUint32(18, data.length, true);
    lh.setUint32(22, data.length, true);
    lh.setUint16(26, nameBytes.length, true);
    lh.setUint16(28, 0, true);
    new Uint8Array(lh.buffer).set(nameBytes, 30);

    const lhBytes = new Uint8Array(lh.buffer);
    localParts.push(lhBytes, data);

    // Central directory header (46 bytes + name)
    const ch = new DataView(new ArrayBuffer(46 + nameBytes.length));
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint16(8, 0, true);
    ch.setUint16(10, 0, true);
    ch.setUint16(12, 0, true);
    ch.setUint16(14, 0, true);
    ch.setUint32(16, crc, true);
    ch.setUint32(20, data.length, true);
    ch.setUint32(24, data.length, true);
    ch.setUint16(28, nameBytes.length, true);
    ch.setUint16(30, 0, true);
    ch.setUint16(32, 0, true);
    ch.setUint16(34, 0, true);
    ch.setUint16(36, 0, true);
    ch.setUint32(38, 0, true);
    ch.setUint32(42, offset, true);
    new Uint8Array(ch.buffer).set(nameBytes, 46);

    centralParts.push(new Uint8Array(ch.buffer));
    offset += lhBytes.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true);
  eocd.setUint16(4, 0, true);
  eocd.setUint16(6, 0, true);
  eocd.setUint16(8, files.length, true);
  eocd.setUint16(10, files.length, true);
  eocd.setUint32(12, centralSize, true);
  eocd.setUint32(16, offset, true);
  eocd.setUint16(20, 0, true);

  const parts: BlobPart[] = [...localParts, ...centralParts, new Uint8Array(eocd.buffer)].map(
    (u8) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer
  );
  return new Blob(parts, {
    type: 'application/zip',
  });
}
