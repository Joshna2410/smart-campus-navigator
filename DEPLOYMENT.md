# Deployment Guide — VIIT Smart Campus Navigator

This app is a static React + Vite + TypeScript Single-Page Application (SPA). No backend server is required for the hackathon demo.

## 1. Before You Deploy — Configure Environment Variables
Copy `.env.example` to `.env` (or enter these in your hosting dashboard's **Environment Variables** settings):

| Variable | Purpose | Example |
|---|---|---|
| `VITE_PUBLIC_APP_URL` | **Important for QR Codes!** Sets the production HTTPS base URL embedded in downloaded/printed QR codes so they never point to `localhost`. | `https://viit-campus-navigator.vercel.app` |
| `VITE_ADMIN_USERNAME` | Optional override for demo Admin username | `admin` |
| `VITE_ADMIN_PASSWORD` | Optional override for demo Admin password | `viit2026` |

> **Security Note:** Do **not** store real passwords, API keys, or secrets in `VITE_*` variables — everything prefixed with `VITE_` is bundled into client-side JavaScript. Demo admin login is for hackathon showcase only; production deployments need backend authentication.

## 2. Build Locally to Verify
```bash
npm install
npm run build
npm run preview
```
Open the preview URL and verify `/`, `/map?dest=lib`, `/map?from=hst-s&to=lib`, `/qr-codes`, `/admin/login`, and `/admin` all load cleanly after refreshing.

## 3. Hosting Setup (Pick One Platform)

### Option A: Vercel (Recommended — zero config)
This repo already includes **`vercel.json`** with SPA fallback rewrites (`/(.*) -> /index.html`).
1. Push this project to GitHub.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → select your repository.
3. Build command: `npm run build` · Output directory: `dist`.
4. Add `VITE_PUBLIC_APP_URL` = your assigned `https://...vercel.app` URL.
5. Click **Deploy** (redeploy once after setting `VITE_PUBLIC_APP_URL` so QR codes embed the exact live URL).

### Option B: Netlify / Cloudflare Pages
This repo already includes **`public/_redirects`** (`/* /index.html 200`) which Vite copies straight into `dist/_redirects`.
1. Push this project to GitHub.
2. Connect the repository in Netlify or Cloudflare Pages.
3. Build command: `npm run build` · Publish/Output directory: `dist`.
4. Add `VITE_PUBLIC_APP_URL` = your live HTTPS URL and trigger a build.

## 4. Post-Deployment Verification Checklist
- Open `/map?dest=lib` directly and press **Refresh (F5)** → Central Library details + map marker load cleanly.
- Open `/map?from=hst-s&to=lib` directly and refresh → Route planner displays walking route.
- Open `/map?dest=temple` → Displays **Path Pending** (no fake route line).
- Open `/qr-codes` → Confirm Base URL shows your HTTPS domain (no `localhost` warning), test single PNG download, bulk ZIP download, and Print Signage Sheet.
- Open `/admin/login` → Sign in with demo credentials, add/edit a test location, refresh to confirm `localStorage` persistence, then restore original 15 locations.
- Test on a mobile phone (360px–390px width) to confirm navigation, map zoom, QR scanning, and location management fit cleanly with no horizontal overflow.
