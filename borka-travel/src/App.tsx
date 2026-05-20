import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { FilterSidebar } from './components/FilterSidebar';
import { FlightCard } from './components/FlightCard';
import { Hero } from './components/Hero';
import { ResultsHeader, type ViewMode } from './components/ResultsHeader';
import { SearchBar } from './components/SearchBar';
import { FLIGHTS } from './data/flights';
import { ApiError, isLiveSearchable, searchFlights } from './lib/api';
import {
  applyFilters,
  formatDuration,
  formatHumanDateLong,
  formatTime,
  isoDate,
  sortFlights,
} from './lib/search';
import type { Filters, Flight, SortKey } from './types';

type DataSource = 'mock' | 'amadeus';

type LiveState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; flights: Flight[]; warnings?: string[] }
  | { status: 'error'; message: string };

const GlobeView = lazy(() =>
  import('./components/GlobeView').then((m) => ({ default: m.GlobeView })),
);

const PAGE_SIZE = 15;

function defaultFilters(): Filters {
  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const startStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const end = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
  const endStr = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
  return {
    origin: null,
    destinations: [],
    countries: [],
    startDate: startStr,
    endDate: endStr,
    timesOfDay: [],
    maxStops: null,
    maxPrice: null,
    maxDurationMinutes: null,
    airlines: [],
    cabins: [],
  };
}

