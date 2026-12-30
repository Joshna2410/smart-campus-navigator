import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Clock,
  Compass,
  Copy,
  DoorOpen,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  Layers,
  MapPin,
  Navigation,
  Share2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { NearbyFacilitiesSection } from './NearbyFacilitiesSection';
import { CATEGORIES } from '../data/campusData';
import { VERIFIED_LOCATION_BY_MAP_ID } from '../data/campusLocationsData';
import { VERIFICATION_BADGE_META } from '../data/campusSurveySchema';
import {
  GLOBAL_FALLBACK_IMAGE,
  resolveLocationGallery,
  resolveLocationImage,
} from '../data/imageManifest';
import { getCategoryIcon } from '../lib/icons';
import { getPanoramaByBuildingId } from '../data/panoramaData';
import {
  VOICE_LANGUAGE_META,
  VoiceLanguage,
  getArrivalAnnouncement,
  speakInstruction,
} from '../lib/voiceGuidance';
import {
  buildAbsoluteLocationUrl,
  getFavoriteLocationIds,
  recordRecentLocationView,
  shareOrCopyText,
  toggleFavoriteLocation,
} from '../lib/visitorPrefs';
import { CampusBuilding } from '../types/campus';

interface LocationDetailsPanelProps {
  building: CampusBuilding;
  onClose: () => void;
  onSetSource: (buildingId: string) => void;
  onGetDirections: (buildingId: string) => void;
  onSelectBuilding: (building: CampusBuilding) => void;
}

