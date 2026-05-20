import type { Flight } from '../types';
import { formatDuration, formatHumanDate, formatTime, isoDate } from '../lib/search';

type Props = {
  flight: Flight;
};

export function FlightCard({ flight }: Props) {
  const stopsLabel =
    flight.stops === 0 ? 'Direct' : flight.stops === 1 ? '1 stop' : `${flight.stops} stops`;

  return (
    <article className="group rounded-2xl bg-white border border-slate-200/80 shadow-card hover:shadow-glow hover:-translate-y-0.5 transition-all p-4 sm:p-5 animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* Airline */}
        <div className="flex items-center gap-3 sm:w-44 shrink-0">
          <div
            className="h-10 w-10 rounded-xl grid place-items-center text-white font-bold text-xs shadow-sm"
            style={{ backgroundColor: flight.airline.color }}
            title={flight.airline.name}
          >
            {flight.airline.code}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 truncate">
              {flight.airline.name}
            </div>
            <div className="text-xs text-slate-500">{flight.flightNumber}</div>
          </div>
        </div>

        {/* Route */}
        <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div>
            <div className="text-xl font-bold tabular-nums text-slate-900">
              {formatTime(flight.departure)}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {flight.origin.emoji} {flight.origin.code} · {flight.origin.city}
            </div>
            <div className="text-[10px] text-slate-400">
              {formatHumanDate(isoDate(flight.departure))}
            </div>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
              {formatDuration(flight.durationMinutes)}
            </div>
            <div className="relative my-1 h-px w-28 sm:w-40 bg-gradient-to-r from-slate-200 via-brand-300 to-slate-200">
              <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 text-brand-500">
                ✈
              </span>
            </div>
            <div className="text-[10px] text-slate-500">
              {stopsLabel}
            </div>
          </div>

          <div className="text-right">
            <div className="text-xl font-bold tabular-nums text-slate-900">
              {formatTime(flight.arrival)}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {flight.destination.emoji} {flight.destination.code} · {flight.destination.city}
            </div>
            <div className="text-[10px] text-slate-400">
              {formatHumanDate(isoDate(flight.arrival))}
            </div>
          </div>
        </div>

        {/* Price + CTA */}
        <div className="sm:w-44 sm:text-right flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 sm:gap-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {flight.cabin}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            ${flight.priceUSD.toLocaleString()}
          </div>
          <button
            type="button"
            className="rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold px-3 py-2 shadow-sm"
          >
            Select
          </button>
        </div>
      </div>

      {/* Footer meta */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {flight.seatsLeft} seats left
        </span>
        <span>· Free cancellation within 24h</span>
        <span>· Carry-on included</span>
      </div>
    </article>
  );
}
