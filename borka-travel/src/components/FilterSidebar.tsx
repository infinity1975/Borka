import { useMemo } from 'react';
import { AIRLINES } from '../data/airlines';
import { AIRPORTS } from '../data/airports';
import type { Filters, TimeOfDay } from '../types';
import { TIME_OF_DAY_LABEL, TIME_OF_DAY_RANGE } from '../lib/search';

type Props = {
  filters: Filters;
  onChange: (next: Filters) => void;
  priceBounds: { min: number; max: number };
  durationBounds: { min: number; max: number };
};

const TIMES: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];
const CABINS: Filters['cabins'] = ['Economy', 'Premium', 'Business', 'First'];

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function FilterSidebar({ filters, onChange, priceBounds, durationBounds }: Props) {
  const countries = useMemo(
    () => Array.from(new Set(AIRPORTS.map((a) => a.country))).sort(),
    [],
  );

  const currentMaxPrice = filters.maxPrice ?? priceBounds.max;
  const currentMaxDuration = filters.maxDurationMinutes ?? durationBounds.max;

  return (
    <aside className="w-full lg:w-72 shrink-0">
      <div className="sticky top-4 rounded-2xl bg-white shadow-card border border-slate-200/80 p-5 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Filters</h3>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...filters,
                countries: [],
                timesOfDay: [],
                maxStops: null,
                maxPrice: null,
                maxDurationMinutes: null,
                airlines: [],
                cabins: [],
              })
            }
            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Clear all
          </button>
        </div>

        {/* Time of day */}
        <FilterGroup title="Departure time">
          <div className="grid grid-cols-2 gap-2">
            {TIMES.map((t) => {
              const active = filters.timesOfDay.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    onChange({ ...filters, timesOfDay: toggle(filters.timesOfDay, t) })
                  }
                  className={`text-left rounded-xl border px-3 py-2 transition ${
                    active
                      ? 'border-brand-500 bg-brand-50 text-brand-800 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{TIME_OF_DAY_LABEL[t]}</div>
                  <div className="text-[10px] text-slate-500">{TIME_OF_DAY_RANGE[t]}</div>
                </button>
              );
            })}
          </div>
        </FilterGroup>

        {/* Country */}
        <FilterGroup title="Destination country">
          <div className="max-h-44 overflow-y-auto pr-1 space-y-1">
            {countries.map((c) => (
              <label
                key={c}
                className="flex items-center gap-2 text-sm text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  checked={filters.countries.includes(c)}
                  onChange={() =>
                    onChange({ ...filters, countries: toggle(filters.countries, c) })
                  }
                />
                <span>{c}</span>
              </label>
            ))}
          </div>
        </FilterGroup>

        {/* Stops */}
        <FilterGroup title="Stops">
          <div className="flex gap-2">
            {[
              { label: 'Any', value: null },
              { label: 'Direct', value: 0 },
              { label: '≤ 1', value: 1 },
              { label: '≤ 2', value: 2 },
            ].map((opt) => {
              const active = filters.maxStops === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onChange({ ...filters, maxStops: opt.value })}
                  className={`flex-1 rounded-lg border px-2 py-2 text-xs font-semibold ${
                    active
                      ? 'border-brand-500 bg-brand-50 text-brand-800'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </FilterGroup>

        {/* Price */}
        <FilterGroup title="Max price">
          <input
            type="range"
            min={priceBounds.min}
            max={priceBounds.max}
            step={10}
            value={currentMaxPrice}
            onChange={(e) =>
              onChange({ ...filters, maxPrice: Number(e.target.value) })
            }
            className="w-full accent-brand-600"
          />
          <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
            <span>${priceBounds.min}</span>
            <span className="font-semibold text-slate-700">≤ ${currentMaxPrice}</span>
            <span>${priceBounds.max}</span>
          </div>
        </FilterGroup>

        {/* Duration */}
        <FilterGroup title="Max flight time">
          <input
            type="range"
            min={durationBounds.min}
            max={durationBounds.max}
            step={15}
            value={currentMaxDuration}
            onChange={(e) =>
              onChange({ ...filters, maxDurationMinutes: Number(e.target.value) })
            }
            className="w-full accent-brand-600"
          />
          <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
            <span>{Math.floor(durationBounds.min / 60)}h</span>
            <span className="font-semibold text-slate-700">
              ≤ {Math.floor(currentMaxDuration / 60)}h {currentMaxDuration % 60}m
            </span>
            <span>{Math.floor(durationBounds.max / 60)}h</span>
          </div>
        </FilterGroup>

        {/* Cabin */}
        <FilterGroup title="Cabin">
          <div className="grid grid-cols-2 gap-2">
            {CABINS.map((c) => {
              const active = filters.cabins.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChange({ ...filters, cabins: toggle(filters.cabins, c) })}
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold ${
                    active
                      ? 'border-brand-500 bg-brand-50 text-brand-800'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </FilterGroup>

        {/* Airlines */}
        <FilterGroup title="Airlines">
          <div className="max-h-44 overflow-y-auto pr-1 space-y-1">
            {AIRLINES.map((a) => (
              <label
                key={a.code}
                className="flex items-center gap-2 text-sm text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  checked={filters.airlines.includes(a.code)}
                  onChange={() =>
                    onChange({ ...filters, airlines: toggle(filters.airlines, a.code) })
                  }
                />
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: a.color }}
                />
                <span>{a.name}</span>
              </label>
            ))}
          </div>
        </FilterGroup>
      </div>
    </aside>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">{title}</h4>
      {children}
    </div>
  );
}
