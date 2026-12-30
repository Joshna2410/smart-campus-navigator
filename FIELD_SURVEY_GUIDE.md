# VIIT Smart Campus Navigator — Field Survey & GPS Upgrade Guide

This project is pre-wired so you can replace approximate coordinates and illustrative walkways with **phone-collected GPS data** and **real GeoJSON paths** without rewriting any React components.

## 1. Extract & Cross-Check the Official Geotagged PDF
Official document:
`https://vignaniit.edu.in/AllDocuments/Footer/ScreenReaderAccess-Geotagged.pdf`

1. Open the PDF locally in a browser or PDF viewer.
2. Record each printed GPS reading alongside the facility caption.
3. Plot every reading on OpenStreetMap / Google Earth around `17.7108, 83.1653` (Duvvada, beside VSEZ).
4. Discard obvious outliers (e.g., points far outside the campus boundary or wrong hemisphere).
5. Remember: a **photo's geotag** shows where the photographer stood — not necessarily the building's center or accessible entrance.

## 2. Collect Real Building & Entrance Coordinates (Phone GPS)
Use a free GPS logger (e.g., **Organic Maps**, **GPX Viewer**, or **OpenStreetMap Vespucci**):
- Stand at each building's **main entrance** (wait until accuracy is `<= 5 m`).
- Save `latitude`, `longitude`, and whether the entrance has a step-free ramp.
- Repeat for **unmapped landmarks**: `Ground 2`, `Ground 3`, `Ground 4`, `Temple`, `Parking Area`, and `Administrative Office`.

## 3. Update `src/data/campusLocationsData.ts` & `src/data/campusData.ts`
For each verified location:
1. Update `latitude` and `longitude`.
2. Change `verificationStatus` from `'approximate'` / `'pending-field-verification'` to `'official-documented'` or `'map-reference'`.
3. Update `confidence` (`'high'` / `'medium'`), `sourceType` (`'field-survey-gps'`), and `notes`.
4. Add entrance coordinates inside `entrances: []` and accessibility notes.

## 4. Import Real Pedestrian Paths (`src/data/campusPaths.geojson`)
Export walkable paths from OpenStreetMap (Overpass Turbo query: `highway~"footway|path|pedestrian|service"` inside the VIIT Duvvada bounding box) or record GPX tracks walking along paved campus roads.

Convert tracks to GeoJSON `LineString` features (`[longitude, latitude]` order) and add them into `src/data/campusPaths.geojson`:
```json
{
  "type": "Feature",
  "properties": {
    "id": "path_gate_to_main",
    "pathName": "Main Entrance to Main Block Walkway",
    "verified": true,
    "accessible": true,
    "covered": false,
    "surface": "paved",
    "source": "Phone GPS survey (2026-XX-XX)"
  },
  "geometry": {
    "type": "LineString",
    "coordinates": [[83.1631, 17.7096], [83.1643, 17.7098]]
  }
}
```

## 5. Voice-Guided Navigation Safety Gate
By design, **voice-guided navigation stays disabled on unverified illustrative routes** (`edge.verified !== true`). Once real verified GeoJSON paths are loaded and marked `verified: true` in `ROUTE_EDGES`, voice guidance unlocks automatically.

## 6. Upgrade Official Photos & Genuine 360° Panoramas
- Save permission-approved photos into `public/images/official/` and flip `status: 'verified-official'` in `src/data/imageManifest.ts`.
- Replace simulated scenes in `src/data/panoramaData.ts` only with genuine equirectangular 360° captures (`isTrue360Panorama: true`).
