/**
 * Framework-agnostic flight-search request handler.
 *
 * Takes a parsed query bag + the process env, returns a status + JSON body.
 * Wrapped by `vitePlugin.ts` in dev and `api/flights.ts` in production.
 */

import { AIRPORTS } from '../src/data/airports';
import type { Flight } from '../src/types';
import { loadConfig, searchFlightOffers } from './amadeus';
import { mapOffersToFlights } from './mapper';

export type FlightSearchQuery = {
  origin?: string;
  countries?: string;
  destinations?: string;
  startDate?: string;
  endDate?: string;
  cabin?: string;
  maxPrice?: string;
  nonStop?: string;
  adults?: string;
};

export type FlightSearchResponse = {
  flights: Flight[];
  source: 'amadeus';
  destinationsQueried: string[];
  errors?: string[];
};

export type ErrorResponse = { error: string };

const VALID_CABINS = new Set(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST']);

/** Cap fan-out so a "Search flights to France" with N airports doesn't burn the API quota. */
const MAX_DESTINATIONS_PER_REQUEST = 5;

export async function handleFlightSearch(
  query: FlightSearchQuery,
  env: Record<string, string | undefined>,
): Promise<{ status: number; body: FlightSearchResponse | ErrorResponse }> {
  const config = loadConfig(env);
  if (!config) {
    return {
      status: 503,
      body: {
        error:
          'Amadeus credentials not configured. Copy .env.example to .env and set AMADEUS_API_KEY and AMADEUS_API_SECRET.',
      },
    };
  }

  const origin = query.origin?.toUpperCase();
  if (!origin) {
    return { status: 400, body: { error: 'origin (IATA code) is required for a live search' } };
  }

  const departureDate = query.startDate;
  if (!departureDate || !/^\d{4}-\d{2}-\d{2}$/.test(departureDate)) {
    return { status: 400, body: { error: 'startDate (YYYY-MM-DD) is required' } };
  }

  let destinations: string[] = [];
  if (query.destinations) {
    destinations = query.destinations
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
  } else if (query.countries) {
    const countries = query.countries
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    destinations = AIRPORTS.filter((a) => countries.includes(a.country)).map((a) => a.code);
  }

  destinations = destinations.filter((code) => code !== origin);

  if (destinations.length === 0) {
    return {
      status: 400,
      body: {
        error:
          'At least one destination country or destination airport (different from origin) is required.',
      },
    };
  }

  const capped = destinations.slice(0, MAX_DESTINATIONS_PER_REQUEST);

  const cabinUpper = query.cabin?.toUpperCase();
  const travelClass =
    cabinUpper && VALID_CABINS.has(cabinUpper)
      ? (cabinUpper as 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST')
      : undefined;

  const maxPrice =
    query.maxPrice !== undefined && !Number.isNaN(Number(query.maxPrice))
      ? Number(query.maxPrice)
      : undefined;
  const nonStop = query.nonStop === 'true' ? true : undefined;
  const adults =
    query.adults !== undefined && !Number.isNaN(Number(query.adults))
      ? Math.max(1, Math.floor(Number(query.adults)))
      : 1;

  const allFlights: Flight[] = [];
  const errors: string[] = [];

  await Promise.all(
    capped.map(async (dest) => {
      try {
        const offers = await searchFlightOffers(config, {
          origin,
          destination: dest,
          departureDate,
          adults,
          travelClass,
          nonStop,
          currencyCode: 'USD',
          maxPrice,
          max: 10,
        });
        allFlights.push(...mapOffersToFlights(offers));
      } catch (err) {
        errors.push(`${origin}→${dest}: ${(err as Error).message}`);
      }
    }),
  );

  const seen = new Set<string>();
  const deduped = allFlights.filter((f) => {
    if (seen.has(f.id)) return false;
    seen.add(f.id);
    return true;
  });

  return {
    status: 200,
    body: {
      flights: deduped,
      source: 'amadeus',
      destinationsQueried: capped,
      errors: errors.length > 0 ? errors : undefined,
    },
  };
}
