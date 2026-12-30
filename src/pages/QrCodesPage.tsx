import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  MapPin,
  Navigation,
  Printer,
  QrCode,
  RotateCcw,
  Search,
} from 'lucide-react';
import { PrototypeFooter } from '../components/PrototypeFooter';
import { useCampusData } from '../context/CampusDataContext';
import {
  CAMPUS_META,
  CATEGORIES,
  CATEGORY_LIST,
} from '../data/campusData';
import { getCategoryIcon } from '../lib/icons';
import {
  buildLocationQrUrl,
  buildZipBlob,
  generateLabeledQrPngBlob,
  generateQrDataUrl,
  generateWebsiteQrPngBlob,
  getEnvProductionBaseUrl,
  isLocalhostUrl,
  normalizeBaseUrl,
  resolveInitialQrBaseUrl,
  saveQrBaseUrl,
  triggerBlobDownload,
} from '../lib/qrNavigation';
import { CampusBuilding, LocationCategory } from '../types/campus';

export const QrCodesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { buildings } = useCampusData();
  const [baseUrlInput, setBaseUrlInput] = useState(() => resolveInitialQrBaseUrl());
  const [activeBaseUrl, setActiveBaseUrl] = useState(() => resolveInitialQrBaseUrl());
  const [fromLocationId, setFromLocationId] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<LocationCategory | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(
    () => searchParams.get('loc') || buildings[0]?.id || 'adm'
  );
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [websiteQrDataUrl, setWebsiteQrDataUrl] = useState('');
  const [websiteBusy, setWebsiteBusy] = useState(false);

  const envUrl = getEnvProductionBaseUrl();
  const usingLocalhost = isLocalhostUrl(activeBaseUrl);
  // Strict guard for the poster-ready whole-website QR:
  // ONLY generate when a real non-localhost public deployment URL is configured.
  const publicWebsiteUrl = activeBaseUrl && !isLocalhostUrl(activeBaseUrl) ? activeBaseUrl : '';

  useEffect(() => {
    let cancelled = false;
    if (!publicWebsiteUrl) {
      setWebsiteQrDataUrl('');
      return;
    }
    generateQrDataUrl(publicWebsiteUrl, 480)
      .then((url) => {
        if (!cancelled) setWebsiteQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setWebsiteQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [publicWebsiteUrl]);

  const handleDownloadWebsiteQr = async () => {
    if (!publicWebsiteUrl) return;
    setWebsiteBusy(true);
    try {
      const blob = await generateWebsiteQrPngBlob(publicWebsiteUrl);
      triggerBlobDownload(blob, 'viit-smart-campus-navigator-qr-poster.png');
    } finally {
      setWebsiteBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return buildings.filter((b) => {
      if (category !== 'all' && b.category !== category) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.shortCode.toLowerCase().includes(q) ||
        CATEGORIES[b.category].label.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q)
      );
    });
  }, [buildings, query, category]);

  const selectedBuilding = useMemo(
    () =>
      buildings.find((b) => b.id === selectedId) ??
      filtered[0] ??
      buildings[0],
    [buildings, selectedId, filtered]
  );

  // Generate QR data URLs for all live buildings whenever dataset, base URL, or optional start location changes
  useEffect(() => {
    let cancelled = false;
    async function generateAll() {
      const next: Record<string, string> = {};
      await Promise.all(
        buildings.map(async (b) => {
          const url = buildLocationQrUrl(activeBaseUrl, b.id, fromLocationId || undefined);
          next[b.id] = await generateQrDataUrl(url, 320);
        })
      );
      if (!cancelled) setQrMap(next);
    }
    generateAll();
    return () => {
      cancelled = true;
    };
  }, [buildings, activeBaseUrl, fromLocationId]);

  const handleApplyBaseUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeBaseUrl(baseUrlInput);
    if (!cleaned) {
      setUrlError('Enter a valid http:// or https:// base URL (e.g. https://viit-nav.example.com).');
      return;
    }
    setUrlError(null);
    setActiveBaseUrl(cleaned);
    setBaseUrlInput(cleaned);
    saveQrBaseUrl(cleaned);
  };

  const handleResetBaseUrl = () => {
    saveQrBaseUrl('');
    const fallback = envUrl || window.location.origin;
    setActiveBaseUrl(fallback);
    setBaseUrlInput(fallback);
    setUrlError(null);
  };

  const handleDownloadSingle = async (b: CampusBuilding) => {
    setDownloadingId(b.id);
    try {
      const url = buildLocationQrUrl(activeBaseUrl, b.id, fromLocationId || undefined);
      const blob = await generateLabeledQrPngBlob(b, url);
      const suffix = fromLocationId && fromLocationId !== b.id ? `-from-${fromLocationId}` : '';
      triggerBlobDownload(blob, `viit-qr-${b.id}${suffix}.png`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAllZip = async () => {
    setBulkBusy(true);
    try {
      const files: Array<{ name: string; data: Uint8Array }> = [];
      for (const b of buildings) {
        const url = buildLocationQrUrl(activeBaseUrl, b.id, fromLocationId || undefined);
        const blob = await generateLabeledQrPngBlob(b, url);
        const buf = new Uint8Array(await blob.arrayBuffer());
        const suffix = fromLocationId && fromLocationId !== b.id ? `-from-${fromLocationId}` : '';
        files.push({ name: `viit-qr-${b.id}${suffix}.png`, data: buf });
      }
      const zipBlob = buildZipBlob(files);
      triggerBlobDownload(zipBlob, 'viit-campus-qr-codes.zip');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleCopyUrl = async (b: CampusBuilding) => {
    const url = buildLocationQrUrl(activeBaseUrl, b.id, fromLocationId || undefined);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(b.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === b.id ? null : prev)), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const getRelativeDeepLink = (b: CampusBuilding) =>
    fromLocationId && fromLocationId !== b.id
      ? `/map?from=${encodeURIComponent(fromLocationId)}&to=${encodeURIComponent(b.id)}`
      : `/map?dest=${encodeURIComponent(b.id)}`;

  const selectedUrl = selectedBuilding
    ? buildLocationQrUrl(activeBaseUrl, selectedBuilding.id, fromLocationId || undefined)
    : '';
  const selectedIsPending = selectedBuilding ? !selectedBuilding.entryNodeId : false;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-14">
      {/* Header Banner (hidden when printing signage sheet) */}
      <section className="no-print bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white py-10 px-4 sm:px-6 border-b border-white/10">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300 inline-flex items-center gap-1.5">
                <QrCode className="h-3.5 w-3.5" />
                {CAMPUS_META.name} · Printable Signage
              </p>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">
                Campus QR Code Navigation
              </h1>
              <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
                Unique scannable QR codes for all {buildings.length} VIIT locations. Scanning opens the location card, image, map marker, and walking route planner (Temple remains marked <strong className="text-amber-300">Path Pending</strong> until surveyed).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadAllZip}
                disabled={bulkBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-4 py-2.5 text-xs font-bold text-white shadow-glow hover:brightness-105 disabled:opacity-60 transition-all"
              >
                <Archive className="h-4 w-4" />
                {bulkBusy ? 'Preparing ZIP...' : `Download All (${buildings.length} PNGs)`}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-xs font-bold text-white transition-colors"
              >
                <Printer className="h-4 w-4 text-cyan-300" />
                Print Signage Sheet
              </button>
            </div>
          </div>

          {/* Configurable Production Base URL + Optional Starting Point */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <form
              onSubmit={handleApplyBaseUrl}
              className="lg:col-span-8 rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <label htmlFor="qr-base-url" className="font-bold text-cyan-200 inline-flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" />
                  Production Base URL
                  {envUrl && <span className="rounded bg-emerald-500/20 border border-emerald-400/40 px-1.5 py-0.5 text-[9px] text-emerald-200">From ENV</span>}
                </label>
                <button
                  type="button"
                  onClick={handleResetBaseUrl}
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-white font-semibold"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="qr-base-url"
                  type="url"
                  value={baseUrlInput}
                  onChange={(e) => {
                    setBaseUrlInput(e.target.value);
                    setUrlError(null);
                  }}
                  placeholder="https://your-campus-domain.com"
                  className="flex-1 rounded-xl bg-navy-950/60 border border-white/20 px-3 py-2 text-xs font-mono text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-cyan-500 hover:bg-cyan-400 px-4 py-2 text-xs font-bold text-navy-950 transition-colors"
                >
                  Apply URL
                </button>
              </div>
              {urlError && <p className="text-[11px] text-rose-300 font-medium">{urlError}</p>}
              {usingLocalhost && !urlError && (
                <p className="text-[11px] text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>
                    Currently using a <strong>localhost</strong> URL. Set your deployed HTTPS domain above (or <code className="font-mono">VITE_PUBLIC_APP_URL</code>) before printing signage for phones.
                  </span>
                </p>
              )}
            </form>

            <div className="lg:col-span-4 rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
              <label htmlFor="qr-from-loc" className="text-[11px] font-bold text-cyan-200 inline-flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5" />
                Optional Starting Point (Route QR)
              </label>
              <select
                id="qr-from-loc"
                value={fromLocationId}
                onChange={(e) => setFromLocationId(e.target.value)}
                className="w-full rounded-xl bg-navy-950/60 border border-white/20 px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-cyan-400 [&>option]:text-slate-900"
              >
                <option value="">None — Open location card (/map?dest=...)</option>
                {[...buildings]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      From: {b.name} ({b.shortCode}){!b.entryNodeId ? ' — Path Pending' : ''}
                    </option>
                  ))}
              </select>
              <p className="text-[10.5px] text-slate-300">
                Leave empty for <code className="font-mono text-cyan-200">/map?dest=id</code>, or choose a starting point to encode <code className="font-mono text-cyan-200">/map?from=A&amp;to=B</code>.
              </p>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search location name, ID, or code..."
                className="w-full rounded-xl bg-white/10 border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus:bg-white/15 transition-all"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCategory('all')}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                  category === 'all' ? 'bg-cyan-500 text-navy-950' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                All ({buildings.length})
              </button>
              {CATEGORY_LIST.map((catId) => {
                const meta = CATEGORIES[catId];
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => setCategory(category === catId ? 'all' : catId)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                      category === catId ? 'bg-cyan-500 text-navy-950' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Print-only title header */}
      <div className="hidden print:block px-6 pt-4 pb-3 border-b-2 border-navy-950 mb-4">
        <h1 className="font-display text-2xl font-bold text-navy-950">
          VIIT Smart Campus Navigator — Campus QR Signage Sheet
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          {CAMPUS_META.name}, {CAMPUS_META.location} · Base URL: <span className="font-mono">{activeBaseUrl}</span>
        </p>
      </div>

      {/* Dedicated Whole-Website QR Poster Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-8">
        <div className="rounded-3xl bg-white border border-slate-200 shadow-glass overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center p-5 sm:p-7">
            <div className="md:col-span-7 space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-800">
                <Globe className="h-3 w-3" />
                Overall Website QR Poster
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Scan to Explore VIIT Campus
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">
                One poster-ready QR code for notice boards, entrance displays, and event stands. Scanning opens the Smart Campus Navigator homepage where visitors can search rooms, view walking routes, explore panoramas, and use multilingual voice guidance.
              </p>

              {publicWebsiteUrl ? (
                <div className="space-y-3 pt-1">
                  <p className="text-xs font-mono font-bold text-brand-blue bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 break-all">
                    {publicWebsiteUrl}
                  </p>
                  <div className="no-print flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadWebsiteQr}
                      disabled={websiteBusy}
                      className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
                    >
                      <Download className="h-4 w-4" />
                      {websiteBusy ? 'Generating Poster…' : 'Download Poster PNG (1080×1350)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 px-4 py-2 text-xs font-bold text-white"
                    >
                      <Printer className="h-4 w-4 text-cyan-300" />
                      Print Poster
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 text-xs text-amber-950 space-y-1.5">
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    Public Deployment URL Required
                  </p>
                  <p className="leading-relaxed">
                    To avoid printing broken <strong>localhost</strong> or placeholder codes, the final website QR code stays disabled until you configure your live HTTPS URL in <code className="font-mono bg-white px-1 rounded">VITE_PUBLIC_APP_URL</code> (inside <code className="font-mono bg-white px-1 rounded">.env</code> / hosting env) or enter it in the <strong>Production Base URL</strong> box above.
                  </p>
                </div>
              )}
            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center">
              <div className="w-full max-w-[270px] rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 text-center space-y-2.5">
                <p className="font-display text-xs font-bold uppercase tracking-wider text-navy-900">
                  VIIT Smart Campus Navigator
                </p>
                {publicWebsiteUrl && websiteQrDataUrl ? (
                  <img
                    src={websiteQrDataUrl}
                    alt="QR code to open VIIT Smart Campus Navigator website"
                    className="mx-auto h-48 w-48 rounded-xl bg-white p-2 border border-slate-200 shadow-sm"
                  />
                ) : (
                  <div className="mx-auto h-48 w-48 rounded-xl border-2 border-dashed border-amber-300 bg-white flex flex-col items-center justify-center gap-2 p-3 text-amber-800">
                    <QrCode className="h-9 w-9 opacity-60" />
                    <span className="text-[11px] font-bold leading-snug">
                      Set public HTTPS URL to generate QR
                    </span>
                  </div>
                )}
                <p className="text-xs font-bold text-slate-900">Scan to Explore VIIT Campus</p>
                {publicWebsiteUrl && (
                  <p className="text-[10px] font-mono text-slate-500 truncate">{publicWebsiteUrl}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Selected QR Preview Sidebar (hidden in print sheet) */}
        {selectedBuilding && (
          <aside className="no-print lg:col-span-4 lg:sticky lg:top-20 rounded-3xl bg-white border border-slate-200 shadow-glass overflow-hidden">
            <div className="relative h-36 bg-navy-900 overflow-hidden">
              <img
                src={selectedBuilding.imageUrl}
                alt={selectedBuilding.name}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/images/campus-overview.jpg';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                  style={{ backgroundColor: CATEGORIES[selectedBuilding.category].color }}
                >
                  {selectedBuilding.shortCode}
                </span>
                {selectedIsPending && (
                  <span className="rounded-full bg-amber-500 text-navy-950 px-2 py-0.5 text-[10px] font-bold">
                    Path Pending
                  </span>
                )}
              </div>
              <div className="absolute bottom-3 left-3.5 right-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  Selected QR Preview · ID: {selectedBuilding.id}
                </p>
                <h2 className="font-display text-lg font-bold text-white leading-tight">
                  {selectedBuilding.name}
                </h2>
              </div>
            </div>

            <div className="p-4 space-y-4">
              <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                {qrMap[selectedBuilding.id] ? (
                  <img
                    src={qrMap[selectedBuilding.id]}
                    alt={`QR code for ${selectedBuilding.name}`}
                    className="h-52 w-52 rounded-xl bg-white p-2 border border-slate-200 shadow-sm"
                  />
                ) : (
                  <div className="h-52 w-52 animate-pulse rounded-xl bg-slate-200" />
                )}
                <p className="mt-2.5 text-[11px] font-mono text-slate-600 break-all text-center">
                  {selectedUrl}
                </p>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                {selectedBuilding.description}
              </p>

              {selectedIsPending && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    <strong>Path Pending:</strong> Scanning opens Vinayaka Temple details and its approximate marker without drawing a fake walking route.
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(selectedBuilding)}
                  disabled={downloadingId === selectedBuilding.id}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 hover:bg-brand-blue py-2.5 px-4 text-xs font-bold text-white transition-colors disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloadingId === selectedBuilding.id ? 'Generating PNG...' : 'Download Labeled PNG'}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(selectedBuilding)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 py-2 px-3 text-xs font-bold text-slate-800 transition-colors"
                  >
                    {copiedId === selectedBuilding.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </>
                    )}
                  </button>
                  <Link
                    to={getRelativeDeepLink(selectedBuilding)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 py-2 px-3 text-xs font-bold text-brand-blue transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Test Link
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* All 15 QR Cards Grid (becomes clean 3-column printable signage sheet) */}
        <div className="lg:col-span-8 print:col-span-12">
          {filtered.length === 0 ? (
            <div className="no-print rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-sm font-bold text-slate-800">No matching locations</p>
              <p className="mt-1 text-xs text-slate-500">Try clearing your search or selecting another category.</p>
            </div>
          ) : (
            <div className="qr-print-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 print:grid-cols-3 print:gap-3">
              {filtered.map((b) => {
                const meta = CATEGORIES[b.category];
                const Icon = getCategoryIcon(b.category);
                const isSelected = selectedBuilding?.id === b.id;
                const isPending = !b.entryNodeId;
                const url = buildLocationQrUrl(activeBaseUrl, b.id, fromLocationId || undefined);

                return (
                  <article
                    key={b.id}
                    onClick={() => setSelectedId(b.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setSelectedId(b.id);
                    }}
                    className={`qr-print-card flex flex-col rounded-2xl bg-white border p-3.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-brand-cyan ring-2 ring-cyan-500/20 shadow-glass'
                        : 'border-slate-200 hover:border-brand-cyan hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                          style={{ backgroundColor: isPending ? '#d97706' : meta.color }}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-slate-900 leading-tight truncate">
                            {b.name}
                          </h3>
                          <p className="text-[10px] text-slate-500 font-medium">
                            {meta.shortLabel} · <span className="font-mono">{b.shortCode}</span>
                          </p>
                        </div>
                      </div>
                      {isPending && (
                        <span className="shrink-0 rounded-md bg-amber-100 border border-amber-300 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">
                          Path Pending
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-center rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                      {qrMap[b.id] ? (
                        <img
                          src={qrMap[b.id]}
                          alt={`QR code for ${b.name}`}
                          className="h-36 w-36 print:h-32 print:w-32 bg-white rounded-lg p-1"
                        />
                      ) : (
                        <div className="h-36 w-36 animate-pulse rounded-lg bg-slate-200" />
                      )}
                    </div>

                    <p className="mt-2 text-[9.5px] font-mono text-slate-500 truncate text-center" title={url}>
                      {getRelativeDeepLink(b)}
                    </p>

                    <div className="no-print mt-2.5 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadSingle(b);
                        }}
                        disabled={downloadingId === b.id}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-navy-900 hover:bg-brand-blue py-1.5 text-[11px] font-bold text-white transition-colors disabled:opacity-50"
                      >
                        <Download className="h-3 w-3" />
                        PNG
                      </button>
                      <Link
                        to={getRelativeDeepLink(b)}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-brand-blue px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition-colors"
                        title={`Open ${b.name} on Route Map`}
                      >
                        <MapPin className="h-3 w-3" />
                        Open
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="no-print mt-14">
        <PrototypeFooter />
      </div>
    </div>
  );
};

export default QrCodesPage;
