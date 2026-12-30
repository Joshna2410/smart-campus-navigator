import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  Plus,
  QrCode,
  RotateCcw,
  Route,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { ADMIN_DEMO_CONFIG } from '../config/adminAuth';
import { useAdminAuth } from '../context/AdminAuthContext';
import { LocationInput, useCampusData } from '../context/CampusDataContext';
import {
  CAMPUS_META,
  CATEGORIES,
  CATEGORY_LIST,
  ROUTE_EDGES,
  ROUTE_NODES,
} from '../data/campusData';
import { getCategoryIcon } from '../lib/icons';
import { CampusBuilding, LocationCategory } from '../types/campus';

type AdminTab = 'overview' | 'locations';
type RouteFilter = 'all' | 'routable' | 'pending';

interface FormState {
  id: string;
  name: string;
  shortCode: string;
  category: LocationCategory;
  description: string;
  latitude: string;
  longitude: string;
  imageUrl: string;
  openingHours: string;
  capacity: string;
  status: CampusBuilding['status'];
}

const EMPTY_FORM: FormState = {
  id: '',
  name: '',
  shortCode: '',
  category: 'classroom',
  description: '',
  latitude: '17.7109',
  longitude: '83.1651',
  imageUrl: '',
  openingHours: 'Check official VIIT website for timings',
  capacity: '',
  status: 'Open',
};