export const LocationDetailsPanel: React.FC<LocationDetailsPanelProps> = ({
  building,
  onClose,
  onSetSource,
  onGetDirections,
  onSelectBuilding,
}) => {
  const meta = CATEGORIES[building.category];
  const Icon = getCategoryIcon(building.category);
  const imageMeta = resolveLocationImage(building.id);
  const gallery = resolveLocationGallery(building.id);
  const verifiedLoc = VERIFIED_LOCATION_BY_MAP_ID[building.id];
  const badgeMeta = VERIFICATION_BADGE_META[verifiedLoc?.verificationStatus ?? 'approximate'];
  const [imgSrc, setImgSrc] = useState(building.imageUrl || imageMeta.src);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [voicePreviewText, setVoicePreviewText] = useState<string | null>(null);
  const [voicePreviewError, setVoicePreviewError] = useState<string | null>(null);
  const [isFav, setIsFav] = useState(() => getFavoriteLocationIds().includes(building.id));
  const [actionToast, setActionToast] = useState<string | null>(null);

  useEffect(() => {
    setImgSrc(building.imageUrl || imageMeta.src);
    setImgLoaded(false);
    setVoicePreviewText(null);
    setVoicePreviewError(null);
    setIsFav(getFavoriteLocationIds().includes(building.id));
    setActionToast(null);
    recordRecentLocationView(building.id);
  }, [building.id, building.imageUrl, imageMeta.src]);

  const showToast = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => setActionToast((prev) => (prev === msg ? null : prev)), 2000);
  };

  const handleToggleFavorite = () => {
    const next = toggleFavoriteLocation(building.id);
    setIsFav(next);
    showToast(next ? 'Saved to Favorites' : 'Removed from Favorites');
  };

  const handleShare = async () => {
    const url = buildAbsoluteLocationUrl(building.id, 'hst-s');
    const result = await shareOrCopyText(
      building.name,
      `${building.name} (${building.shortCode}) — VIIT Smart Campus Navigator`,
      url
    );
    if (result === 'copied') showToast('Link copied to clipboard');
    else if (result === 'shared') showToast('Shared');
    else showToast('Could not share link');
  };

  const handleCopyDetails = async () => {
    const summary = [
      `${building.name} (${building.shortCode})`,
      `Category: ${meta.label}`,
      building.floors > 0 ? `Floors: ${building.floors}` : 'Landmark',
      `Route status: ${building.entryNodeId ? 'Verified walking path' : 'Path Pending'}`,
      `Coordinates: ${building.latitude.toFixed(5)}, ${building.longitude.toFixed(5)}`,
      `Facilities: ${building.facilities.join(', ')}`,
      buildAbsoluteLocationUrl(building.id),
    ].join('\n');
    const result = await shareOrCopyText(building.name, summary);
    showToast(result === 'failed' ? 'Clipboard unavailable' : 'Details copied');
  };

  const handlePreviewArrivalVoice = (lang: VoiceLanguage) => {
    const phrase = getArrivalAnnouncement(building.name, building.id, lang);
    setVoicePreviewText(phrase);
    setVoicePreviewError(null);
    const ok = speakInstruction(phrase, {
      lang,
      onError: () => {
        setVoicePreviewError('Speech synthesis unavailable in this browser; showing spoken text above.');
      },
    });
    if (!ok) {
      setVoicePreviewError('Speech synthesis unavailable in this browser; showing spoken text above.');
    }
  };

  const statusClasses =
    building.status === '24/7'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : building.status === 'Quiet'
      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
      : building.status === 'Busy'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-sky-50 text-sky-700 border-sky-200';

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200/80 shadow-glass overflow-hidden animate-slide-up">
      {/* Header Image */}
      <div className="relative h-44 shrink-0 overflow-hidden bg-navy-900">
        {!imgLoaded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900"
          />
        )}
        <img
          key={imgSrc}
          src={imgSrc}
          alt={building.name}
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            if (imgSrc !== imageMeta.fallbackSrc) {
              setImgSrc(imageMeta.fallbackSrc);
            } else if (imgSrc !== GLOBAL_FALLBACK_IMAGE) {
              setImgSrc(GLOBAL_FALLBACK_IMAGE);
            }
            setImgLoaded(true);
          }}
          className={`h-full w-full object-cover transition-all duration-700 hover:scale-105 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-transparent" />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold text-white shadow-md"
              style={{ backgroundColor: `${meta.color}e6` }}
            >
              <Icon className="h-3.5 w-3.5" />
              {meta.shortLabel} · {building.shortCode}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold backdrop-blur-md border ${
                imageMeta.isOfficial
                  ? 'bg-emerald-500/90 text-white border-emerald-300/60'
                  : imageMeta.isLocalPhoto
                    ? 'bg-sky-500/90 text-white border-sky-200/70'
                    : 'bg-amber-500/90 text-navy-950 border-amber-300/60'
              }`}
            >
              <ImageIcon className="h-2.5 w-2.5" />
              {imageMeta.isOfficial
                ? 'Official VIIT'
                : imageMeta.isLocalPhoto
                  ? 'Local Photo'
                  : 'Simulated'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-950/60 border border-white/20 text-white hover:bg-navy-900 backdrop-blur-md transition-colors"
            aria-label="Close building details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="absolute bottom-3 left-3.5 right-3.5">
          <h2 className="font-display text-lg font-bold text-white leading-tight drop-shadow-sm">
            {building.name}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-200">
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3 w-3 text-cyan-300" />
              {building.floors > 0 ? `${building.floors} floors` : 'Verified Landmark'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3 text-cyan-300" />
              {building.capacity}
            </span>
          </div>
        </div>
      </div>

      {/* Primary Actions */}
      <div className="p-3 bg-slate-50/80 border-b border-slate-100 space-y-2">
        <div className="flex items-center gap-2">
          {building.entryNodeId ? (
            <button
              type="button"
              onClick={() => onGetDirections(building.id)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-3 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-105 active:scale-[0.98] transition-all"
            >
              <Navigation className="h-3.5 w-3.5" />
              Navigate
            </button>
          ) : (
            <span
              role="status"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-100 border border-amber-300 px-3 py-2.5 text-xs font-bold text-amber-950 cursor-not-allowed"
            >
              <Clock className="h-3.5 w-3.5 text-amber-700" />
              Path Pending
            </span>
          )}
          <Link
            to={`/explore/${getPanoramaByBuildingId(building.id)?.id ?? building.id}`}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-2.5 text-xs font-bold text-white transition-colors"
            title="Explore campus panoramas"
          >
            <Compass className="h-3.5 w-3.5 text-cyan-200" />
            360°
          </Link>
          {building.entryNodeId && (
            <button
              type="button"
              onClick={() => onSetSource(building.id)}
              className="inline-flex items-center justify-center rounded-xl bg-white border border-slate-200 hover:border-navy-900 px-2.5 py-2.5 text-xs font-bold text-slate-700 hover:text-navy-900 transition-colors"
            >
              Start Here
            </button>
          )}
        </div>

        {/* Utility row: Favorite, Share, Copy Details */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-pressed={isFav}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10.5px] font-bold transition-colors ${
                isFav
                  ? 'bg-rose-50 border-rose-300 text-rose-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-rose-300'
              }`}
            >
              <Heart className={`h-3 w-3 ${isFav ? 'fill-current' : ''}`} />
              {isFav ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:border-brand-cyan px-2.5 py-1 text-[10.5px] font-bold text-slate-700 transition-colors"
            >
              <Share2 className="h-3 w-3 text-brand-blue" />
              Share
            </button>
            <button
              type="button"
              onClick={() => void handleCopyDetails()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:border-brand-cyan px-2.5 py-1 text-[10.5px] font-bold text-slate-700 transition-colors"
            >
              <Copy className="h-3 w-3 text-slate-500" />
              Copy
            </button>
          </div>
          {actionToast && (
            <span role="status" className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
              <Check className="h-3 w-3" />
              {actionToast}
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* Hours & Status */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Clock className="h-3.5 w-3.5 text-brand-blue shrink-0" />
            <span>{building.openingHours}</span>
          </div>
          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusClasses}`}>
            {building.status}
          </span>
        </div>

        <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{building.description}</p>

        {!building.entryNodeId && (
          <div className="rounded-xl bg-amber-50 border border-amber-300/80 px-3 py-2.5 text-[11px] text-amber-950 leading-snug space-y-1.5">
            <p className="font-bold">
              Walking Route Unavailable – Field Verification Pending
            </p>
            <p>
              Verified pedestrian walkway connection to this location is not yet available. No route line is drawn until the path is surveyed on site.
            </p>
            {building.id === 'temple' && (
              <div className="space-y-1.5">
                <p className="text-[10.5px] text-amber-900">
                  <strong>Sri Sri Varasidhi Bhudhividata Vinayaka Temple</strong> (Plus Code: <code className="font-mono">P558+H5F</code>). Official photo shows <strong>4 stone entrance steps</strong> (not confirmed step-free). Required for in-app routing: entrance GPS and footpath trace around Parking Area / Main Entrance.
                </p>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Sri+Sri+Varasidhi+Bhudhividata+Vinayaka+Temple+P558%2BH5F+VIIT+Duvvada+Visakhapatnam"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 transition-colors"
                >
                  <ExternalLink className="h-3 w-3" />
                  Open in Google Maps
                </a>
              </div>
            )}
            {building.id === 'g-foyer' && (
              <p className="text-[10.5px] text-amber-900">
                <strong>Location note:</strong> G Foyer is a separate campus destination beside Seminar Halls (not a room on Main Block F1–F4 or a fifth floor). The Seminar Halls coordinate is a reference anchor only — <em>not</em> a verified G Foyer entrance. Needed to enable routing: (1) phone GPS at G Foyer entrance and (2) verified walking path connecting to Seminar Halls (<code className="font-mono">n_hum</code>).
              </p>
            )}
          </div>
        )}

        {building.id === 'g-foyer' && (
          <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 px-3 py-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-950">
              <Volume2 className="h-3.5 w-3.5 text-indigo-600" />
              <span>Preview Arrival Voice (EN / HI / TE)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['en', 'hi', 'te'] as VoiceLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handlePreviewArrivalVoice(lang)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-indigo-200 hover:border-indigo-500 px-2.5 py-1.5 text-[11px] font-bold text-indigo-900 transition-colors"
                >
                  <Volume2 className="h-3 w-3 text-indigo-600" />
                  {VOICE_LANGUAGE_META[lang].nativeLabel}
                </button>
              ))}
            </div>
            {voicePreviewText && (
              <p className="text-[11px] font-semibold text-indigo-950 bg-white/80 rounded-lg border border-indigo-200/80 px-2.5 py-1.5">
                “{voicePreviewText}”
              </p>
            )}
            {voicePreviewError && (
              <p className="text-[10px] text-amber-800">{voicePreviewError}</p>
            )}
          </div>
        )}

        {(building.id === 'adm' || building.id === 'lib' || building.id === 'hum') && (
          <Link
            to={
              building.id === 'lib'
                ? '/navigate?from=hst-s&room=f2-g02'
                : building.id === 'adm'
                  ? '/navigate?from=hst-s&room=f1-c12'
                  : '/floor-plans?floor=1'
            }
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-2 text-xs font-bold text-indigo-900 transition-colors"
          >
            <Layers aria-hidden="true" className="h-3.5 w-3.5 text-indigo-600" />
            {building.id === 'lib'
              ? 'Unified Guide · G-02 Library (Floor 2)'
              : building.id === 'adm'
                ? 'Unified Guide · Main Block Rooms (F1–F4)'
                : 'Open Actual Indoor Floor Plans (F1–F4)'}
          </Link>
        )}

        {(() => {
          const pano = getPanoramaByBuildingId(building.id);
          if (!pano) return null;
          return (
            <Link
              to={`/explore/${pano.id}`}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-900 transition-colors"
            >
              <Compass aria-hidden="true" className="h-3.5 w-3.5 text-emerald-700" />
              View Panorama ({pano.title})
            </Link>
          );
        })()}

        {/* Facilities */}
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Available Facilities
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {building.facilities.map((fac) => (
              <span
                key={fac}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-200/80 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan" />
                {fac}
              </span>
            ))}
          </div>
        </div>

        {/* Rooms / Key Areas */}
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Key Rooms & Highlights
          </h3>
          <div className="space-y-1.5">
            {building.rooms.map((room) => (
              <div
                key={room}
                className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs font-medium text-slate-700"
              >
                <DoorOpen className="h-3.5 w-3.5 text-brand-blue shrink-0" />
                <span>{room}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Nearby Facilities (searchable, filterable, from existing campus data) */}
        <NearbyFacilitiesSection
          origin={building}
          onSelectBuilding={onSelectBuilding}
          onRouteToBuilding={onGetDirections}
        />

        {/* Campus Photo Attribution & Linked Gallery */}
        <div className="rounded-xl bg-blue-50/60 border border-blue-200/70 p-3 space-y-2 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
              <ImageIcon className="h-3.5 w-3.5 text-brand-blue" />
              Media &amp; Attribution
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                imageMeta.isOfficial
                  ? 'bg-emerald-100 text-emerald-800'
                  : imageMeta.isLocalPhoto
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-amber-100 text-amber-800'
              }`}
            >
              {imageMeta.isOfficial
                ? 'Official Photo'
                : imageMeta.isLocalPhoto
                  ? 'Local · Permission Pending'
                  : 'Permission Pending'}
            </span>
          </div>
          <p className="text-[10.5px] text-slate-600 leading-snug">{imageMeta.attribution}</p>
          {gallery.filter((g) => g.isOfficial && g.localPath).length > 1 && (
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {gallery
                .filter((g) => g.isOfficial && g.localPath)
                .map((g) => (
                  <div
                    key={g.assetId}
                    className="overflow-hidden rounded-lg border border-slate-200 bg-white aspect-video"
                    title={g.label}
                  >
                    <img src={g.localPath!} alt={g.label} className="h-full w-full object-cover" />
                  </div>
                ))}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-blue-200/60 text-[10px]">
            <span className="text-slate-500">
              {gallery.length} cataloged official asset{gallery.length === 1 ? '' : 's'}
            </span>
            <a
              href={imageMeta.sourcePage}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold text-brand-blue hover:underline"
            >
              Source Page
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
        </div>

        {/* Data Verification & Coordinate Status */}
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800">Data Status</span>
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-800">
              Official Info
            </span>
          </div>
          <p className="text-[10.5px] text-slate-600 leading-snug">
            {verifiedLoc?.notes ??
              'Landmark name & summary sourced from vignaniit.edu.in.'}
          </p>
          <div className="pt-1 flex items-center justify-between border-t border-slate-200/70">
            <span className="inline-flex items-center gap-1.5 font-mono text-slate-500 text-[10px]">
              <MapPin className="h-3 w-3" />
              {building.latitude.toFixed(5)}, {building.longitude.toFixed(5)}
            </span>
            <span
              className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${badgeMeta.bgClass} ${badgeMeta.textClass} ${badgeMeta.borderClass}`}
            >
              {badgeMeta.shortLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
