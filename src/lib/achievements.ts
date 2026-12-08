import type { GeoData } from '../data/geo';
import type { Stats } from './stats';

export interface AchievementState {
  id: string;
  title: string;
  desc: string;
  done: boolean;
  progress: number; // 0..1
  label: string; // «3 de 10»
  hidden: boolean;
}

type Def = { id: string; title: string; desc: string; eval: (s: Stats, g: GeoData) => [number, number] };

const count = (n: number, goal: number): [number, number] => [Math.min(n, goal), goal];
const contFirst = (name: string, title: string): Def => ({
  id: 'cont-' + name,
  title,
  desc: 'Visita tu primer país de ' + name,
  eval: (s, g) => count([...s.visitedAll].filter((c) => g.byCode.get(c)?.cont === name).length, 1),
});

export const ACHIEVEMENTS: Def[] = [
  contFirst('Europa', 'Europeo'),
  contFirst('Asia', 'Rumbo a Oriente'),
  contFirst('África', 'Pisando África'),
  contFirst('América del Norte', 'Norteamérica'),
  contFirst('América del Sur', 'Sudamérica'),
  contFirst('Oceanía', 'Las antípodas'),
  contFirst('Antártida', 'Fin del mundo'),
  { id: 'p10', title: '10 países', desc: 'Visita 10 países', eval: (s) => count(s.countedVisited, 10) },
  { id: 'p25', title: '25 países', desc: 'Visita 25 países', eval: (s) => count(s.countedVisited, 25) },
  { id: 'p50', title: '50 países', desc: 'Visita 50 países', eval: (s) => count(s.countedVisited, 50) },
  { id: 'p100', title: '100 países', desc: 'Visita 100 países', eval: (s) => count(s.countedVisited, 100) },
  {
    id: 'vecinos', title: 'Buen vecino', desc: 'Visita todos los vecinos de España',
    eval: (s, g) => {
      const b = g.byCode.get('ESP')?.borders ?? [];
      return count(b.filter((c) => s.visitedAll.has(c)).length, b.length);
    },
  },
  {
    id: 'cinco', title: 'Los 5 continentes', desc: 'Europa, Asia, África, América y Oceanía',
    eval: (s, g) => {
      const set = new Set([...s.visitedAll].map((c) => g.byCode.get(c)?.cont.replace(/ del (Norte|Sur)/, '')).filter((c) => c && c !== 'Antártida'));
      return count(set.size, 5);
    },
  },
  { id: 'largo', title: 'Viaje largo', desc: 'Un viaje de más de 30 días', eval: (s) => count(s.maxTripDays > 30 ? 1 : 0, 1) },
  { id: 'tres', title: 'Tres en uno', desc: '3 países en un mismo viaje', eval: (s) => count(s.maxCountriesInTrip, 3) },
  { id: 'ecuador', title: 'Cruzar el ecuador', desc: 'Visita un sitio del hemisferio sur', eval: (s) => count(s.southern ? 1 : 0, 1) },
  { id: 'u1', title: 'Patrimonio', desc: 'Visita tu primer Patrimonio de la Humanidad', eval: (s) => count(s.unescoSeen, 1) },
  { id: 'u10', title: '10 Patrimonios', desc: 'Visita 10 Patrimonios de la Humanidad', eval: (s) => count(s.unescoSeen, 10) },
  { id: 'u50', title: '50 Patrimonios', desc: 'Visita 50 Patrimonios de la Humanidad', eval: (s) => count(s.unescoSeen, 50) },
  {
    id: 'uesp', title: 'Patrimonio en casa', desc: '10 Patrimonios de la Humanidad en España',
    eval: (s) => count(s.sightsSeen.filter((x) => x.unescoId?.startsWith('u') && x.code === 'ESP').length, 10),
  },
  { id: 'w7', title: 'Las 7 maravillas', desc: 'Visita las 7 maravillas del mundo moderno', eval: (s) => count(s.wondersSeen, 7) },
];

export function evaluateAchievements(s: Stats, g: GeoData, hidden: string[]): AchievementState[] {
  return ACHIEVEMENTS.map((a) => {
    const [n, goal] = a.eval(s, g);
    return {
      id: a.id, title: a.title, desc: a.desc,
      done: n >= goal, progress: goal ? n / goal : 0,
      label: goal > 1 ? `${n} de ${goal}` : n >= goal ? 'Conseguido' : 'Pendiente',
      hidden: hidden.includes(a.id),
    };
  });
}
