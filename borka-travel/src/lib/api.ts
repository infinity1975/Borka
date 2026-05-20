import type { Filters, Flight } from '../types';

export type ApiResult = {
  flights: Flight[];
  source: 'amadeus';
  destinationsQueried?: string[];
  errors?: string[];
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

const CABIN_TO_AMADEUS: Record<Flight['cabin'], string> = {
  Economy: 'ECONOMY',
  Premium: 'PREMIUM_ECONOMY',
  Business: 'BUSINESS',
  First: 'FIRST',
};

/** True when the filters describe a query Amadeus can answer. */
export function isLiveSearchable(filters: Filters): boolean {
  return Boolean(
    filters.origin &&
      filters.startDate &&
      (filters.countries.length > 0 || filters.destinations.length > 0),
  );
}

export async function searchFlights(filters: Filters, signal?: AbortSignal): Promise<ApiResult> {
  const params = new URLSearchParams();
  if (filters.origin) params.set('origin', filters.origin);
  if (filters.destinations.length > 0) {
    params.set('destinations', filters.destinations.join(','));
  }
  if (filters.countries.length > 0) {
    params.set('countries', filters.countries.join(','));
  }
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  if (filters.cabins.length === 1) {
    params.set('cabin', CABIN_TO_AMADEUS[filters.cabins[0]]);
  }
  if (filters.maxPrice !== null) params.set('maxPrice', String(filters.maxPrice));
  if (filters.maxStops === 0) params.set('nonStop', 'true');

  const res = await fetch(`/api/flights?${params.toString()}`, { signal });
  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new ApiError(`Bad response from /api/flights (${res.status})`, res.status);
  }

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : null) ?? `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as ApiResult;
}
