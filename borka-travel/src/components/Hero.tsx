export function Hero() {
  return (
    <header className="relative overflow-hidden bg-hero-gradient text-white">
      <div className="absolute inset-0 opacity-30 pointer-events-none [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.25)_1px,transparent_0)] [background-size:24px_24px]" />
      <div className="relative mx-auto max-w-6xl px-4 pt-10 pb-20 sm:pt-14 sm:pb-24">
        <div className="flex items-center gap-2 text-sm font-semibold text-white/80">
          <div className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
            <span className="text-lg">✈</span>
          </div>
          <span className="tracking-wide">BORKA TRAVEL</span>
        </div>
        <h1 className="mt-8 text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight max-w-3xl">
          Find the perfect flight.
          <span className="block bg-gradient-to-r from-brand-200 via-white to-purple-200 bg-clip-text text-transparent">
            Search the whole sky.
          </span>
        </h1>
        <p className="mt-4 max-w-xl text-base sm:text-lg text-white/70">
          Compare thousands of routes between cities and countries. Filter by date, time
          of day and how long you want to fly — all from one place.
        </p>
      </div>
    </header>
  );
}
