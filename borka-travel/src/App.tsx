import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { FilterSidebar } from './components/FilterSidebar';
import { FlightCard } from './components/FlightCard';
import { Hero } from './components/Hero';
import { ResultsHeader, type ViewMode } from './components/ResultsHeader';
import { SearchBar } from './components/SearchBar';
import { FLIGHTS } from './data/flights';
import {
  applyFilters,
  formatDuration,
  formatHumanDateLong,
  formatTime,
  isoDate,
  sortFlights,
} from './lib/search';
import type { Filters, Flight, SortKey } from './types';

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
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [sort, setSort] = useState<SortKey>('best');
  const [page, setPage] = useState(1);
  const [searched, setSearched] = useState(false);
  const [view, setView] = useState<ViewMode>('list');
  const [selectedFlightId, setSelectedFlightId] = useState<string | null>(null);

  // Whenever the filter bar's primary inputs change, reset pagination.
  useEffect(() => {
    setPage(1);
  }, [filters, sort]);

  const priceBounds = useMemo(() => {
    const all = FLIGHTS.map((f) => f.priceUSD);
    return { min: Math.min(...all), max: Math.max(...all) };
  }, []);

  const durationBounds = useMemo(() => {
    const all = FLIGHTS.map((f) => f.durationMinutes);
    return { min: Math.min(...all), max: Math.max(...all) };
  }, []);

  const results = useMemo(() => {
    const filtered = applyFilters(FLIGHTS, filters);
    return sortFlights(filtered, sort);
  }, [filters, sort]);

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

      <SearchBar
        filters={filters}
        onChange={setFilters}
        onSearch={() => setSearched(true)}
      />

      <main className="mx-auto w-full max-w-6xl px-4 pt-8 pb-16 flex-1">
        <div className="mb-5">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {filters.countries.length > 0
              ? `Flights to ${filters.countries.join(', ')}`
              : 'All available flights'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">{dateLabel}</p>
        </div>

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
