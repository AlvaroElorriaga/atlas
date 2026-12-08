import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, demoMode } from '../firebase';
import { firestoreBackend, localBackend, type Backend } from './backend';
import { loadGeo, type GeoData } from '../data/geo';
import { computeStats, type Stats } from '../lib/stats';
import { evaluateAchievements, type AchievementState } from '../lib/achievements';
import { shrink, type ReadPhoto } from '../lib/photos';
import {
  DEFAULT_SETTINGS, type Challenge, type CountryMark, type PhotoMeta, type Settings, type Sight, type Trip,
} from '../types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export interface Celebration {
  codes: string[];
  fromPct: number;
  toPct: number;
  fromCount: number;
  toCount: number;
  unlocked: string[];
}

interface StoreValue {
  ready: boolean;
  user: User | null;
  demo: boolean;
  geo: GeoData | null;
  trips: Trip[];
  sights: Sight[];
  marks: CountryMark[];
  challenges: Challenge[];
  settings: Settings;
  stats: Stats | null;
  achievements: AchievementState[];
  celebration: Celebration | null;
  error: string | null;
  closeCelebration(): void;
  /** Ejecuta un cambio y, si suma países nuevos, lanza la animación. */
  withCelebration(fn: () => Promise<void>): Promise<void>;
  saveTrip(t: Trip): Promise<void>;
  deleteTrip(id: string): Promise<void>;
  saveSight(s: Sight): Promise<void>;
  deleteSight(id: string): Promise<void>;
  setMark(code: string, status: CountryMark['status'] | null): Promise<void>;
  setMarks(codes: string[], status: CountryMark['status'] | null): Promise<void>;
  saveChallenge(c: Challenge): Promise<void>;
  deleteChallenge(id: string): Promise<void>;
  saveSettings(s: Partial<Settings>): Promise<void>;
  addPhoto(p: ReadPhoto | Blob): Promise<string>;
  getThumb(id: string): Promise<PhotoMeta | null>;
  getFull(id: string): Promise<string | null>;
  deletePhoto(id: string): Promise<void>;
  backend: Backend | null;
  logout(): Promise<void>;
}

const Ctx = createContext<StoreValue | null>(null);
export const useStore = () => useContext(Ctx)!;

const thumbCache = new Map<string, Promise<PhotoMeta | null>>();

/**
 * Al abrir la app, Firestore tarda unos segundos en conectar y la primera lectura
 * puede fallar («client is offline») o no encontrar aún la foto: reintentamos antes de rendirnos.
 */
