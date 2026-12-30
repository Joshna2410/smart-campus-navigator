import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Info } from 'lucide-react';
import { CAMPUS_META } from '../data/campusData';

export const PrototypeFooter: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-1.5 font-bold text-slate-900">
            <Info className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>Prototype &amp; Data Accuracy Disclaimer</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Built for <strong>{CAMPUS_META.name} ({CAMPUS_META.location})</strong>. Public campus descriptions are sourced from official VIIT pages; map coordinates, walkway paths, walking times, and wide-angle 360° previews are illustrative/simulated prototype data (no real-time GPS tracking).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 text-[11px] font-semibold">
          <Link to="/about" className="text-slate-700 hover:text-brand-blue transition-colors">
            Demo Guide
          </Link>
          <Link to="/locations" className="text-slate-700 hover:text-brand-blue transition-colors">
            Directory
          </Link>
          <Link to="/explore" className="text-slate-700 hover:text-brand-blue transition-colors">
            360° Explorer
          </Link>
          <a
            href={CAMPUS_META.officialUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-brand-blue hover:bg-blue-100 transition-colors"
          >
            Official VIIT Site
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </footer>
  );
};
