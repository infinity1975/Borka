import type { Flight } from '../types';
import { AIRLINES } from './airlines';
import { AIRPORTS } from './airports';
import { CITY_COORDS } from './coords';

/**
 * A small deterministic PRNG (Mulberry32) so generated flights are stable
 * across reloads while still feeling varied.
 */
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function rand() {
    t += 0x6d2b79f5;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260520);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

/**
 * Format a local Date into a naive ISO-ish string `YYYY-MM-DDTHH:mm`
 * (no timezone) — we treat every flight time as local to its airport.
 */
function toLocalIso(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}`;
}

function addMinutes(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * 60_000);
}

function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function generateFlights(): Flight[] {
  const flights: Flight[] = [];

  // Anchor the date window relative to "today" so the dataset always feels current.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Start a couple of days in the past so users can pick "today" too.
  const windowStart = new Date(today.getTime() - 2 * MS_PER_DAY);
  const WINDOW_DAYS = 120;

  let id = 1;

  for (let dayOffset = 0; dayOffset < WINDOW_DAYS; dayOffset++) {
    const day = new Date(windowStart.getTime() + dayOffset * MS_PER_DAY);

    // 22-32 flights per day across the network.
    const flightsToday = 22 + Math.floor(rand() * 11);
    for (let i = 0; i < flightsToday; i++) {
      const origin = pick(AIRPORTS);
      let destination = pick(AIRPORTS);
      // Ensure different airport AND coordinates available.
      let safety = 0;
      while (
        (destination.code === origin.code || !CITY_COORDS[destination.code] || !CITY_COORDS[origin.code]) &&
        safety < 10
      ) {
        destination = pick(AIRPORTS);
        safety++;
      }
      if (destination.code === origin.code) continue;

      const distKm = haversineKm(CITY_COORDS[origin.code], CITY_COORDS[destination.code]);
      // ~840 km/h cruise + 30 min ground/taxi overhead.
      const baseMinutes = Math.round((distKm / 840) * 60 + 30);
      // Random jitter for delays / routing differences.
      const durationMinutes = Math.max(50, baseMinutes + Math.round((rand() - 0.5) * 40));

      // Stops: most long-haul over 9000km tend to have a stop sometimes.
      let stops = 0;
      if (distKm > 4000 && rand() < 0.35) stops = 1;
      if (distKm > 9000 && rand() < 0.5) stops = 1 + (rand() < 0.2 ? 1 : 0);

      const airline = pick(AIRLINES);

      // Departure hour distribution favors business-friendly times.
      const hour = Math.floor(rand() * 24);
      const minute = pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
      const departure = new Date(day);
      departure.setHours(hour, minute, 0, 0);
      const totalMinutes = durationMinutes + stops * (40 + Math.floor(rand() * 90));
      const arrival = addMinutes(departure, totalMinutes);

      // Price scales with distance, cabin multiplier, and a bit of demand noise.
      const cabinRoll = rand();
      const cabin: Flight['cabin'] =
        cabinRoll < 0.7 ? 'Economy' : cabinRoll < 0.88 ? 'Premium' : cabinRoll < 0.97 ? 'Business' : 'First';
      const cabinMult =
        cabin === 'Economy' ? 1 : cabin === 'Premium' ? 1.6 : cabin === 'Business' ? 3.1 : 5.4;
      const base = 60 + distKm * 0.08;
      const demand = 0.85 + rand() * 0.5;
      const priceUSD = Math.round(base * cabinMult * demand);

      flights.push({
        id: `FL-${id.toString().padStart(5, '0')}`,
        airline,
        flightNumber: `${airline.code}${100 + Math.floor(rand() * 8900)}`,
        origin,
        destination,
        departure: toLocalIso(departure),
        arrival: toLocalIso(arrival),
        durationMinutes: totalMinutes,
        stops,
        priceUSD,
        cabin,
        seatsLeft: 1 + Math.floor(rand() * 24),
      });
      id++;
    }
  }

  return flights;
}

export const FLIGHTS: Flight[] = generateFlights();
