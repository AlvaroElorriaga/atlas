import { useRef, useState } from 'react';
import { useStore } from '../store/Store';
import { Icon } from '../components/Icon';
import { PlaceSearch } from '../components/ui';
import type { Coll } from '../store/backend';

const COLLS: Coll[] = ['trips', 'sights', 'marks', 'challenges', 'settings'];

export function SettingsPage() {
  const { settings, saveSettings, user, demo, logout, backend, trips, sights, marks, challenges, geo } = useStore();
  const [addingHome, setAddingHome] = useState(false);
  const [msg, setMsg] = useState('');
  const [changingHome, setChangingHome] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const exportAll = async () => {
    if (!backend) return;
    setMsg('Preparando la copia…');
    const ids = [...trips.flatMap((t) => t.stops.flatMap((s) => s.photoIds ?? [])), ...sights.flatMap((s) => s.photoIds ?? [])];
    const photos = [];
    for (const [i, id] of ids.entries()) {
      setMsg(`Copiando fotos ${i + 1} de ${ids.length}…`);
      const [m, f] = await Promise.all([backend.get('photos', id), backend.get('photosFull', id)]);
      if (m) photos.push({ ...m, data: f?.data });
    }
    const data = { app: 'atlas', version: 1, exportedAt: new Date().toISOString(), trips, sights, marks, challenges, settings: { ...settings, id: 'main' }, photos };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `atlas-copia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setMsg(`Copia descargada: ${trips.length} viajes y ${photos.length} fotos.`);
  };

  const importAll = async (f: File | undefined) => {
    if (!f || !backend) return;
    if (!confirm('Se añadirán los datos de la copia a los que ya tienes. ¿Seguir?')) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.app !== 'atlas') throw new Error('No es una copia de Atlas');
      for (const c of COLLS) {
        const list = c === 'settings' ? [d.settings] : d[c] ?? [];
        for (const x of list) await backend.put(c, x);
      }
      for (const [i, p] of (d.photos ?? []).entries()) {
        setMsg(`Restaurando fotos ${i + 1} de ${d.photos.length}…`);
        const { data, ...meta } = p;
        await backend.put('photos', meta);
        if (data) await backend.put('photosFull', { id: p.id, data });
      }
      setMsg('Copia restaurada.');
    } catch (e) {
      setMsg('No se pudo leer la copia: ' + (e as Error).message);
    }
  };

  return (
    <div className="page">
      <h1>Ajustes</h1>
      {demo && (
        <div className="card small" style={{ background: 'var(--surface2)' }}>
          <b>Modo prueba.</b> Los datos se guardan solo en este dispositivo. Cuando conectes Firebase se sincronizarán entre iPhone e iPad.
        </div>
      )}
      <section className="card stack">
        <h2>Tu casa</h2>
        <span className="muted small">Desde aquí se calculan los km y lo más lejos que has llegado.</span>
        <div className="between"><b>{settings.home.name}</b><button className="btn ghost small" onClick={() => setChangingHome(!changingHome)}>Cambiar</button></div>
        {changingHome && <PlaceSearch countries={false} placeholder="Busca tu ciudad" autoFocus onPick={(p) => { saveSettings({ home: { name: p.name, lat: p.lat, lon: p.lon, code: p.code } }); setChangingHome(false); }} />}
      </section>
      <section className="card stack">
        <h2>Otras casas</h2>
        <span className="muted small">Casa de veraneo, del pueblo… Salen en el mapa con una casita y, al crear viajes desde fotos, las que hagas allí no cuentan como viaje.</span>
        {(settings.otherHomes ?? []).map((h, i) => (
          <div key={i} className="between">
            <span><b>{h.name}</b> <span className="muted small">· {geo?.byCode.get(h.code)?.name ?? h.code}</span></span>
            <button className="btn ghost small" onClick={() => saveSettings({ otherHomes: (settings.otherHomes ?? []).filter((_, j) => j !== i) })}>Quitar</button>
          </div>
        ))}
        {addingHome
          ? <PlaceSearch countries={false} placeholder="Busca el pueblo o la ciudad" autoFocus onPick={(p) => { saveSettings({ otherHomes: [...(settings.otherHomes ?? []), { name: p.name, lat: p.lat, lon: p.lon, code: p.code }] }); setAddingHome(false); }} />
          : <button className="btn ghost small" onClick={() => setAddingHome(true)}><Icon name="plus" size={18} /> Añadir casa</button>}
      </section>
      <section className="card stack">
        <h2>Aspecto</h2>
        <div className="seg">
          <button className={settings.theme === 'dark' ? 'on' : ''} onClick={() => saveSettings({ theme: 'dark' })}>Oscuro</button>
          <button className={settings.theme === 'light' ? 'on' : ''} onClick={() => saveSettings({ theme: 'light' })}>Claro</button>
        </div>
      </section>
      <section className="card stack">
        <h2>Copia de seguridad</h2>
        <span className="muted small">Descarga todos tus viajes, imprescindibles y fotos en un archivo. Guárdalo en Archivos o en iCloud.</span>
        <button className="btn primary" onClick={exportAll}><Icon name="download" size={18} /> Descargar copia</button>
        <button className="btn ghost" onClick={() => file.current?.click()}>Restaurar una copia</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { importAll(e.target.files?.[0]); e.target.value = ''; }} />
        {msg && <span className="small">{msg}</span>}
      </section>
      {!demo && (
        <section className="card stack">
          <h2>Cuenta</h2>
          <span className="muted small">{user?.email}</span>
          <button className="btn danger" onClick={logout}>Cerrar sesión</button>
        </section>
      )}
      <span className="small muted" style={{ textAlign: 'center' }}>Atlas 1.0 · datos de Natural Earth, GeoNames y UNESCO</span>
    </div>
  );
}
