import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store/Store';
import { WorldMap, type MapHandle, type Pin, type Status } from '../components/WorldMap';
import { Icon } from '../components/Icon';
import { Bars, Thumb } from '../components/ui';
import { fmtNum, fmtPct, monthYear } from '../lib/stats';
import { makeShareImage, shareOrDownload } from '../lib/share';

export function useMapData() {
  const { stats, trips, sights, settings } = useStore();
  const status = useMemo(() => {
    const m = new Map<string, Status>();
    stats?.wish.forEach((c) => m.set(c, 'wish'));
    stats?.layover.forEach((c) => m.set(c, 'layover'));
    stats?.visitedAll.forEach((c) => m.set(c, 'visited'));
    return (code: string) => m.get(code) ?? null;
  }, [stats]);
  const pins = useMemo<Pin[]>(() => [
    ...trips.flatMap((t) => t.stops.map((s) => ({ id: 't:' + t.id + ':' + s.id, lat: s.lat, lon: s.lon, kind: 'city' as const, label: s.name }))),
    ...sights.map((s) => ({ id: 's:' + s.id, lat: s.lat, lon: s.lon, kind: s.status === 'seen' ? ('sight' as const) : ('sightWish' as const), label: s.name })),
    ...[settings.home, ...(settings.otherHomes ?? [])].map((h, i) => ({ id: 'h:' + i, lat: h.lat, lon: h.lon, kind: 'home' as const, label: h.name })),
  ], [trips, sights, settings.home, settings.otherHomes]);
  return { status, pins };
}

