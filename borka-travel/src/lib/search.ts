import type { Filters, Flight, SortKey, TimeOfDay } from '../types';

export function getTimeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export const TIME_OF_DAY_LABEL: Record<TimeOfDay, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  night: 'Night',
};

export const TIME_OF_DAY_RANGE: Record<TimeOfDay, string> = {
  morning: '5:00 – 11:59',
  afternoon: '12:00 – 16:59',
  evening: '17:00 – 20:59',
  night: '21:00 – 4:59',
};

/** Parse our naive local ISO string (YYYY-MM-DDTHH:mm) without timezone shifts. */
export function parseLocalIso(iso: string): Date {
  const [datePart, timePart] = iso.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = timePart.split(':').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0, 0, 0);
}

/** Get just the YYYY-MM-DD portion of an ISO. */
export function isoDate(iso: string): string {
  return iso.slice(0, 10);
}

/** Format duration minutes as `Xh Ym`. */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** Format an ISO datetime to `HH:mm`. */
export function formatTime(iso: string): string {
  return iso.slice(11, 16);
}

/** Format a date string `YYYY-MM-DD` to e.g. `Mon, May 24`. */
export function formatHumanDate(dateStr: string): string {
  const d = parseLocalIso(`${dateStr}T00:00`);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatHumanDateLong(dateStr: string): string {
  const d = parseLocalIso(`${dateStr}T00:00`);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/** Whether `dateStr` falls inside [start, end] (both inclusive, both YYYY-MM-DD). */
function inDateRange(dateStr: string, start: string | null, end: string | null): boolean {
  if (!start && !end) return true;
  if (start && dateStr < start) return false;
  if (end && dateStr > end) return false;
  return true;
}

export function applyFilters(flights: Flight[], filters: Filters): Flight[] {
  return flights.filter((f) => {
    if (filters.origin && f.origin.code !== filters.origin) return false;

    if (filters.destinations.length > 0 && !filters.destinations.includes(f.destination.code)) {
      return false;
    }

    if (
      filters.countries.length > 0 &&
      !filters.countries.includes(f.destination.country)
    ) {
      return false;
    }

    if (!inDateRange(isoDate(f.departure), filters.startDate, filters.endDate)) return false;

    if (filters.timesOfDay.length > 0) {
      const depHour = Number(f.departure.slice(11, 13));
      if (!filters.timesOfDay.includes(getTimeOfDay(depHour))) return false;
    }

    if (filters.maxStops !== null && f.stops > filters.maxStops) return false;

    if (filters.maxPrice !== null && f.priceUSD > filters.maxPrice) return false;

    if (filters.maxDurationMinutes !== null && f.durationMinutes > filters.maxDurationMinutes) {
      return false;
    }

    if (filters.airlines.length > 0 && !filters.airlines.includes(f.airline.code)) return false;

    if (filters.cabins.length > 0 && !filters.cabins.includes(f.cabin)) return false;

    return true;
  });
}

export function sortFlights(flights: Flight[], sort: SortKey): Flight[] {
  const copy = flights.slice();
  switch (sort) {
    case 'cheapest':
      copy.sort((a, b) => a.priceUSD - b.priceUSD);
      break;
    case 'fastest':
      copy.sort((a, b) => a.durationMinutes - b.durationMinutes);
      break;
    case 'earliest':
      copy.sort((a, b) => a.departure.localeCompare(b.departure));
      break;
    case 'best':
    default:
      // Lower is better: weighted combo of price (normalized) + duration (normalized).
      // We use simple z-ish scoring relative to the slice itself.
      if (copy.length > 0) {
        const minP = Math.min(...copy.map((f) => f.priceUSD));
        const maxP = Math.max(...copy.map((f) => f.priceUSD));
        const minD = Math.min(...copy.map((f) => f.durationMinutes));
        const maxD = Math.max(...copy.map((f) => f.durationMinutes));
        const norm = (v: number, lo: number, hi: number) => (hi === lo ? 0 : (v - lo) / (hi - lo));
        copy.sort(
          (a, b) =>
            norm(a.priceUSD, minP, maxP) * 0.6 +
            norm(a.durationMinutes, minD, maxD) * 0.35 +
            a.stops * 0.05 -
            (norm(b.priceUSD, minP, maxP) * 0.6 +
              norm(b.durationMinutes, minD, maxD) * 0.35 +
              b.stops * 0.05),
        );
      }
      break;
  }
  return copy;
}
