# 360° Smart Campus Navigator (Core)

A modern, responsive, hackathon-ready campus navigation web app built with **React + Vite + TypeScript + Tailwind CSS + React Router + Leaflet + OpenStreetMap + Lucide React**.

## Core Features

1. **Modern Digital Twin Dashboard** — Clean white, dark navy, and cyan startup-grade interface with responsive desktop split-screen and mobile switcher.
2. **Interactive Leaflet Campus Map** — Powered by Leaflet and OpenStreetMap with toggleable **Twin**, **OSM**, and **Dark** map modes, zoom/pan, recenter, legend, and building footprints.
3. **10 Sample Campus Locations (Demo Coordinates)** — Clearly labeled demo coordinates (`35.000°N, 98.000°W`) representing a fictional campus (**Aurelia Institute of Technology**) so real-world GPS is never fabricated.
4. **7 Distinct Category Markers** — Custom icon-coded markers for:
   - Library
   - Classrooms
   - Laboratories
   - Canteen & Dining
   - Hostels
   - Auditorium
   - Administration
5. **Smart Search & Category Filters** — Autocomplete search matching building names, short codes, rooms, facilities, and categories.
6. **Building Details Panel** — Clicking any marker opens an attractive card displaying campus photography, hours, capacity, status badge, facilities, key rooms, and closest nearby locations.
7. **Source & Destination Routing (A* Shortest Path)** — Draws animated routes strictly along connected walkable campus paths (with source **A** and destination **B** badges, swap, and reset controls).
8. **Distance & Walking Time** — Displays total distance in meters/kilometers, estimated walking time, covered walkway count, and turn-by-turn directions.
9. **Locations Directory (`/locations`)** — Filterable grid view of all 10 campus locations with direct `"Navigate on Map"` links.

## Tech Stack

- React 18 + Vite 6
- TypeScript 5
- Tailwind CSS 3
- React Router 7
- Leaflet + OpenStreetMap
- Lucide React Icons

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Build for Production

```bash
npm run build
npm run preview
```

## Replacing Demo Coordinates

All campus locations, footprints, and connected walkway nodes live in [`src/data/campusData.ts`](./src/data/campusData.ts). Replace `latitude`, `longitude`, and `CAMPUS_META.center` with your real campus coordinates to deploy for any institution.
