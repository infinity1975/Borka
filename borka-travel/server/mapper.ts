/**
 * Map Amadeus `flight-offers` responses into Borka's `Flight` shape.
 *
 * We collapse each *itinerary* (an A→B journey, possibly with layovers) into a
 * single `Flight`, mirroring how the mock dataset treats each row as one journey.
 */

import { airlineByCode } from '../src/data/airlines';
import { airportByCode } from '../src/data/airports';
import type { Airline, Airport, Flight } from '../src/types';
import type { AmadeusFlightOffersResponse } from './amadeus';

const CABIN_MAP: Record<string, Flight['cabin']> = {
  ECONOMY: 'Economy',
  PREMIUM_ECONOMY: 'Premium',
  BUSINESS: 'Business',
  FIRST: 'First',
};

function flagEmoji(countryCode?: string): string {
  if (!countryCode || countryCode.length !== 2) return '🛫';
  const cc = countryCode.toUpperCase();
  const base = 127397;
  return String.fromCodePoint(cc.charCodeAt(0) + base, cc.charCodeAt(1) + base);
}

/** Deterministic pleasant colour for unknown carriers (HSL hash of code). */
function colorForCode(code: string): string {
  let h = 0;
  for (let i = 0; i < code.length; i++) {
    h = (h * 31 + code.charCodeAt(i)) >>> 0;
  }
  return `hsl(${h % 360}, 65%, 38%)`;
}

function airlineFor(code: string, dict?: Record<string, string>): Airline {
  const known = airlineByCode(code);
  if (known) return known;
  return { code, name: dict?.[code] ?? code, color: colorForCode(code) };
}

function airportFor(
  code: string,
  dict?: Record<string, { cityCode?: string; countryCode?: string }>,
): Airport {
  const known = airportByCode(code);
  if (known) return known;
  const loc = dict?.[code];
  const country = loc?.countryCode ?? '';
  return {
    code,
    city: loc?.cityCode ?? code,
    country: country || 'Unknown',
    countryCode: country,
    emoji: flagEmoji(country),
  };
}

/** Parse ISO-8601 durations like `PT8H35M` → minutes. */
function parseIsoDuration(iso: string | undefined): number {
  if (!iso) return 0;
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?$/);
  if (!m) return 0;
  return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
}

/**
 * Amadeus returns local datetimes with seconds, e.g. `2026-05-24T08:35:00`.
 * Borka's `Flight.departure/arrival` is naive local `YYYY-MM-DDTHH:mm`.
 */
function toNaiveLocal(at: string): string {
  const t = at.includes('T') ? at : `${at}T00:00`;
  return t.slice(0, 16);
}

export function mapOffersToFlights(response: AmadeusFlightOffersResponse): Flight[] {
  const carriers = response.dictionaries?.carriers;
  const locations = response.dictionaries?.locations;
  const flights: Flight[] = [];

  for (const offer of response.data ?? []) {
    const itinerary = offer.itineraries[0];
    if (!itinerary || itinerary.segments.length === 0) continue;

    const first = itinerary.segments[0];
    const last = itinerary.segments[itinerary.segments.length - 1];
    const cabinRaw =
      offer.travelerPricings?.[0]?.fareDetailsBySegment?.[0]?.cabin?.toUpperCase() ?? 'ECONOMY';
    const cabin = CABIN_MAP[cabinRaw] ?? 'Economy';
    const priceUSD = Math.round(Number(offer.price.grandTotal ?? offer.price.total ?? 0));

    flights.push({
      id: `am-${offer.id}`,
      airline: airlineFor(first.carrierCode, carriers),
      flightNumber: first.number,
      origin: airportFor(first.departure.iataCode, locations),
      destination: airportFor(last.arrival.iataCode, locations),
      departure: toNaiveLocal(first.departure.at),
      arrival: toNaiveLocal(last.arrival.at),
      durationMinutes: parseIsoDuration(itinerary.duration),
      stops: itinerary.segments.length - 1,
      priceUSD,
      cabin,
      seatsLeft: offer.numberOfBookableSeats ?? 9,
    });
  }
  return flights;
}
