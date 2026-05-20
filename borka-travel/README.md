# Borka Travel ✈️

A modern flight search engine built with **Vite + React + TypeScript + Tailwind CSS**.

By default it runs on a deterministic mock dataset so the UI works with zero
configuration. Add free [Amadeus Self-Service](https://developers.amadeus.com)
API keys to a `.env` file and the **Search** button starts returning real
flight offers from the global GDS feed.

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

When no Amadeus credentials are configured (or the user hasn't pressed Search
with an origin + destination), the dataset is generated from a seeded PRNG in
`src/data/flights.ts`, so reloads are stable but every airport pair, airline,
time-of-day and price range is represented.

## Getting started

```bash
npm install
npm run dev
```

Then open the URL printed in the terminal (typically <http://localhost:5173>).

### Enabling real flight data (Amadeus)

1. Sign up at <https://developers.amadeus.com> (free) and create an app to get
   an **API Key** and **API Secret**.
2. Copy the env template and paste your keys:

   ```bash
   cp .env.example .env
   # edit .env and fill AMADEUS_API_KEY / AMADEUS_API_SECRET
   ```

3. Restart `npm run dev`.
4. In the UI pick a specific **From** airport and a **To country**, then press
   **Search**. Results in the list/globe come straight from Amadeus's
   `flight-offers` endpoint and the header shows a green **Live · Amadeus**
   badge. If credentials are missing or the call fails, you fall back to the
   demo dataset and see an amber banner.

Notes on the live integration:

- Searches without an origin + destination still use mock data; Amadeus
  requires concrete IATA codes.
- A "To country" with many airports fans out into up to 5 parallel
  Amadeus calls (one per airport in that country) to avoid hammering your
  free-tier quota.
- The free **Test** environment returns realistic but sandboxed pricing.
  Set `AMADEUS_ENV=production` in `.env` once your live keys are approved.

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
  lib/api.ts         Browser-side client for /api/flights
  types.ts           Shared TypeScript types
  App.tsx            App shell wiring filters, sorting, view toggle, pagination
server/
  amadeus.ts         OAuth + flight-offers client (token cached in-memory)
  mapper.ts          Amadeus response → Borka's `Flight` shape
  handler.ts         Framework-agnostic request handler
  vitePlugin.ts      Mounts /api/flights as Vite dev middleware
api/
  flights.ts         Same handler exposed as a Vercel edge function
```

### Deploying

The `api/flights.ts` file is a standard Web `Request → Response` handler that
works as-is on Vercel (auto-detected from the `api/` folder). For
Netlify/Cloudflare Workers, wrap `handleFlightSearch` from
`server/handler.ts` in the equivalent adapter and set the same env vars in your
hosting provider's dashboard.

The globe view uses [`react-globe.gl`](https://github.com/vasturiano/react-globe.gl)
(WebGL via three.js) and is lazy-loaded — the 3D bundle is only fetched when the
user clicks the Globe tab, so the initial page load remains lean.

## Notes

- Times are treated as naïve **local time** at each airport — sufficient for a search-engine UX over mock data.
- ~3,000 flights are generated over a 120-day window starting two days before today.
- Without Amadeus keys the app is fully client-side; with keys, a tiny serverless
  proxy (Vite dev middleware or `/api/flights`) keeps the secret off the browser.