async function retry<T>(fn: () => Promise<T | null>, waits = [800, 2000, 4000, 8000]): Promise<T | null> {
  for (let i = 0; ; i++) {
    try {
      const v = await fn();
      if (v || i >= waits.length) return v;
    } catch (e) {
      if (i >= waits.length) throw e;
    }
    await new Promise((r) => setTimeout(r, waits[i]));
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(demoMode);
  const [geo, setGeo] = useState<GeoData | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [sights, setSights] = useState<Sight[]>([]);
  const [marks, setMarksState] = useState<CountryMark[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [settingsDoc, setSettingsDoc] = useState<Partial<Settings>>({});
  const [loaded, setLoaded] = useState(0);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { loadGeo().then(setGeo, (e) => setError('No se pudieron cargar los mapas: ' + (e as Error).message)); }, []);
  useEffect(() => {
    if (demoMode || !auth) return;
    return onAuthStateChanged(auth, (u) => { setUser(u); setAuthReady(true); });
  }, []);

  const backend = useMemo<Backend | null>(() => {
    if (demoMode) return localBackend();
    return user ? firestoreBackend(user.uid) : null;
  }, [user]);

  useEffect(() => {
    if (!backend) return;
    setLoaded(0);
    const done = () => setLoaded((n) => n + 1);
    let errored = false;
    const fail = (e: Error) => {
      const code = (e as Error & { code?: string }).code ?? e.message;
      setError(code === 'permission-denied'
        ? 'Firebase no deja leer tus datos (permission-denied). Revisa que las reglas de Firestore estén publicadas.'
        : 'No se pudieron cargar tus datos: ' + code);
      if (!errored) { errored = true; setLoaded(5); }
    };
    const once = <T,>(set: (v: T) => void) => {
      let first = true;
      return (v: T) => { set(v); setError(null); if (first) { first = false; done(); } };
    };
    // sin conexión o con Firestore lento, no nos quedamos en la pantalla de carga
    const timer = setTimeout(() => setLoaded((n) => Math.max(n, 5)), 8000);
    const u = [
      backend.subscribe('trips', once((d) => setTrips(d as unknown as Trip[])), fail),
      backend.subscribe('sights', once((d) => setSights(d as unknown as Sight[])), fail),
      backend.subscribe('marks', once((d) => setMarksState(d as unknown as CountryMark[])), fail),
      backend.subscribe('challenges', once((d) => setChallenges(d as unknown as Challenge[])), fail),
      backend.subscribe('settings', once((d) => setSettingsDoc((d.find((x) => x.id === 'main') as Partial<Settings>) ?? {})), fail),
    ];
    return () => { clearTimeout(timer); u.forEach((f) => f()); };
  }, [backend]);

  const settings: Settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...settingsDoc }), [settingsDoc]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.theme === 'dark' ? '#0E1522' : '#FFFFFF');
  }, [settings.theme]);

  const stats = useMemo(
    () => (geo ? computeStats(geo, trips, sights, marks, settings) : null),
    [geo, trips, sights, marks, settings],
  );
  const achievements = useMemo(
    () => (stats && geo ? evaluateAchievements(stats, geo, settings.hiddenAchievements) : []),
    [stats, geo, settings.hiddenAchievements],
  );

  // Para la animación: comparamos antes y después de un cambio.
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const achRef = useRef(achievements);
  achRef.current = achievements;
  const pending = useRef<{ visited: Set<string>; pct: number; count: number; done: Set<string>; armed: boolean } | null>(null);
  const [tick, setTick] = useState(0);

  const withCelebration = useCallback(async (fn: () => Promise<void>) => {
    const s = statsRef.current;
    if (s) pending.current = {
      visited: new Set(s.visitedAll), pct: s.pct, count: s.countedVisited,
      done: new Set(achRef.current.filter((a) => a.done).map((a) => a.id)), armed: false,
    };
    await fn();
    if (pending.current) pending.current.armed = true;
    setTimeout(() => setTick((n) => n + 1), 50);
    setTimeout(() => { pending.current = null; }, 6000);
  }, []);

  useEffect(() => {
    const p = pending.current;
    if (!p || !p.armed || !stats) return;
    const added = [...stats.visitedAll].filter((c) => !p.visited.has(c));
    const unlocked = achievements.filter((a) => a.done && !a.hidden && !p.done.has(a.id)).map((a) => a.title);
    if (added.length || unlocked.length) {
      pending.current = null;
      setCelebration({ codes: added, fromPct: p.pct, toPct: stats.pct, fromCount: p.count, toCount: stats.countedVisited, unlocked });
    }
  }, [stats, achievements, tick]);

  const b = backend;
  const value: StoreValue = {
    ready: authReady && !!geo && (!b || loaded >= 5),
    user,
    demo: demoMode,
    geo,
    trips, sights, marks, challenges, settings, stats, achievements,
    celebration,
    error,
    closeCelebration: () => setCelebration(null),
    withCelebration,
    saveTrip: (t) => b!.put('trips', t as never),
    deleteTrip: (id) => b!.remove('trips', id),
    saveSight: (s) => b!.put('sights', s as never),
    deleteSight: (id) => b!.remove('sights', id),
    setMark: async (code, status) => {
      if (!status) return b!.remove('marks', code);
      const prev = marks.find((m) => m.id === code);
      await b!.put('marks', { ...prev, id: code, status, date: prev?.date ?? new Date().toISOString().slice(0, 10) } as never);
    },
    setMarks: async (codes, status) => {
      await Promise.all(codes.map((code) => (status ? b!.put('marks', { id: code, status, date: new Date().toISOString().slice(0, 10) } as never) : b!.remove('marks', code))));
    },
    saveChallenge: (c) => b!.put('challenges', c as never),
    deleteChallenge: (id) => b!.remove('challenges', id),
    saveSettings: (s) => b!.put('settings', { ...settingsDoc, ...s, id: 'main' } as never),
    addPhoto: async (p) => {
      const file = p instanceof Blob ? p : p.file;
      const meta: Partial<ReadPhoto> = p instanceof Blob ? {} : p;
      const { full, thumb, w, h } = await shrink(file);
      const id = uid();
      const m: PhotoMeta = { id, thumb, w, h, takenAt: meta.takenAt, lat: meta.lat, lon: meta.lon };
      await Promise.all([b!.put('photos', m as never), b!.put('photosFull', { id, data: full })]);
      thumbCache.set(id, Promise.resolve(m));
      return id;
    },
    getThumb: (id) => {
      if (!thumbCache.has(id)) {
        const p = retry(() => b!.get('photos', id)) as Promise<PhotoMeta | null>;
        thumbCache.set(id, p);
        p.then((m) => { if (!m) thumbCache.delete(id); }, () => thumbCache.delete(id)); // los fallos no se quedan guardados
      }
      return thumbCache.get(id)!;
    },
    getFull: async (id) => ((await retry(() => b!.get('photosFull', id)))?.data as string) ?? null,
    deletePhoto: async (id) => {
      thumbCache.delete(id);
      await Promise.all([b!.remove('photos', id), b!.remove('photosFull', id)]);
    },
    backend: b,
    logout: async () => { if (auth) await signOut(auth); },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
