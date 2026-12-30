import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  User,
} from 'lucide-react';
import { ADMIN_DEMO_CONFIG } from '../config/adminAuth';
import { useAdminAuth } from '../context/AdminAuthContext';
import { CAMPUS_META } from '../data/campusData';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAdminAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(username, password);
    if (!res.ok) {
      setError(res.error ?? 'Unable to sign in.');
      return;
    }
    setError(null);
    navigate('/admin', { replace: true });
  };

  const handleFillDemo = () => {
    setUsername(ADMIN_DEMO_CONFIG.username);
    setPassword(ADMIN_DEMO_CONFIG.password);
    setError(null);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-white border border-slate-200/90 shadow-glass-lg">
        {/* Left Brand Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-7 sm:p-8 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-blue-600/25 blur-3xl" />

          <div className="relative space-y-5">
            <div className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-cyan shadow-glow">
                <Compass className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="font-display text-base font-bold leading-none">VIIT Admin Console</p>
                <p className="text-[11px] text-cyan-300 mt-1">Smart Campus Navigator</p>
              </div>
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold leading-tight">
                Manage Campus Locations &amp; QR Signage
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                Add, edit, or organize campus records for {CAMPUS_META.name}. Changes persist locally in your browser and update the map, search, directory, and QR Codes immediately.
              </p>
            </div>

            {/* Demo Credentials Card for Judges */}
            <div className="rounded-2xl bg-white/10 border border-cyan-400/30 p-4 space-y-2.5 backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  <KeyRound className="h-3.5 w-3.5" />
                  Demo Credentials (Judges)
                </span>
                <button
                  type="button"
                  onClick={handleFillDemo}
                  className="rounded-lg bg-cyan-500 hover:bg-cyan-400 px-2.5 py-1 text-[10px] font-bold text-navy-950 transition-colors"
                >
                  Auto-Fill
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-navy-950/60 border border-white/10 px-3 py-2">
                  <p className="text-[10px] text-slate-400">Username</p>
                  <p className="font-mono font-bold text-white">{ADMIN_DEMO_CONFIG.username}</p>
                </div>
                <div className="rounded-xl bg-navy-950/60 border border-white/10 px-3 py-2">
                  <p className="text-[10px] text-slate-400">Password</p>
                  <p className="font-mono font-bold text-white">{ADMIN_DEMO_CONFIG.password}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative mt-6 pt-4 border-t border-white/10 flex items-start gap-2 text-[10.5px] text-amber-200/95 leading-snug">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" />
            <p>{ADMIN_DEMO_CONFIG.securityNotice}</p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-blue transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Campus Map
            </Link>
            <h2 className="mt-4 font-display text-2xl font-bold text-slate-900">
              Admin Sign In
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              Enter the demo administrator credentials to open the Campus Management Dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-username" className="block text-xs font-bold text-slate-700">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter admin username"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-brand-cyan focus:outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-bold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter admin password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-brand-cyan focus:outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-navy-900 via-brand-blue to-brand-cyan py-3 px-4 text-sm font-bold text-white shadow-glow hover:brightness-105 active:scale-[0.99] transition-all"
            >
              <Lock className="h-4 w-4" />
              Sign In to Admin Dashboard
            </button>
          </form>

          <p className="mt-5 text-[11px] text-slate-500 leading-relaxed">
            Configurable via <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">VITE_ADMIN_USERNAME</code> and{' '}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">VITE_ADMIN_PASSWORD</code> in{' '}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">.env</code>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
