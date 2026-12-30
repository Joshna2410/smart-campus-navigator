import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Building2, Compass, Info, Layers, LayoutDashboard, Map, Menu, QrCode, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useCampusData } from '../context/CampusDataContext';
import { CAMPUS_META } from '../data/campusData';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/map', label: 'Route Map', icon: Map },
  { to: '/floor-plans', label: 'Floor Plans', icon: Layers },
  { to: '/explore', label: '360° Explore', icon: Compass },
  { to: '/locations', label: 'Locations', icon: Building2 },
  { to: '/qr-codes', label: 'QR Codes', icon: QrCode },
  { to: '/admin', label: 'Admin', icon: ShieldCheck },
  { to: '/about', label: 'Demo Guide', icon: Info },
];

export const Navbar: React.FC = () => {
  const location = useLocation();
  const { buildings } = useCampusData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <header className="no-print sticky top-0 z-[1000] h-16 bg-navy-950/95 text-white backdrop-blur-xl border-b border-white/10">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between px-4 sm:px-6 gap-4">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue via-sky-500 to-brand-cyan shadow-glow">
            <Compass className="h-5 w-5 text-white transition-transform duration-500 group-hover:rotate-45" />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-navy-950">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            </span>
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm sm:text-base font-bold tracking-tight">
                VIIT Smart Campus
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                <Sparkles className="h-2.5 w-2.5" />
                Prototype
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium hidden sm:block">
              {CAMPUS_META.name} · {CAMPUS_META.location}
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-0.5 rounded-2xl bg-white/5 p-1 border border-white/10">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 min-h-[36px] text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-brand-blue to-brand-cyan text-white shadow-glow-blue'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Info Badge & Mobile Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden 2xl:flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-3 py-1.5 text-[11px]">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300 font-medium">{buildings.length} Locations Live</span>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 border border-white/15 text-white hover:bg-white/20"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
          >
            {mobileOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-white/10 bg-navy-950 px-4 py-3 animate-fade-in"
        >
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 min-h-[44px] py-2.5 text-sm font-semibold transition-all ${
                    active
                      ? 'bg-gradient-to-r from-brand-blue to-brand-cyan text-white'
                      : 'bg-white/5 text-slate-100 hover:bg-white/15'
                  }`}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
};
