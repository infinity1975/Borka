/**
 * Serverless entrypoint for `/api/flights`.
 *
 * Compatible with Vercel and other platforms that auto-discover an `api/` folder
 * exporting a Web `Request → Response` handler.
 */

import { handleFlightSearch, type FlightSearchQuery } from '../server/handler';

export const config = { runtime: 'edge' as const };

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const query = Object.fromEntries(url.searchParams) as FlightSearchQuery;
  const result = await handleFlightSearch(query, process.env as Record<string, string | undefined>);
  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: { 'Content-Type': 'application/json' },
  });
}