function buildingToForm(b: CampusBuilding): FormState {
  return {
    id: b.id,
    name: b.name,
    shortCode: b.shortCode,
    category: b.category,
    description: b.description,
    latitude: String(b.latitude),
    longitude: String(b.longitude),
    imageUrl: b.imageUrl,
    openingHours: b.openingHours,
    capacity: b.capacity,
    status: b.status,
  };
}

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, username, logout } = useAdminAuth();
  const {
    buildings,
    seedIds,
    hasCustomChanges,
    storageNotice,
    addBuilding,
    updateBuilding,
    deleteBuilding,
    restoreDefaults,
  } = useCampusData();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Filters
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<LocationCategory | 'all'>('all');
  const [routeFilter, setRouteFilter] = useState<RouteFilter>('all');

  // Add / Edit modal
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  // Confirmation dialogs
  const [deleteTarget, setDeleteTarget] = useState<CampusBuilding | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  // Allow closing dialogs/modals with Escape key for keyboard accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (deleteTarget) setDeleteTarget(null);
      else if (confirmRestore) setConfirmRestore(false);
      else if (modalMode) {
        setModalMode(null);
        setEditingId(null);
        setFormError(null);
      } else if (sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, confirmRestore, modalMode, sidebarOpen]);

  const notify = (kind: 'success' | 'error', message: string) => {
    setToast({ kind, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  // Live metrics strictly derived from active campus dataset (zero invented stats)
  const stats = useMemo(() => {
    const total = buildings.length;
    const routable = buildings.filter((b) => Boolean(b.entryNodeId)).length;
    const pending = total - routable;
    const byCategory = CATEGORY_LIST.map((catId) => ({
      meta: CATEGORIES[catId],
      count: buildings.filter((b) => b.category === catId).length,
    }));
    return { total, routable, pending, byCategory };
  }, [buildings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return buildings.filter((b) => {
      if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
      if (routeFilter === 'routable' && !b.entryNodeId) return false;
      if (routeFilter === 'pending' && Boolean(b.entryNodeId)) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.shortCode.toLowerCase().includes(q) ||
        CATEGORIES[b.category].label.toLowerCase().includes(q)
      );
    });
  }, [buildings, query, categoryFilter, routeFilter]);

  const openAddModal = () => {
    setModalMode('add');
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  };

  const openEditModal = (b: CampusBuilding) => {
    setModalMode('edit');
    setEditingId(b.id);
    setForm(buildingToForm(b));
    setFormError(null);
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingId(null);
    setFormError(null);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);

    const payload: LocationInput = {
      id: form.id,
      name: form.name,
      shortCode: form.shortCode,
      category: form.category,
      description: form.description,
      latitude: lat,
      longitude: lng,
      imageUrl: form.imageUrl,
      openingHours: form.openingHours,
      capacity: form.capacity,
      status: form.status,
    };

    if (modalMode === 'add') {
      const res = addBuilding(payload);
      if (!res.ok) {
        setFormError(res.error ?? 'Could not add location.');
        return;
      }
      closeModal();
      setTab('locations');
      notify('success', `Added "${res.building!.name}" (${res.building!.id}) as Path Pending.`);
    } else if (modalMode === 'edit' && editingId) {
      const res = updateBuilding(editingId, payload);
      if (!res.ok) {
        setFormError(res.error ?? 'Could not update location.');
        return;
      }
      closeModal();
      notify('success', `Updated "${res.building!.name}". Map, search & QR codes synced.`);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const res = deleteBuilding(deleteTarget.id);
    setDeleteTarget(null);
    if (!res.ok) {
      notify('error', res.error ?? 'Could not delete location.');
      return;
    }
    notify('success', `Deleted "${res.building!.name}" from locations and QR codes.`);
  };

  const handleConfirmRestore = () => {
    restoreDefaults();
    setConfirmRestore(false);
    notify('success', 'Restored original 15 VIIT campus locations.');
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[1100] bg-navy-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Admin Sidebar */}
      <aside
        className={`fixed lg:sticky top-16 left-0 z-[1200] lg:z-10 h-[calc(100vh-4rem)] w-64 shrink-0 bg-navy-950 text-white flex flex-col border-r border-white/10 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-cyan">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div className="leading-tight">
                <p className="font-display text-sm font-bold">Admin Console</p>
                <p className="text-[10px] text-cyan-300 font-medium">Demo user: {username}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden rounded-lg p-1 text-slate-400 hover:text-white"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <button
            type="button"
            onClick={() => {
              setTab('overview');
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
              tab === 'overview'
                ? 'bg-gradient-to-r from-brand-blue to-brand-cyan text-white shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard Overview
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('locations');
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
              tab === 'locations'
                ? 'bg-gradient-to-r from-brand-blue to-brand-cyan text-white shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Building2 className="h-4 w-4" />
              Manage Locations
            </span>
            <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold">
              {stats.total}
            </span>
          </button>

          <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Quick Links
            </p>
            <Link
              to="/qr-codes"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            >
              <QrCode className="h-4 w-4 text-cyan-300" />
              QR Codes Manager
            </Link>
            <Link
              to="/map"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            >
              <MapIcon className="h-4 w-4 text-cyan-300" />
              Live Route Map
            </Link>
          </div>
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => setConfirmRestore(true)}
            disabled={!hasCustomChanges}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-amber-500/25 border border-white/10 py-2 px-3 text-xs font-semibold text-amber-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore Defaults
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 py-2 px-3 text-xs font-bold text-white transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700"
              aria-label="Open admin menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {tab === 'overview' ? 'Dashboard Overview' : 'Manage Campus Locations'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {CAMPUS_META.name} · {ROUTE_NODES.length} walkway nodes · {ROUTE_EDGES.length} edges preserved
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasCustomChanges && (
              <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-1 text-[10px] font-bold text-amber-900">
                Local Changes Saved
              </span>
            )}
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-105 transition-all"
            >
              <Plus className="h-4 w-4" />
              Add Location
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold animate-fade-in ${
              toast.kind === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {toast.kind === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
              )}
              {toast.message}
            </span>
            <button type="button" onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Corrupt storage recovery notice */}
        {storageNotice && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>{storageNotice}</span>
          </div>
        )}

        {tab === 'overview' ? (
          <div className="space-y-6">
            {/* Key Metric Cards (strictly live data) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Total Campus Locations
                  </p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
                    <Building2 className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 font-display text-3xl font-bold text-slate-900">{stats.total}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Synced across Map, Search, Directory &amp; QR Codes
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Routable Paths
                  </p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Route className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 font-display text-3xl font-bold text-emerald-700">{stats.routable}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Connected to the {ROUTE_NODES.length}-node, {ROUTE_EDGES.length}-edge walkway graph
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Pending Paths
                  </p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Clock className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 font-display text-3xl font-bold text-amber-700">{stats.pending}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Shown on map &amp; QR codes with no fake route line
                </p>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Locations by Category
                  </h2>
                  <p className="text-xs text-slate-500">
                    Calculated dynamically from your current saved campus locations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('locations')}
                  className="rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-brand-blue px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors"
                >
                  Open Table
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {stats.byCategory.map(({ meta, count }) => {
                  const Icon = getCategoryIcon(meta.id);
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div
                      key={meta.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-white shrink-0"
                          style={{ backgroundColor: meta.color }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-display text-xl font-bold text-slate-900">{count}</span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{meta.label}</p>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%`, backgroundColor: meta.color }}
                          />
                        </div>
                        <p className="mt-1 text-[10px] text-slate-500">{pct}% of campus locations</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Security & Persistence Transparency Card */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 flex flex-col sm:flex-row sm:items-start gap-3 text-xs text-amber-950">
              <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Prototype Persistence &amp; Security Notice</p>
                <p className="leading-relaxed text-amber-900">
                  {ADMIN_DEMO_CONFIG.securityNotice} Edits are stored in browser <code className="font-mono">localStorage</code> and sync live with the Map, Search, Location Details, Route Planner, Locations Directory, and QR Codes pages. The static aerial drone photo hotspots in 360° Explore remain untouched.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Search & Filters Bar */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-sm flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name, ID, code, or category..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-brand-cyan focus:outline-none"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as LocationCategory | 'all')}
                aria-label="Filter by category"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:border-brand-cyan focus:outline-none"
              >
                <option value="all">All Categories</option>
                {CATEGORY_LIST.map((catId) => (
                  <option key={catId} value={catId}>
                    {CATEGORIES[catId].label}
                  </option>
                ))}
              </select>
              <select
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value as RouteFilter)}
                aria-label="Filter by route status"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:border-brand-cyan focus:outline-none"
              >
                <option value="all">All Route Statuses</option>
                <option value="routable">Routable Only</option>
                <option value="pending">Path Pending Only</option>
              </select>
            </div>

            {/* Responsive Locations: Mobile Cards (< md) + Desktop Table (>= md) */}
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <p className="px-4 py-10 text-center text-xs text-slate-600">
                    No locations match your current search or filters.
                  </p>
                ) : (
                  filtered.map((b) => {
                    const meta = CATEGORIES[b.category];
                    const Icon = getCategoryIcon(b.category);
                    const routable = Boolean(b.entryNodeId);
                    const isCustom = !seedIds.has(b.id);
                    return (
                      <article key={b.id} className="p-3.5 space-y-3">
                        <div className="flex items-start gap-3">
                          <img
                            src={b.imageUrl}
                            alt={b.name}
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = '/images/campus-overview.jpg';
                            }}
                            className="h-12 w-14 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-900 leading-snug flex flex-wrap items-center gap-1.5">
                              <span>{b.name}</span>
                              {isCustom && (
                                <span className="rounded bg-cyan-100 text-cyan-900 px-1.5 py-0.5 text-[9px] font-bold uppercase">
                                  Custom
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] font-mono text-slate-600 mt-0.5">
                              ID: {b.id} · {b.shortCode}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.softBg} ${meta.textColor} ${meta.borderColor}`}
                              >
                                <Icon aria-hidden="true" className="h-3 w-3" />
                                {meta.shortLabel}
                              </span>
                              {routable ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                  <Route aria-hidden="true" className="h-2.5 w-2.5" />
                                  Routable
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                  <Clock aria-hidden="true" className="h-2.5 w-2.5" />
                                  Path Pending
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          <Link
                            to={`/map?dest=${encodeURIComponent(b.id)}`}
                            aria-label={`View ${b.name} on map`}
                            className="min-h-[38px] inline-flex items-center justify-center rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold gap-1"
                          >
                            <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                            Map
                          </Link>
                          <Link
                            to={`/qr-codes?loc=${encodeURIComponent(b.id)}`}
                            aria-label={`QR code for ${b.name}`}
                            className="min-h-[38px] inline-flex items-center justify-center rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold gap-1"
                          >
                            <QrCode aria-hidden="true" className="h-3.5 w-3.5" />
                            QR
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(b)}
                            aria-label={`Edit ${b.name}`}
                            className="min-h-[38px] inline-flex items-center justify-center rounded-lg bg-navy-900 text-white text-[11px] font-bold gap-1"
                          >
                            <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(b)}
                            aria-label={`Delete ${b.name}`}
                            className="min-h-[38px] inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold gap-1"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            Del
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                      <th scope="col" className="px-4 py-3">Location Name</th>
                      <th scope="col" className="px-4 py-3">Location ID</th>
                      <th scope="col" className="px-4 py-3">Category</th>
                      <th scope="col" className="px-4 py-3">Route Status</th>
                      <th scope="col" className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                          No locations match your current search or filters.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((b) => {
                        const meta = CATEGORIES[b.category];
                        const Icon = getCategoryIcon(b.category);
                        const routable = Boolean(b.entryNodeId);
                        const isCustom = !seedIds.has(b.id);
                        return (
                          <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3 min-w-[200px]">
                                <img
                                  src={b.imageUrl}
                                  alt={b.name}
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src = '/images/campus-overview.jpg';
                                  }}
                                  className="h-10 w-12 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                                    <span>{b.name}</span>
                                    {isCustom && (
                                      <span className="rounded bg-cyan-100 text-cyan-800 px-1.5 py-0.5 text-[9px] font-bold uppercase">
                                        Custom
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-[10.5px] font-mono text-slate-500">
                                    {b.latitude.toFixed(5)}, {b.longitude.toFixed(5)}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                              {b.id}
                              <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] text-slate-500">
                                {b.shortCode}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${meta.softBg} ${meta.textColor} ${meta.borderColor}`}
                              >
                                <Icon className="h-3 w-3" />
                                {meta.shortLabel}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {routable ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                  Routable
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-800">
                                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                  Path Pending
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                                <Link
                                  to={`/map?dest=${encodeURIComponent(b.id)}`}
                                  title="Open on Map"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-brand-blue transition-colors"
                                >
                                  <MapPin className="h-3.5 w-3.5" />
                                </Link>
                                <Link
                                  to={`/qr-codes?loc=${encodeURIComponent(b.id)}`}
                                  title="View QR Code"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 hover:bg-cyan-50 text-slate-600 hover:text-cyan-700 transition-colors"
                                >
                                  <QrCode className="h-3.5 w-3.5" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(b)}
                                  title="Edit location"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 hover:bg-navy-900 text-slate-700 hover:text-white transition-colors"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(b)}
                                  title="Delete location"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Showing <strong>{filtered.length}</strong> of <strong>{buildings.length}</strong> locations
                </span>
                <Link
                  to="/qr-codes"
                  className="inline-flex items-center gap-1 font-bold text-brand-blue hover:underline"
                >
                  Open QR Codes Page
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Location Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
          className="fixed inset-0 z-[1500] bg-navy-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-xl rounded-3xl bg-white border border-slate-200 shadow-glass-lg overflow-hidden my-auto">
            <div className="bg-navy-950 text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h2 id="location-modal-title" className="font-display text-lg font-bold">
                  {modalMode === 'add' ? 'Add New Campus Location' : `Edit Location: ${editingId}`}
                </h2>
                <p className="text-[11px] text-cyan-300 mt-0.5">
                  {modalMode === 'add'
                    ? 'New locations start as Path Pending (no auto-generated walking route).'
                    : 'Existing verified route connections are preserved automatically.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                  <span className="font-medium">{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label htmlFor="loc-id" className="block text-xs font-bold text-slate-700">
                    Unique ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="loc-id"
                    type="text"
                    disabled={modalMode === 'edit'}
                    value={form.id}
                    onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                    placeholder="e.g. innovation-hub"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 disabled:opacity-60 focus:bg-white focus:border-brand-cyan focus:outline-none"
                  />
                  <p className="text-[10px] text-slate-500">Lowercase letters, digits &amp; hyphens.</p>
                </div>

                <div className="space-y-1">
                  <label htmlFor="loc-code" className="block text-xs font-bold text-slate-700">
                    Short Code
                  </label>
                  <input
                    id="loc-code"
                    type="text"
                    maxLength={6}
                    value={form.shortCode}
                    onChange={(e) => setForm((f) => ({ ...f, shortCode: e.target.value.toUpperCase() }))}
                    placeholder="Auto-generated if empty"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono uppercase text-slate-900 focus:bg-white focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label htmlFor="loc-name" className="block text-xs font-bold text-slate-700">
                    Location Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="loc-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Innovation Hub"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-brand-cyan focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="loc-cat" className="block text-xs font-bold text-slate-700">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="loc-cat"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as LocationCategory }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:border-brand-cyan focus:outline-none"
                  >
                    {CATEGORY_LIST.map((catId) => (
                      <option key={catId} value={catId}>
                        {CATEGORIES[catId].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="loc-desc" className="block text-xs font-bold text-slate-700">
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="loc-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Brief factual description of the campus facility..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-brand-cyan focus:outline-none resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label htmlFor="loc-lat" className="block text-xs font-bold text-slate-700">
                    Latitude <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="loc-lat"
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:border-brand-cyan focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="loc-lng" className="block text-xs font-bold text-slate-700">
                    Longitude <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="loc-lng"
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="loc-img" className="block text-xs font-bold text-slate-700">
                  Image URL <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  id="loc-img"
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  placeholder="/images/official/... or https://..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:border-brand-cyan focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="loc-hours" className="block text-xs font-bold text-slate-700">
                    Opening Hours
                  </label>
                  <input
                    id="loc-hours"
                    type="text"
                    value={form.openingHours}
                    onChange={(e) => setForm((f) => ({ ...f, openingHours: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-brand-cyan focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="loc-status" className="block text-xs font-bold text-slate-700">
                    Status
                  </label>
                  <select
                    id="loc-status"
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as CampusBuilding['status'] }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:border-brand-cyan focus:outline-none"
                  >
                    <option value="Open">Open</option>
                    <option value="Quiet">Quiet</option>
                    <option value="Busy">Busy</option>
                    <option value="24/7">24/7</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl bg-slate-100 hover:bg-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-105 transition-all"
                >
                  {modalMode === 'add' ? 'Create Location' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-[1500] bg-navy-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-glass-lg p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <Trash2 aria-hidden="true" className="h-5 w-5" />
              </div>
              <div>
                <h3 id="delete-dialog-title" className="font-display text-base font-bold text-slate-900">
                  Delete Campus Location?
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to remove <strong>{deleteTarget.name}</strong> (<code className="font-mono">{deleteTarget.id}</code>)? It will be removed from the map, search, directory, and QR Codes page. You can restore defaults anytime.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white transition-colors"
              >
                Delete Location
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restore Defaults Confirmation Dialog */}
      {confirmRestore && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="restore-dialog-title"
          className="fixed inset-0 z-[1500] bg-navy-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-glass-lg p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <RotateCcw aria-hidden="true" className="h-5 w-5" />
              </div>
              <div>
                <h3 id="restore-dialog-title" className="font-display text-base font-bold text-slate-900">
                  Restore Original 15 Locations?
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  This clears all locally saved admin additions, edits, and deletions and restores the exact original 15 VIIT campus locations.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRestore(false)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2 text-xs font-bold text-navy-950 transition-colors"
              >
                Restore Original Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
