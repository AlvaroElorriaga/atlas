import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { computeStats } from '../stats';
import { evaluateAchievements } from '../achievements';
import { countryAt, nearestCity, searchPlaces, type GeoData } from '../../data/geo';
import { WONDERS } from '../../data/wonders';
import { DEFAULT_SETTINGS, type Trip } from '../../types';

const read = (n: string) => JSON.parse(readFileSync(new URL('../../../public/data/' + n, import.meta.url), 'utf8'));
const countries = read('countries.json');
const shapes = read('shapes.json');
const bbox = new Map(Object.entries(shapes as Record<string, number[][][]>).map(([k, rs]) => [k, rs.map((r) => {
  const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] as [number, number, number, number];
})]));
const g: GeoData = { countries, byCode: new Map(countries.map((c: { code: string }) => [c.code, c])), shapes, bbox, dots: read('dots.json'), cities: read('cities.json'), sites: [...WONDERS, ...read('unesco.json')] };

const trip = (id: string, start: string, end: string, stops: [string, string, number, number][]): Trip => ({
  id, name: id, start, end, createdAt: 0, stops: stops.map(([name, code, lat, lon], i) => ({ id: id + i, name, code, lat, lon })),
});

describe('datos', () => {
  it('cuenta 195 países', () => expect(countries.filter((c: { counted: boolean }) => c.counted)).toHaveLength(195));
  it('sitúa puntos en su país', () => {
    expect(countryAt(g, -2.93, 43.26)).toBe('ESP');
    expect(countryAt(g, 139.7, 35.7)).toBe('JPN');
    expect(countryAt(g, -42, 72)).toBe('GRL');
  });
  it('encuentra ciudades en español', () => {
    expect(searchPlaces(g, 'londres')[0]?.name).toBe('Londres');
    expect(searchPlaces(g, 'bilb')[0]?.name).toBe('Bilbao');
    expect(searchPlaces(g, 'menorca').find((h) => h.kind === 'region')).toMatchObject({ name: 'Menorca', code: 'ESP' });
    expect(countryAt(g, -53.3, 4)).toBe('GUF');
    expect(nearestCity(g, 39.95, 4.08)?.row[0]).not.toBe('Menorca');
    expect(nearestCity(g, 35.68, 139.76)?.row[0]).toBe('Tokio');
  });
});

describe('estadísticas', () => {
  const trips = [
    trip('jp', '2025-04-01', '2025-04-10', [['Tokio', 'JPN', 35.7, 139.7], ['Kioto', 'JPN', 35, 135.8]]),
    trip('eu', '2024-06-01', '2024-07-10', [['París', 'FRA', 48.9, 2.35], ['Roma', 'ITA', 41.9, 12.5], ['Atenas', 'GRC', 38, 23.7]]),
  ];
  const s = computeStats(g, trips, [], [{ id: 'GRL', status: 'visited' }, { id: 'PER', status: 'wish' }, { id: 'FRA', status: 'layover' }], DEFAULT_SETTINGS);
  it('calcula el % sobre 195 sin territorios', () => {
    expect(s.countedVisited).toBe(4);
    expect(s.territories).toEqual(['GRL']);
    expect(s.pct).toBeCloseTo(4 / 195);
  });
  it('un país con viaje no queda como escala', () => expect(s.layover).toEqual([]));
  it('días, km y récords', () => {
    expect(s.daysAway).toBe(10 + 40);
    expect(s.kmTotal).toBeGreaterThan(20000);
    expect(s.farthest?.name).toBe('Tokio');
    expect(s.maxCountriesInTrip).toBe(3);
  });
  it('logros', () => {
    const a = evaluateAchievements(s, g, ['p100']);
    expect(a.find((x) => x.id === 'tres')?.done).toBe(true);
    expect(a.find((x) => x.id === 'largo')?.done).toBe(true);
    expect(a.find((x) => x.id === 'p10')?.label).toBe('4 de 10');
    expect(a.find((x) => x.id === 'p100')?.hidden).toBe(true);
  });
});