export function Home() {
  const { geo, stats, trips, settings } = useStore();
  const nav = useNavigate();
  const map = useRef<MapHandle>(null);
  const { status, pins } = useMapData();
  const [sel, setSel] = useState<{ code: string; x: number; y: number } | null>(null);
  const [sharing, setSharing] = useState(false);
  if (!geo || !stats) return null;

  const empty = stats.visitedAll.size === 0 && trips.length === 0;
  const today = new Date();
  const memory = trips.find((t) => {
    if (!t.start || !t.end) return false;
    const s = new Date(t.start), e = new Date(t.end);
    const yrs = today.getFullYear() - s.getFullYear();
    if (yrs < 1) return false;
    const shift = (d: Date) => new Date(d.getFullYear() + yrs, d.getMonth(), d.getDate());
    return today >= shift(s) && today <= new Date(+shift(e) + 86400000);
  });
  const memYears = memory ? today.getFullYear() - new Date(memory.start).getFullYear() : 0;
  const memPhoto = memory?.stops.flatMap((s) => s.photoIds ?? [])[0];

  const share = async () => {
    setSharing(true);
    try { await shareOrDownload(await makeShareImage(geo, stats, settings.theme), 'atlas-mi-mundo.png'); }
    finally { setSharing(false); }
  };
  const selInfo = sel && geo.byCode.get(sel.code);
  const selStats = sel && stats.byCountry.get(sel.code);
  const selStatus = sel && status(sel.code);

  return (
    <div className="page wide">
      <div className="between" style={{ alignItems: 'flex-start' }}>
        <div className="stack" style={{ gap: 6 }}>
          <h1 style={{ fontSize: 34 }}>Has visto el <span className="accent">{fmtPct(stats.pct)}</span> del mundo</h1>
          <span className="muted">{stats.countedVisited} de {stats.total} países{stats.territories.length ? ` · ${stats.territories.length} territorios` : ''}</span>
        </div>
        <button className="iconbtn" aria-label="Compartir mi mapa" onClick={share} disabled={sharing}><Icon name="share" size={20} /></button>
      </div>
      <div className="bar" style={{ height: 6, marginTop: -6 }}><div style={{ width: `${stats.pct * 100}%` }} /></div>

      <div style={{ position: 'relative', margin: '0 -16px' }}>
        <WorldMap ref={map} geo={geo} status={status} pins={pins} selected={sel?.code} height="clamp(260px, 44vh, 620px)" center={settings.home}
          onCountry={(code, at) => setSel(code ? { code, ...at } : null)}
          onPin={(p) => {
            const [kind, id] = p.id.split(':');
            nav(kind === 't' ? '/viaje/' + id : '/imprescindible/' + id);
          }} />
        {sel && selInfo && (
          <div className="pop" style={{ left: Math.min(Math.max(12, sel.x - 120), window.innerWidth - 270), top: Math.max(12, sel.y - 150) }}>
            <div className="between"><b style={{ fontSize: 17 }}>{selInfo.name}</b>
              <button className="iconbtn" style={{ width: 32, height: 32 }} aria-label="Cerrar" onClick={() => setSel(null)}><Icon name="x" size={14} /></button></div>
            <span className="small muted">
              {selStatus === 'visited' ? `Visitado${selStats?.firstDate ? ' · ' + monthYear(selStats.firstDate) : ''}` : selStatus === 'wish' ? 'En tu lista de deseos' : selStatus === 'layover' ? 'Solo escala' : 'Aún sin visitar'}
              {!selInfo.counted && ' · territorio'}
            </span>
            {selStats && selStats.photoIds.length > 0 && (
              <div className="photos">{selStats.photoIds.slice(0, 3).map((id) => <div className="photo" key={id}><Thumb id={id} /></div>)}</div>
            )}
            {selStats && selStats.cities.length > 0 && <span className="small muted">{[...new Set(selStats.cities.map((c) => c.name))].join(', ')}</span>}
            <Link to={'/pais/' + sel.code} style={{ fontWeight: 700 }}>Abrir {selInfo.name}</Link>
          </div>
        )}
      </div>
      <span className="small muted" style={{ marginTop: -10 }}>Pellizca para acercarte: las ciudades y los imprescindibles aparecen al hacer zoom.</span>

      {empty && (
        <div className="card stack">
          <h2>Empieza tu mapa</h2>
          <span className="muted">Marca con unos toques los países donde has estado. Luego, cuando quieras, añade fechas y fotos.</span>
          <Link to="/marcar" className="btn primary">Marcar países</Link>
          <Link to="/desde-fotos" className="btn ghost">Crear viajes desde mis fotos</Link>
        </div>
      )}

      {memory && (
        <Link to={'/viaje/' + memory.id} className="card row" style={{ color: 'var(--text)', gap: 14 }}>
          {memPhoto && <div className="photo" style={{ width: 72, flex: 'none' }}><Thumb id={memPhoto} /></div>}
          <div className="stack" style={{ gap: 2 }}>
            <span className="small muted" style={{ fontWeight: 700 }}>RECUERDO</span>
            <b>Hace {memYears} {memYears === 1 ? 'año' : 'años'} estabas en {memory.stops[0]?.name ?? memory.name}</b>
            <span className="small muted">{memory.name}</span>
          </div>
        </Link>
      )}

      <div className="grid3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))' }}>
        <div className="stat"><b>{stats.countedVisited}</b><span>países</span></div>
        <div className="stat"><b>{stats.cityCount}</b><span>ciudades</span></div>
        <div className="stat"><b>{stats.continentsVisited}/7</b><span>continentes</span></div>
        <div className="stat"><b>{stats.unescoSeen}</b><span>Patrimonios</span></div>
        {stats.kmTotal > 0 && <div className="stat"><b>{fmtNum(stats.kmTotal / 1000)}k</b><span>km aprox.</span></div>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
        <section className="stack">
          <h2>Por continente</h2>
          <Bars rows={stats.continents.map((c) => ({ label: c.name, value: c.visited, total: c.total }))} />
        </section>
        <section className="stack">
          <div className="between"><h2>Tu línea de tiempo</h2><Link to="/viajes" className="small" style={{ fontWeight: 700 }}>Ver todos</Link></div>
          {stats.tripsSorted.length === 0 && <span className="muted small">Aún no hay viajes con fechas.</span>}
          {stats.tripsSorted.slice(0, 5).map((t) => {
            const ph = t.stops.flatMap((s) => s.photoIds ?? [])[0];
            return (
              <Link key={t.id} to={'/viaje/' + t.id} className="list-item">
                <span className="badge">{ph ? <Thumb id={ph} /> : <Icon name="plane" size={18} />}</span>
                <span className="stack" style={{ gap: 2, flex: 1, minWidth: 0 }}>
                  <b>{t.name}</b>
                  <span className="small muted">{monthYear(t.start)} · {t.stops.length} {t.stops.length === 1 ? 'parada' : 'paradas'}</span>
                </span>
                <Icon name="chev" size={18} />
              </Link>
            );
          })}
        </section>
      </div>
    </div>
  );
}
