/**
 * Approximate lat/lng coordinates for each airport in the dataset.
 * Used for the 3D globe view and (separately) for haversine duration
 * estimation when generating mock flights.
 */
export const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  JFK: { lat: 40.64, lng: -73.78 },
  LAX: { lat: 33.94, lng: -118.41 },
  ORD: { lat: 41.97, lng: -87.91 },
  MIA: { lat: 25.79, lng: -80.29 },
  SFO: { lat: 37.62, lng: -122.38 },
  YYZ: { lat: 43.68, lng: -79.63 },
  YVR: { lat: 49.19, lng: -123.18 },
  MEX: { lat: 19.44, lng: -99.07 },
  GRU: { lat: -23.43, lng: -46.48 },
  EZE: { lat: -34.82, lng: -58.54 },
  LHR: { lat: 51.47, lng: -0.45 },
  CDG: { lat: 49.01, lng: 2.55 },
  AMS: { lat: 52.31, lng: 4.76 },
  FRA: { lat: 50.04, lng: 8.56 },
  MUC: { lat: 48.35, lng: 11.79 },
  MAD: { lat: 40.49, lng: -3.57 },
  BCN: { lat: 41.30, lng: 2.08 },
  FCO: { lat: 41.80, lng: 12.25 },
  MXP: { lat: 45.63, lng: 8.72 },
  ZRH: { lat: 47.46, lng: 8.55 },
  VIE: { lat: 48.11, lng: 16.57 },
  CPH: { lat: 55.62, lng: 12.65 },
  ARN: { lat: 59.65, lng: 17.92 },
  OSL: { lat: 60.19, lng: 11.10 },
  HEL: { lat: 60.32, lng: 24.96 },
  DUB: { lat: 53.42, lng: -6.27 },
  LIS: { lat: 38.77, lng: -9.13 },
  ATH: { lat: 37.94, lng: 23.95 },
  IST: { lat: 41.26, lng: 28.74 },
  DXB: { lat: 25.25, lng: 55.36 },
  DOH: { lat: 25.27, lng: 51.61 },
  CAI: { lat: 30.11, lng: 31.40 },
  JNB: { lat: -26.13, lng: 28.24 },
  BOM: { lat: 19.09, lng: 72.87 },
  DEL: { lat: 28.56, lng: 77.10 },
  BKK: { lat: 13.69, lng: 100.75 },
  SIN: { lat: 1.36, lng: 103.99 },
  HKG: { lat: 22.31, lng: 113.91 },
  NRT: { lat: 35.77, lng: 140.39 },
  ICN: { lat: 37.46, lng: 126.44 },
  PEK: { lat: 40.07, lng: 116.59 },
  PVG: { lat: 31.14, lng: 121.80 },
  SYD: { lat: -33.94, lng: 151.18 },
  MEL: { lat: -37.67, lng: 144.84 },
  AKL: { lat: -37.01, lng: 174.79 },
};

export function coordsOf(code: string): { lat: number; lng: number } | undefined {
  return CITY_COORDS[code];
}
