import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Compass,
  ExternalLink,
  Lightbulb,
  Map,
  Route,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Volume2,
} from 'lucide-react';
import { PrototypeFooter } from '../components/PrototypeFooter';
import { ADDITIONAL_VIIT_LANDMARKS, CAMPUS_BUILDINGS, CAMPUS_META } from '../data/campusData';
import { VIIT_OFFICIAL_LINKS } from '../data/viitKnowledgeBase';

export const DemoGuidePage: React.FC = () => {
  const demoSteps = [
    {
      step: '01',
      time: '0:00 – 0:20',
      title: 'Explore the VIIT Dashboard & Search',
      desc: 'Introduce VIIT Duvvada, search "Central Library" or "Annapoorna", filter categories, and click a marker to show Official Info vs. Placeholder Pin transparency.',
      to: '/',
      cta: 'Open Dashboard',
    },
    {
      step: '02',
      time: '0:20 – 0:45',
      title: 'Run Connected-Path A* Routing',
      desc: 'Launch Main Entrance → Central Library, inspect the connected walkway polyline, distance, walking time, swap/reset controls, and illustrative-path label.',
      to: '/map?from=hst-s&to=lib',
      cta: 'Launch Sample Route',
    },
    {
      step: '03',
      time: '0:45 – 1:10',
      title: 'Trigger Voice-Guided Navigation',
      desc: 'Click "Start Voice Navigation" on Main Entrance → Dharithri Block to hear Speech Synthesis steps, toggle Mute/Pause/Resume, and point out written fallback.',
      to: '/map?from=hst-s&to=eng',
      cta: 'Try Voice Guide',
    },
    {
      step: '04',
      time: '1:10 – 1:35',
      title: 'Tour the Simulated 360° Campus Explorer',
      desc: 'Drag in all 4 directions, zoom in/out, show the live compass heading, click a building hotspot, and highlight the honest "Simulated Preview" label.',
      to: '/explore',
      cta: 'Open 360° Explorer',
    },
    {
      step: '05',
      time: '1:35 – 2:00',
      title: 'Query "Ask VIIT" & Close with Directory',
      desc: 'Open the floating bottom-right Ask VIIT button, ask "Where is Annapoorna Cafeteria?" and an unverified question ("tuition fee") to prove zero-hallucination grounding.',
      to: '/locations',
      cta: 'Browse Directory',
    },
  ];

  const verifiedItems = [
    'College identity: Vignan\'s Institute of Information Technology (VIIT), Duvvada, Visakhapatnam',
    'Central Library: 2,220 sq. m., 310+ seats, EZLIB automation, 60,357 volumes, 11,548 titles, 60 digital systems, 6,226 e-books, 6,762+ e-journals',
    'Cafeteria: Official campus dining hub named Annapoorna Cafeteria',
    'Hostels: Separate girls & boys residences (incl. Sarojini Naidu Girls Hostel & listed blocks)',
    'Academic/Campus landmarks: Dharithri Block, VIIT Main Block, Administrative Office, Mechanical & Civil Laboratories, Seminar Halls, Main Entrance, VIIT Ground, Ground 2/3/4, Solar Park, Temple, Parking Area',
  ];

  const placeholderItems = [
    'Map coordinates & building footprints (neutral placeholder grid — awaiting surveyed VIIT GPS)',
    'Walkway graph segments & approximate meter/minute route estimates (illustrative paths)',
    '360° Explorer photographs (simulated wide-angle architectural imagery, NOT real equirectangular VIIT capture)',
    'Exact room numbers, floor counts, daily opening hours, and office counter timings',
    'Real-time GPS user tracking (NOT implemented — voice guidance is a step-by-step preview)',
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-20">
      {/* Hero Banner */}
      <section className="relative bg-gradient-to-br from-navy-950 via-navy-900 to-brand-blue text-white py-12 px-4 sm:px-6 overflow-hidden">
        <div className="pointer-events-none absolute -top-20 right-10 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="mx-auto max-w-6xl relative">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/15 border border-cyan-300/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              Hackathon Presentation &amp; Demo Guide
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-[11px] font-semibold text-slate-200">
              {CAMPUS_META.location}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight max-w-3xl">
            {CAMPUS_META.name} — Smart Campus Navigator
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
            A transparent, mobile-ready campus wayfinding platform unifying interactive mapping, A* connected-path routing, browser voice-guided walkthroughs, simulated 360° exploration, and a verified local AI-style assistant (<strong className="text-white">Ask VIIT</strong>).
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-white text-navy-950 px-5 py-2.5 text-xs sm:text-sm font-bold shadow-glass hover:bg-cyan-50 transition-colors"
            >
              <Map className="h-4 w-4 text-brand-blue" />
              Open Live Dashboard
            </Link>
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/25 text-white px-5 py-2.5 text-xs sm:text-sm font-bold hover:bg-white/20 transition-colors"
            >
              <Compass className="h-4 w-4 text-cyan-300" />
              Open 360° Explorer
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 space-y-10">
        {/* Project Introduction + Problem / Solution / Innovation / Impact */}
        <section className="space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-widest text-brand-blue">
              Project Introduction
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-slate-900">
              One Unified Digital Wayfinding Companion for VIIT Duvvada
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed max-w-4xl">
              The <strong>VIIT Smart Campus Navigator</strong> reimagines how students, faculty, parents, and event visitors explore Vignan&apos;s Institute of Information Technology, Visakhapatnam. Built with React, TypeScript, Tailwind CSS, Leaflet, OpenStreetMap, and the Web Speech Synthesis API, the app runs fast in any desktop or mobile browser with zero paid API keys required.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 mb-3">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">Problem</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                New students, parents, and visitors struggle to locate blocks, labs, seminar halls, cafeterias, and hostels. Static PDFs offer no search, routing, or voice guidance.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand-blue mb-3">
                <Target className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">Solution</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Interactive Leaflet mapping, A* connected-walkway routing, Web Speech voice navigation, simulated 360° previews, and the grounded <strong className="text-slate-900">Ask VIIT</strong> assistant in one app.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 mb-3">
                <Lightbulb className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">Innovation</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Zero-hallucination campus QA strictly grounded in official VIIT pages, transparent verified-vs-placeholder labeling, and one-click handoff from chat to map route &amp; 360° scene.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-3">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">Impact</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Faster freshman onboarding, smoother placement &amp; hackathon visitor flow, improved accessibility via voice cues, and a ready-to-survey architecture for real GPS &amp; 360° media.
              </p>
            </div>
          </div>
        </section>

        {/* Core Feature Highlights */}
        <section>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mb-4">
            Key Capabilities Built in This Prototype
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Route,
                title: 'A* Route Planner',
                desc: 'Calculates connected walkway paths across 10 mapped landmarks with distance, time, swap & reset.',
              },
              {
                icon: Volume2,
                title: 'Voice Guidance',
                desc: 'Speech Synthesis API with Pause/Resume/Stop, Mute, step jumping, and written fallback.',
              },
              {
                icon: Compass,
                title: '360° Explorer',
                desc: 'Smooth 4-direction drag, inertia, zoom, compass HUD, fullscreen, and clickable building hotspots.',
              },
              {
                icon: Bot,
                title: 'Ask VIIT Assistant',
                desc: 'Floating on every page; answers verified VIIT questions and links directly to map routes & 360° views.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-cyan-300 mb-3">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2-Minute Judge Demo Guide */}
        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-brand-blue">
                2-Minute Walkthrough
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                Suggested Demo Flow for Judges
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {CAMPUS_BUILDINGS.length} mapped · {ADDITIONAL_VIIT_LANDMARKS.length} unmapped reference zones
            </span>
          </div>

          <div className="space-y-3">
            {demoSteps.map((s) => (
              <div
                key={s.step}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 to-brand-blue font-display text-xs font-bold text-cyan-300">
                    {s.step}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
                      <span className="rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-mono font-bold text-brand-blue">
                        {s.time}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 leading-relaxed max-w-2xl">{s.desc}</p>
                  </div>
                </div>
                <Link
                  to={s.to}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 hover:bg-brand-blue px-3.5 py-2 text-xs font-bold text-white transition-colors"
                >
                  {s.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Verified vs. Placeholder Data Transparency Matrix */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <h2 className="font-display text-lg font-bold text-emerald-950">
                Verified Official VIIT Data
              </h2>
            </div>
            <ul className="space-y-2 text-xs text-emerald-900/90 leading-relaxed">
              {verifiedItems.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 pt-3 border-t border-emerald-200/80 flex flex-wrap gap-2">
              {Object.entries(VIIT_OFFICIAL_LINKS).map(([k, url]) => (
                <a
                  key={k}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-emerald-200 px-2.5 py-1 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100 transition-colors"
                >
                  {k === 'home'
                    ? 'Home'
                    : k === 'campusLife'
                    ? 'Campus Life'
                    : k === 'academicInfra'
                    ? 'Academic Infra'
                    : k === 'library'
                    ? 'Library'
                    : k === 'cafeteria'
                    ? 'Cafeteria'
                    : 'Hostels'}
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <h2 className="font-display text-lg font-bold text-amber-950">
                Placeholder / Simulated (Awaiting Real Survey)
              </h2>
            </div>
            <ul className="space-y-2 text-xs text-amber-900/90 leading-relaxed">
              {placeholderItems.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 pt-3 border-t border-amber-200/80 text-[11px] font-medium text-amber-900">
              To deploy for production on campus, simply replace coordinates in <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">src/data/campusData.ts</code> and swap simulated images in <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">public/images/</code> with licensed VIIT 360° captures.
            </p>
          </div>
        </section>
      </div>
      <div className="mt-14">
        <PrototypeFooter />
      </div>
    </div>
  );
};

export default DemoGuidePage;