export default function App() {
  const [filters, setFiltersInternal] = useState<Filters>(defaultFilters);
  const [sort, setSortInternal] = useState<SortKey>('best');
  const [page, setPage] = useState(1);
  const [searched, setSearched] = useState(false);
  const [view, setView] = useState<ViewMode>('list');
  const [selectedFlightId, setSelectedFlightId] = useState<string | null>(null);
  const [live, setLive] = useState<LiveState>({ status: 'idle' });
  const liveAbort = useRef<AbortController | null>(null);

  // Wrap the setters so any filter / sort change resets pagination — avoids
  // the setState-in-effect anti-pattern.
  const setFilters: Dispatch<SetStateAction<Filters>> = useCallback((next) => {
    setFiltersInternal(next);
    setPage(1);
  }, []);
  const setSort: Dispatch<SetStateAction<SortKey>> = useCallback((next) => {
    setSortInternal(next);
    setPage(1);
  }, []);

  const handleSearch = useCallback(() => {
    setSearched(true);
    if (!isLiveSearchable(filters)) {
      setLive({ status: 'idle' });
      return;
    }
    liveAbort.current?.abort();
    const controller = new AbortController();
    liveAbort.current = controller;
    setLive({ status: 'loading' });
    searchFlights(filters, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setLive({ status: 'success', flights: res.flights, warnings: res.errors });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof ApiError || err instanceof Error
            ? err.message
            : 'Unknown error contacting flight search.';
        setLive({ status: 'error', message });
      });
  }, [filters]);

  useEffect(() => {
    return () => liveAbort.current?.abort();
  }, []);

  const dataset: Flight[] =
    live.status === 'success' && live.flights.length > 0 ? live.flights : FLIGHTS;
  const dataSource: DataSource = live.status === 'success' && live.flights.length > 0 ? 'amadeus' : 'mock';

  const priceBounds = useMemo(() => {
    const all = dataset.map((f) => f.priceUSD);
    return { min: Math.min(...all), max: Math.max(...all) };
  }, [dataset]);

  const durationBounds = useMemo(() => {
    const all = dataset.map((f) => f.durationMinutes);
    return { min: Math.min(...all), max: Math.max(...all) };
  }, [dataset]);

  const results = useMemo(() => {
    // When we have live Amadeus results, the upstream API already filtered by
    // origin/destination/date/cabin — so skip those local filters (which would
    // otherwise reject everything when origin/dest airports aren't in our
    // hard-coded AIRPORTS list). All other filters still apply.
    const base =
      dataSource === 'amadeus'
        ? applyFilters(dataset, {
            ...filters,
            origin: null,
            destinations: [],
            countries: [],
            startDate: null,
            endDate: null,
            cabins: [],
          })
        : applyFilters(dataset, filters);
    return sortFlights(base, sort);
  }, [dataset, dataSource, filters, sort]);

  const visible = results.slice(0, page * PAGE_SIZE);
  const hasMore = visible.length < results.length;

  const dateLabel =
    filters.startDate && filters.endDate
      ? `${formatHumanDateLong(filters.startDate)} → ${formatHumanDateLong(filters.endDate)}`
      : filters.startDate
        ? `From ${formatHumanDateLong(filters.startDate)}`
        : 'Any date';

  return (
    <div className="min-h-screen flex flex-col">
      <Hero />

      <SearchBar filters={filters} onChange={setFilters} onSearch={handleSearch} />

      <main className="mx-auto w-full max-w-6xl px-4 pt-8 pb-16 flex-1">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {filters.countries.length > 0
                ? `Flights to ${filters.countries.join(', ')}`
                : 'All available flights'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">{dateLabel}</p>
          </div>
          <DataSourceBadge source={dataSource} live={live} />
        </div>

        <LiveBanner live={live} />

        <div className="flex flex-col lg:flex-row gap-6">
          <FilterSidebar
            filters={filters}
            onChange={setFilters}
            priceBounds={priceBounds}
            durationBounds={durationBounds}
          />

          <section className="flex-1 min-w-0 space-y-4">
            <ResultsHeader
              count={results.length}
              sort={sort}
              onSortChange={setSort}
              view={view}
              onViewChange={setView}
            />

            {results.length === 0 ? (
              <EmptyState onReset={() => setFilters(defaultFilters())} />
            ) : view === 'globe' ? (
              <Suspense fallback={<GlobeFallback />}>
                <GlobeView
                  flights={results}
                  selectedId={selectedFlightId}
                  onSelect={setSelectedFlightId}
                />
                <SelectedFlightStrip
                  flights={results}
                  selectedId={selectedFlightId}
                  onSelect={setSelectedFlightId}
                />
              </Suspense>
            ) : (
              <>
                <div className="space-y-3">
                  {visible.map((f) => (
                    <FlightCard key={f.id} flight={f} />
                  ))}
                </div>
                {hasMore && (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setPage((p) => p + 1)}
                      className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:border-brand-400 hover:text-brand-700 shadow-sm"
                    >
                      Show more flights ({results.length - visible.length} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} Borka Travel. Demo using mock data.</span>
          <span className="font-medium">
            {searched ? '🔎 Searched' : 'Tip: Refine using filters on the left'}
          </span>
        </div>
      </footer>
    </div>
  );
}

function DataSourceBadge({ source, live }: { source: DataSource; live: LiveState }) {
  if (live.status === 'loading') {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-slate-900 text-white px-3 py-1 text-xs font-semibold">
        <span className="h-2 w-2 rounded-full bg-white/80 animate-pulse" />
        Searching Amadeus…
      </span>
    );
  }
  if (source === 'amadeus') {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 text-xs font-semibold">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        Live · Amadeus
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 text-xs font-semibold">
      <span className="h-2 w-2 rounded-full bg-amber-500" />
      Demo data
    </span>
  );
}

function LiveBanner({ live }: { live: LiveState }) {
  if (live.status === 'error') {
    return (
      <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        <span className="font-semibold">Live search failed.</span>{' '}
        <span className="opacity-90">{live.message}</span>
        <span className="block opacity-75 mt-1 text-xs">
          Showing demo data instead. Check your Amadeus credentials and try again.
        </span>
      </div>
    );
  }
  if (live.status === 'success' && live.flights.length === 0) {
    return (
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
        Amadeus returned no offers for that route. Try a different date or destination.
        {live.warnings && live.warnings.length > 0 && (
          <ul className="mt-1 list-disc list-inside text-xs opacity-75">
            {live.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  if (live.status === 'success' && live.warnings && live.warnings.length > 0) {
    return (
      <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <span className="font-semibold">Partial results.</span> Some destinations failed:
        <ul className="mt-1 list-disc list-inside">
          {live.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </div>
    );
  }
  return null;
}

function GlobeFallback() {
  return (
    <div className="rounded-2xl bg-slate-950 text-white border border-slate-200/80 shadow-card overflow-hidden h-[560px] grid place-items-center">
      <div className="text-center">
        <div className="mx-auto mb-3 h-10 w-10 rounded-full border-2 border-white/20 border-t-white animate-spin" />
        <p className="text-sm font-semibold">Loading 3D globe…</p>
        <p className="text-xs text-white/60 mt-1">Rendering the world, hold tight</p>
      </div>
    </div>
  );
}

function SelectedFlightStrip({
  flights,
  selectedId,
  onSelect,
}: {
  flights: Flight[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const selected = selectedId ? flights.find((f) => f.id === selectedId) ?? null : null;
  const preview = (selected ? [selected] : flights.slice(0, 6)) as Flight[];

  return (
    <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-slate-900">
          {selected ? 'Selected route' : 'Tap an arc to inspect a route'}
        </h3>
        {selected && (
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Clear selection
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {preview.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => onSelect(f.id === selectedId ? null : f.id)}
            className={`text-left rounded-xl border p-3 transition ${
              f.id === selectedId
                ? 'border-brand-500 ring-2 ring-brand-200 bg-brand-50/40'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: f.airline.color }}
                />
                <span className="text-xs font-semibold text-slate-800">
                  {f.airline.code} {f.flightNumber}
                </span>
              </div>
              <span className="text-sm font-extrabold tabular-nums text-slate-900">
                ${f.priceUSD.toLocaleString()}
              </span>
            </div>
            <div className="mt-1.5 text-sm font-bold text-slate-900">
              {f.origin.emoji} {f.origin.code} → {f.destination.emoji} {f.destination.code}
            </div>
            <div className="text-[11px] text-slate-500">
              {formatHumanDateLong(isoDate(f.departure))}
            </div>
            <div className="text-[11px] text-slate-500">
              {formatTime(f.departure)} → {formatTime(f.arrival)} ·{' '}
              {formatDuration(f.durationMinutes)} ·{' '}
              {f.stops === 0 ? 'Direct' : `${f.stops} stop${f.stops > 1 ? 's' : ''}`}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center">
      <div className="text-4xl mb-3">🛫</div>
      <h3 className="text-lg font-bold text-slate-900">No flights match your filters</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
        Try widening your date range, removing destination countries, or relaxing the
        max price and flight time.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-4 py-2 shadow-sm"
      >
        Reset filters
      </button>
    </div>
  );
}
