import type { SortKey } from '../types';

export type ViewMode = 'list' | 'globe';

type Props = {
  count: number;
  sort: SortKey;
  onSortChange: (s: SortKey) => void;
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
};

const TABS: { key: SortKey; label: string; sub: string }[] = [
  { key: 'best', label: 'Best', sub: 'Price & speed' },
  { key: 'cheapest', label: 'Cheapest', sub: 'Lowest fares' },
  { key: 'fastest', label: 'Fastest', sub: 'Shortest flights' },
  { key: 'earliest', label: 'Earliest', sub: 'By depart time' },
];

export function ResultsHeader({ count, sort, onSortChange, view, onViewChange }: Props) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 pt-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {count.toLocaleString()} {count === 1 ? 'flight' : 'flights'} found
          </h2>
          <p className="text-xs text-slate-500">
            Prices shown per passenger, including taxes.
          </p>
        </div>

        <ViewToggle view={view} onChange={onViewChange} />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 mt-3 border-t border-slate-100">
        {TABS.map((t) => {
          const active = sort === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onSortChange(t.key)}
              className={`px-3 py-3 text-left border-r last:border-r-0 border-slate-100 transition ${
                active
                  ? 'bg-brand-50/60 text-brand-800'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="text-sm font-semibold">{t.label}</div>
              <div className="text-[11px] text-slate-500">{t.sub}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ViewToggle({ view, onChange }: { view: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Result view"
      className="inline-flex p-1 bg-slate-100 rounded-xl"
    >
      <ToggleButton
        active={view === 'list'}
        onClick={() => onChange('list')}
        label="List"
        icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
        }
      />
      <ToggleButton
        active={view === 'globe'}
        onClick={() => onChange('globe')}
        label="Globe"
        icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18" />
            <path d="M12 3a14 14 0 0 1 0 18" />
            <path d="M12 3a14 14 0 0 0 0 18" />
          </svg>
        }
      />
    </div>
  );
}

function ToggleButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
        active
          ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
          : 'text-slate-500 hover:text-slate-800'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
