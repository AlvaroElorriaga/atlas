import { km, type GeoData } from '../data/geo';
import { EXPENSE_KEYS, type CountryMark, type ExpenseKey, type Settings, type Sight, type Trip } from '../types';

export const CONTINENTS = ['Europa', 'Asia', 'África', 'América del Norte', 'América del Sur', 'Oceanía', 'Antártida'] as const;

export interface CountryInfo {
  code: string;
  firstDate?: string;
  cities: { name: string; lat: number; lon: number; tripId: string; stopId: string; photoIds: string[]; rating?: number }[];
  tripIds: string[];
  photoIds: string[];
}

export interface Stats {
  visitedAll: Set<string>; // países y territorios visitados
  visitedCounted: string[];
  territories: string[];
  layover: string[];
  wish: string[];
  countedVisited: number;
  total: number;
  pct: number;
  continents: { name: string; visited: number; total: number }[];
  continentsVisited: number;
  cityCount: number;
  byCountry: Map<string, CountryInfo>;
  tripsSorted: Trip[];
  daysAway: number;
  kmTotal: number;
  farthest?: { name: string; km: number };
  longestTrip?: { name: string; days: number };
  topMonth?: { month: string; count: number };
  topCompanion?: { name: string; count: number };
  expenses: { total: number; byKey: Record<ExpenseKey, number>; perDay?: number; byTrip: { id: string; name: string; total: number }[] };
  sightsSeen: Sight[];
  sightsWish: Sight[];
  unescoSeen: number;
  unescoTotal: number;
  wondersSeen: number;
  photoCount: number;
  maxCountriesInTrip: number;
  maxTripDays: number;
  southern: boolean;
}

