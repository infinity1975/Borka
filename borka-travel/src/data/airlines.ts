import type { Airline } from '../types';

export const AIRLINES: Airline[] = [
  { code: 'AA', name: 'American Airlines', color: '#0078D2' },
  { code: 'DL', name: 'Delta Air Lines', color: '#9B1B30' },
  { code: 'UA', name: 'United Airlines', color: '#005DAA' },
  { code: 'BA', name: 'British Airways', color: '#075AAA' },
  { code: 'AF', name: 'Air France', color: '#002157' },
  { code: 'KL', name: 'KLM', color: '#00A1DE' },
  { code: 'LH', name: 'Lufthansa', color: '#05164D' },
  { code: 'IB', name: 'Iberia', color: '#D7192D' },
  { code: 'AZ', name: 'ITA Airways', color: '#0D4E96' },
  { code: 'LX', name: 'SWISS', color: '#E30613' },
  { code: 'OS', name: 'Austrian', color: '#CC092F' },
  { code: 'SK', name: 'SAS', color: '#003D87' },
  { code: 'AY', name: 'Finnair', color: '#0B1F8F' },
  { code: 'EI', name: 'Aer Lingus', color: '#006272' },
  { code: 'TP', name: 'TAP Portugal', color: '#00A859' },
  { code: 'TK', name: 'Turkish Airlines', color: '#C70A0C' },
  { code: 'EK', name: 'Emirates', color: '#D71921' },
  { code: 'QR', name: 'Qatar Airways', color: '#5C0931' },
  { code: 'EY', name: 'Etihad', color: '#BC8B3F' },
  { code: 'SQ', name: 'Singapore Airlines', color: '#F99F1C' },
  { code: 'CX', name: 'Cathay Pacific', color: '#006564' },
  { code: 'JL', name: 'Japan Airlines', color: '#C8102E' },
  { code: 'NH', name: 'ANA', color: '#13294B' },
  { code: 'KE', name: 'Korean Air', color: '#00256C' },
  { code: 'QF', name: 'Qantas', color: '#E40000' },
  { code: 'NZ', name: 'Air New Zealand', color: '#00205B' },
  { code: 'AC', name: 'Air Canada', color: '#D32F2F' },
  { code: 'LA', name: 'LATAM', color: '#262261' },
];

export const airlineByCode = (code: string): Airline | undefined =>
  AIRLINES.find((a) => a.code === code);
