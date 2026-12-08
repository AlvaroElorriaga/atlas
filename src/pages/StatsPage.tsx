import { useStore } from '../store/Store';
import { Bars } from '../components/ui';
import { fmtEur, fmtNum } from '../lib/stats';
import { EXPENSE_KEYS, EXPENSE_LABEL } from '../types';

export function StatsPage() {
  const { stats, settings } = useStore();
  if (!stats) return null;
  const e = stats.expenses;
  const tiles: [string, string][] = [
    [fmtNum(stats.daysAway), 'días fuera de casa'],
    ['≈ ' + fmtNum(stats.kmTotal), 'km recorridos'],
    [String(stats.tripsSorted.length), 'viajes'],
    [String(stats.cityCount), 'ciudades'],
    [String(stats.photoCount), 'fotos guardadas'],
    [String(stats.sightsSeen.length), 'imprescindibles'],
  ];
  return (
    <div className="page">
      <h1>Estadísticas</h1>
      <div className="grid3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        {tiles.map(([n, l]) => <div key={l} className="stat"><b>{n}</b><span>{l}</span></div>)}
      </div>
      <section className="card stack">
        <h2>Récords</h2>
        <Row l={`Lo más lejos de ${settings.home.name}`} r={stats.farthest ? `${stats.farthest.name} · ${fmtNum(stats.farthest.km)} km` : '—'} />
        <Row l="El viaje más largo" r={stats.longestTrip ? `${stats.longestTrip.name} · ${stats.longestTrip.days} días` : '—'} />
        <Row l="El mes en que más viajas" r={stats.topMonth ? `${stats.topMonth.month} (${stats.topMonth.count})` : '—'} />
        <Row l="Compañía más habitual" r={stats.topCompanion ? `${stats.topCompanion.name} (${stats.topCompanion.count})` : '—'} />
        <Row l="Más países en un viaje" r={String(stats.maxCountriesInTrip || '—')} />
      </section>
      <section className="stack">
        <h2>Por continente</h2>
        <Bars rows={stats.continents.map((c) => ({ label: c.name, value: c.visited, total: c.total }))} />
      </section>
      <section className="card stack">
        <div className="between"><h2>Gastos</h2><b>{e.total ? fmtEur(e.total) : '—'}</b></div>
        {e.total === 0 && <span className="small muted">Añade gastos a tus viajes (vuelos, comida…) para verlos aquí.</span>}
        {e.total > 0 && (
          <>
            <Bars rows={EXPENSE_KEYS.filter((k) => e.byKey[k]).map((k) => ({ label: EXPENSE_LABEL[k], value: e.byKey[k], total: e.total, right: fmtEur(e.byKey[k]) }))} />
            {e.perDay && <Row l="Coste medio por día" r={fmtEur(e.perDay)} />}
            <h3 style={{ marginTop: 6 }}>Por viaje</h3>
            {e.byTrip.map((t) => <Row key={t.id} l={t.name} r={fmtEur(t.total)} />)}
          </>
        )}
      </section>
      <span className="small muted">Los km son aproximados: línea recta desde {settings.home.name} a cada parada y vuelta.</span>
    </div>
  );
}

function Row({ l, r }: { l: string; r: string }) {
  return <div className="between"><span className="muted">{l}</span><b style={{ textAlign: 'right' }}>{r}</b></div>;
}