export const days = (a: string, b: string) => Math.max(1, Math.round((+new Date(b) - +new Date(a)) / 86400000) + 1);
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const monthYear = (d?: string) => {
  if (!d) return '';
  const x = new Date(d);
  const m = MONTHS[x.getMonth()];
  return m[0].toUpperCase() + m.slice(1) + ' ' + x.getFullYear();
};
export const shortDate = (d?: string) => (d ? new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const fmtPct = (p: number) => (p * 100).toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: p > 0 && p < 0.1 ? 1 : 0 }) + ' %';
export const fmtNum = (n: number) => Math.round(n).toLocaleString('es-ES');
export const fmtEur = (n: number) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export function computeStats(g: GeoData, trips: Trip[], sights: Sight[], marks: CountryMark[], settings: Settings): Stats {
  const byCountry = new Map<string, CountryInfo>();
  const info = (code: string) => {
    if (!byCountry.has(code)) byCountry.set(code, { code, cities: [], tripIds: [], photoIds: [] });
    return byCountry.get(code)!;
  };
  const tripsSorted = [...trips].sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  let kmTotal = 0, daysAway = 0, maxCountriesInTrip = 0, maxTripDays = 0, southern = false;
  let farthest: Stats['farthest'];
  let longestTrip: Stats['longestTrip'];
  const monthCount = new Map<number, number>();
  const companions = new Map<string, number>();
  const exp = Object.fromEntries(EXPENSE_KEYS.map((k) => [k, 0])) as Record<ExpenseKey, number>;
  let expDays = 0;
  const byTrip: Stats['expenses']['byTrip'] = [];
  let photoCount = 0;
  const home = settings.home;

  for (const t of tripsSorted) {
    const d = t.start && t.end ? days(t.start, t.end) : 0;
    daysAway += d;
    if (d > maxTripDays) maxTripDays = d;
    if (!longestTrip || d > longestTrip.days) longestTrip = { name: t.name, days: d };
    if (t.start) monthCount.set(new Date(t.start).getMonth(), (monthCount.get(new Date(t.start).getMonth()) ?? 0) + 1);
    const codes = new Set<string>();
    let prev = { lat: home.lat, lon: home.lon };
    for (const s of t.stops) {
      codes.add(s.code);
      const i = info(s.code);
      if (!i.tripIds.includes(t.id)) i.tripIds.push(t.id);
      if (t.start && (!i.firstDate || t.start < i.firstDate)) i.firstDate = t.start;
      i.cities.push({ name: s.name, lat: s.lat, lon: s.lon, tripId: t.id, stopId: s.id, photoIds: s.photoIds ?? [], rating: s.rating });
      i.photoIds.push(...(s.photoIds ?? []));
      photoCount += s.photoIds?.length ?? 0;
      kmTotal += km(prev.lat, prev.lon, s.lat, s.lon);
      prev = s;
      const fromHome = km(home.lat, home.lon, s.lat, s.lon);
      if (!farthest || fromHome > farthest.km) farthest = { name: s.name, km: fromHome };
      if (s.lat < 0) southern = true;
      for (const c of s.companions ?? []) companions.set(c, (companions.get(c) ?? 0) + 1);
    }
    if (t.stops.length) kmTotal += km(prev.lat, prev.lon, home.lat, home.lon);
    maxCountriesInTrip = Math.max(maxCountriesInTrip, codes.size);
    const tt = EXPENSE_KEYS.reduce((sum, k) => sum + (t.expenses?.[k] ?? 0), 0);
    if (tt > 0) {
      EXPENSE_KEYS.forEach((k) => (exp[k] += t.expenses?.[k] ?? 0));
      expDays += d;
      byTrip.push({ id: t.id, name: t.name, total: tt });
    }
  }

  const sightsSeen = sights.filter((s) => s.status === 'seen');
  for (const s of sightsSeen) {
    const i = info(s.code);
    if (s.date && (!i.firstDate || s.date < i.firstDate)) i.firstDate = s.date;
    photoCount += s.photoIds?.length ?? 0;
    if (s.lat < 0) southern = true;
  }

  const visitedAll = new Set<string>([...byCountry.keys()]);
  const layover: string[] = [], wish: string[] = [];
  for (const m of marks) {
    if (m.status === 'visited') {
      visitedAll.add(m.id);
      const i = info(m.id);
      if (m.date && !i.firstDate) i.firstDate = m.date;
    } else if (m.status === 'layover' && !visitedAll.has(m.id)) layover.push(m.id);
    else if (m.status === 'wish') wish.push(m.id);
  }
  // un país visitado deja de ser deseo o escala
  const wishF = wish.filter((c) => !visitedAll.has(c));
  const layF = layover.filter((c) => !visitedAll.has(c));
  for (const c of visitedAll) {
    const co = g.byCode.get(c);
    if (co && co.lat < 0) southern = true;
  }

  const visitedCounted = [...visitedAll].filter((c) => g.byCode.get(c)?.counted);
  const territories = [...visitedAll].filter((c) => g.byCode.has(c) && !g.byCode.get(c)!.counted);
  const total = g.countries.filter((c) => c.counted).length;
  const continents = CONTINENTS.filter((n) => n !== 'Antártida').map((name) => ({
    name,
    total: g.countries.filter((c) => c.counted && c.cont === name).length,
    visited: visitedCounted.filter((c) => g.byCode.get(c)!.cont === name).length,
  }));
  const contSet = new Set([...visitedAll].map((c) => g.byCode.get(c)?.cont).filter(Boolean));
  const unescoIds = new Set(sightsSeen.map((s) => s.unescoId).filter(Boolean));
  const topM = [...monthCount.entries()].sort((a, b) => b[1] - a[1])[0];
  const topC = [...companions.entries()].sort((a, b) => b[1] - a[1])[0];
  const expTotal = EXPENSE_KEYS.reduce((s, k) => s + exp[k], 0);

  return {
    visitedAll, visitedCounted, territories, layover: layF, wish: wishF,
    countedVisited: visitedCounted.length, total, pct: visitedCounted.length / total,
    continents, continentsVisited: contSet.size,
    cityCount: new Set(trips.flatMap((t) => t.stops.map((s) => s.name + '|' + s.code))).size,
    byCountry, tripsSorted, daysAway, kmTotal, farthest, longestTrip,
    topMonth: topM ? { month: MONTHS[topM[0]], count: topM[1] } : undefined,
    topCompanion: topC ? { name: topC[0], count: topC[1] } : undefined,
    expenses: { total: expTotal, byKey: exp, perDay: expDays ? expTotal / expDays : undefined, byTrip: byTrip.sort((a, b) => b.total - a.total) },
    sightsSeen, sightsWish: sights.filter((s) => s.status === 'wish'),
    unescoSeen: [...unescoIds].filter((id) => id!.startsWith('u')).length,
    unescoTotal: g.sites.filter((s) => s.id.startsWith('u')).length,
    wondersSeen: [...unescoIds].filter((id) => id!.startsWith('w')).length,
    photoCount, maxCountriesInTrip, maxTripDays, southern,
  };
}
