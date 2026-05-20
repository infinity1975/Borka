import { useMemo, useState } from 'react';
import { AIRPORTS } from '../data/airports';
import type { Filters } from '../types';

type Props = {
  filters: Filters;
  onChange: (next: Filters) => void;
  onSearch: () => void;
};

function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function SearchBar({ filters, onChange, onSearch }: Props) {
  const [destInput, setDestInput] = useState('');

  const countries = useMemo(
    () => Array.from(new Set(AIRPORTS.map((a) => a.country))).sort(),
    [],
  );

  const minDate = todayIso();

  return (
    <div className="relative -mt-12 mx-auto w-full max-w-6xl px-4">
      <div className="rounded-2xl bg-white/95 backdrop-blur shadow-card border border-slate-200/80 p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
          {/* Origin */}
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold tracking-wide text-slate-500 uppercase mb-1">
              From
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium hover:border-slate-300 focus:border-brand-500 focus:ring-0"
              value={filters.origin ?? ''}
              onChange={(e) =>
                onChange({ ...filters, origin: e.target.value === '' ? null : e.target.value })
              }
            >
              <option value="">Any origin</option>
              {AIRPORTS.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.emoji} {a.city} ({a.code}) — {a.country}
                </option>
              ))}
            </select>
          </div>

          {/* Destination country */}
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold tracking-wide text-slate-500 uppercase mb-1">
              To country
            </label>
            <input
              list="country-list"
              placeholder="Any country"
              value={destInput}
              onChange={(e) => setDestInput(e.target.value)}
              onBlur={() => {
                const v = destInput.trim();
                if (!v) {
                  onChange({ ...filters, countries: [] });
                  return;
                }
                if (countries.includes(v) && !filters.countries.includes(v)) {
                  onChange({ ...filters, countries: [...filters.countries, v] });
                  setDestInput('');
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  (e.target as HTMLInputElement).blur();
                  onSearch();
                }
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium hover:border-slate-300 focus:border-brand-500"
            />
            <datalist id="country-list">
              {countries.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          {/* Depart */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold tracking-wide text-slate-500 uppercase mb-1">
              Depart
            </label>
            <input
              type="date"
              min={minDate}
              value={filters.startDate ?? ''}
              onChange={(e) =>
                onChange({ ...filters, startDate: e.target.value || null })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium hover:border-slate-300 focus:border-brand-500"
            />
          </div>

          {/* Return */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold tracking-wide text-slate-500 uppercase mb-1">
              Return by
            </label>
            <input
              type="date"
              min={filters.startDate ?? minDate}
              value={filters.endDate ?? ''}
              onChange={(e) =>
                onChange({ ...filters, endDate: e.target.value || null })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium hover:border-slate-300 focus:border-brand-500"
            />
          </div>

          {/* Search button */}
          <div className="md:col-span-2 flex items-end">
            <button
              type="button"
              onClick={onSearch}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-tr from-brand-600 to-brand-500 text-white font-semibold px-4 py-3 shadow-glow hover:from-brand-700 hover:to-brand-600 active:translate-y-px transition"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              Search
            </button>
          </div>
        </div>

        {/* Selected destination chips */}
        {filters.countries.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {filters.countries.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() =>
                  onChange({
                    ...filters,
                    countries: filters.countries.filter((x) => x !== c),
                  })
                }
                className="group inline-flex items-center gap-1 rounded-full bg-brand-50 text-brand-800 px-3 py-1 text-xs font-semibold border border-brand-100 hover:bg-brand-100"
              >
                {c}
                <span className="text-brand-500 group-hover:text-brand-700">×</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
