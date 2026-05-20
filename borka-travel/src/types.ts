export type Airport = {
  code: string;
  city: string;
  country: string;
  countryCode: string;
  emoji: string;
};

export type Airline = {
  code: string;
  name: string;
  color: string;
};

export type Flight = {
  id: string;
  airline: Airline;
  flightNumber: string;
  origin: Airport;
  destination: Airport;
  /** ISO datetime in local time (treated as naive local). */
  departure: string;
  /** ISO datetime in local time (treated as naive local). */
  arrival: string;
  /** Duration in minutes. */
  durationMinutes: number;
  stops: number;
  priceUSD: number;
  cabin: 'Economy' | 'Premium' | 'Business' | 'First';
  seatsLeft: number;
};

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type SortKey = 'best' | 'cheapest' | 'fastest' | 'earliest';

export type Filters = {
  origin: string | null;
  destinations: string[];
  countries: string[];
  startDate: string | null;
  endDate: string | null;
  timesOfDay: TimeOfDay[];
  maxStops: number | null;
  maxPrice: number | null;
  maxDurationMinutes: number | null;
  airlines: string[];
  cabins: Flight['cabin'][];
};
