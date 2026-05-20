/**
 * Tiny Amadeus Self-Service client.
 *
 * Docs: https://developers.amadeus.com/self-service/category/flights
 *
 * We deliberately avoid the official SDK so this stays:
 *  - dependency-free (just global `fetch`, requires Node 18+)
 *  - easy to run from a Vite middleware OR a serverless function
 */

export type AmadeusConfig = {
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
};

export type AmadeusSegment = {
  departure: { iataCode: string; at: string; terminal?: string };
  arrival: { iataCode: string; at: string; terminal?: string };
  carrierCode: string;
  number: string;
  duration?: string;
  numberOfStops?: number;
};

export type AmadeusOffer = {
  id: string;
  itineraries: Array<{
    duration: string;
    segments: AmadeusSegment[];
  }>;
  price: { currency: string; grandTotal: string; total: string };
  travelerPricings?: Array<{
    fareDetailsBySegment: Array<{ cabin: string; class: string }>;
  }>;
  numberOfBookableSeats?: number;
};

export type AmadeusFlightOffersResponse = {
  data: AmadeusOffer[];
  dictionaries?: {
    locations?: Record<string, { cityCode?: string; countryCode?: string }>;
    carriers?: Record<string, string>;
    aircraft?: Record<string, string>;
    currencies?: Record<string, string>;
  };
  meta?: { count?: number };
};

export type SearchParams = {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  adults?: number;
  travelClass?: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
  nonStop?: boolean;
  currencyCode?: string;
  maxPrice?: number;
  max?: number;
};

export function loadConfig(env: Record<string, string | undefined>): AmadeusConfig | null {
  const apiKey = env.AMADEUS_API_KEY;
  const apiSecret = env.AMADEUS_API_SECRET;
  if (!apiKey || !apiSecret) return null;
  const useProd = env.AMADEUS_ENV === 'production';
  return {
    apiKey,
    apiSecret,
    baseUrl: useProd ? 'https://api.amadeus.com' : 'https://test.api.amadeus.com',
  };
}

type TokenCache = { token: string; expiresAt: number };
let tokenCache: TokenCache | null = null;

async function getToken(config: AmadeusConfig): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000) {
    return tokenCache.token;
  }
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.apiKey,
    client_secret: config.apiSecret,
  });
  const res = await fetch(`${config.baseUrl}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Amadeus auth failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

export async function searchFlightOffers(
  config: AmadeusConfig,
  params: SearchParams,
): Promise<AmadeusFlightOffersResponse> {
  const token = await getToken(config);
  const query = new URLSearchParams({
    originLocationCode: params.origin,
    destinationLocationCode: params.destination,
    departureDate: params.departureDate,
    adults: String(params.adults ?? 1),
    currencyCode: params.currencyCode ?? 'USD',
    max: String(params.max ?? 20),
  });
  if (params.returnDate) query.set('returnDate', params.returnDate);
  if (params.travelClass) query.set('travelClass', params.travelClass);
  if (params.nonStop !== undefined) query.set('nonStop', String(params.nonStop));
  if (params.maxPrice !== undefined) query.set('maxPrice', String(Math.floor(params.maxPrice)));

  const res = await fetch(`${config.baseUrl}/v2/shopping/flight-offers?${query.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Amadeus search failed (${res.status}): ${text.slice(0, 300)}`);
  }
  return (await res.json()) as AmadeusFlightOffersResponse;
}
