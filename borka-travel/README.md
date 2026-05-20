# Borka Travel ✈️

A modern, fully client-side flight search engine built with **Vite + React + TypeScript + Tailwind CSS** that runs on a deterministic mock dataset.

## What it does

- Search for flights between **any departure/return date interval**
- Filter the results by:
  - **Country** of destination (multi-select)
  - **Departure time of day** — Morning / Afternoon / Evening / Night
  - **Max flight time** (duration slider)
  - **Max price** (slider)
  - **Number of stops** (Direct / ≤1 / ≤2 / Any)
  - **Cabin class** and **airline**
- Sort results by **Best**, **Cheapest**, **Fastest**, or **Earliest**
- Paginated, animated result cards with airline branding and seat availability
- **Switch between List and 3D Globe view** — see filtered routes drawn as animated
  great-circle arcs on an interactive globe (rotate / zoom / click arcs)

All data is generated from a seeded PRNG in `src/data/flights.ts`, so reloads are stable but every airport pair, airline, time-of-day and price range is represented.

## Getting started

```bash
npm install
npm run dev
```

Then open the URL printed in the terminal (typically <http://localhost:5173>).

To produce a production build:

```bash
npm run build
npm run preview
```

## Project layout

```
src/
  components/        UI components (SearchBar, FilterSidebar, FlightCard, GlobeView, …)
  data/              Mock airports, airlines, coordinates and generated flights
  lib/search.ts      Filtering / sorting / formatting helpers
  types.ts           Shared TypeScript types
  App.tsx            App shell wiring filters, sorting, view toggle, pagination
```

The globe view uses [`react-globe.gl`](https://github.com/vasturiano/react-globe.gl)
(WebGL via three.js) and is lazy-loaded — the 3D bundle is only fetched when the
user clicks the Globe tab, so the initial page load remains lean.

## Notes

- Times are treated as naïve **local time** at each airport — sufficient for a search-engine UX over mock data.
- ~3,000 flights are generated over a 120-day window starting two days before today.
- No backend, no API keys — everything runs in the browser.
