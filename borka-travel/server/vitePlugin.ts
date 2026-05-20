/**
 * Vite dev-server plugin that mounts `/api/flights` as middleware.
 *
 * In production you should deploy `api/flights.ts` as a serverless function
 * (Vercel/Netlify/Cloudflare) — see README.
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { handleFlightSearch, type FlightSearchQuery } from './handler';

export function amadeusApiPlugin(env: Record<string, string | undefined>): Plugin {
  return {
    name: 'borka-amadeus-api',
    configureServer(server) {
      server.middlewares.use(
        '/api/flights',
        async (req: IncomingMessage, res: ServerResponse) => {
          try {
            const url = new URL(req.url ?? '/', 'http://localhost');
            const query = Object.fromEntries(url.searchParams) as FlightSearchQuery;
            const result = await handleFlightSearch(query, env);
            res.statusCode = result.status;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result.body));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: (err as Error).message }));
          }
        },
      );
    },
  };
}
