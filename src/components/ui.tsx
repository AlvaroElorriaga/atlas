import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MAX_PHOTOS } from '../types';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/Store';
import { readExif } from '../lib/photos';
import { countryAt, nearestCountry, searchPlaces, type PlaceHit } from '../data/geo';
import { WorldMap } from './WorldMap';
import { Icon } from './Icon';

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  if (!open) return null;
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        {title && (
          <div className="between">
            <h2>{title}</h2>
            <button className="iconbtn" aria-label="Cerrar" onClick={onClose}><Icon name="x" size={18} /></button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function BackHeader({ title, right, sub }: { title: string; right?: ReactNode; sub?: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="between">
        <button className="iconbtn" aria-label="Volver" onClick={() => (history.length > 1 ? nav(-1) : nav('/'))}><Icon name="back" size={20} /></button>
        <div className="row">{right}</div>
      </div>
      <div className="stack" style={{ gap: 4 }}>
        {sub && <span className="small muted" style={{ textTransform: 'uppercase', letterSpacing: '.08em', fontWeight: 700 }}>{sub}</span>}
        <h1>{title}</h1>
      </div>
    </div>
  );
}

export function Stars({ value = 0, onChange, size = 22 }: { value?: number; onChange?: (n: number) => void; size?: number }) {
  return (
    <div className="row" style={{ gap: 2 }} role={onChange ? 'radiogroup' : undefined} aria-label="Valoración">
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button key={n} type="button" aria-label={n + ' estrellas'} onClick={() => onChange(n === value ? 0 : n)}
            style={{ border: 0, background: 'none', padding: 4, color: n <= value ? 'var(--wish)' : 'var(--line)' }}>
            <Icon name="star" size={size} fill />
          </button>
        ) : (
          <span key={n} style={{ color: n <= value ? 'var(--wish)' : 'var(--line)', display: 'flex' }}><Icon name="star" size={size} fill /></span>
        ),
      )}
    </div>
  );
}

export function Thumb({ id, onOpen }: { id: string; onOpen?: () => void }) {
  const { getThumb } = useStore();
  const [src, setSrc] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    let on = true; setFailed(false);
    getThumb(id).then((m) => { if (!on) return; if (m?.thumb) setSrc(m.thumb); else setFailed(true); }, () => on && setFailed(true));
    return () => { on = false; };
  }, [id, getThumb, n]);
  if (src) return <img src={src} alt="" onClick={onOpen} />;
  return (
    <span className={"thumb-wait" + (failed ? " failed" : "")} onClick={(e) => { if (failed) { e.stopPropagation(); setN((x) => x + 1); } }} title={failed ? 'No se pudo cargar. Toca para reintentar.' : 'Cargando…'}>
      {failed ? <Icon name="refresh" size={16} /> : null}
    </span>
  );
}

export function PhotoViewer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { getFull } = useStore();
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { setSrc(null); if (id) getFull(id).then(setSrc); }, [id, getFull]);
  if (!id) return null;
  return (
    <div className="viewer" onClick={onClose} role="dialog" aria-label="Foto">
      {src ? <img src={src} alt="" /> : <span style={{ color: '#fff' }}>Cargando…</span>}
      <button className="iconbtn" aria-label="Cerrar" style={{ position: 'absolute', top: 'calc(env(safe-area-inset-top) + 12px)', right: 12 }}><Icon name="x" size={18} /></button>
    </div>
  );
}

/** Hasta `max` fotos: miniaturas, añadir desde el carrete y quitar. */
export function PhotoStrip({ ids, onChange, max = MAX_PHOTOS, readOnly }: { ids: string[]; onChange?: (ids: string[]) => void; max?: number; readOnly?: boolean }) {
  const { addPhoto } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [view, setView] = useState<string | null>(null);
  const add = async (files: FileList | null) => {
    if (!files || !onChange) return;
    const list = [...files].slice(0, max - ids.length);
    setBusy(list.length);
    const out = [...ids];
    for (const f of list) {
      try { out.push(await addPhoto(await readExif(f))); } catch (e) { alert('No se pudo guardar una foto: ' + (e as Error).message); }
      setBusy((n) => n - 1);
    }
    onChange(out);
  };
  return (
    <>
      <div className="photos">
        {ids.map((id) => (
          <div className="photo" key={id}>
            <Thumb id={id} onOpen={() => setView(id)} />
            {!readOnly && (
              <button className="x" aria-label="Quitar foto" onClick={() => onChange?.(ids.filter((x) => x !== id))}><Icon name="x" size={14} /></button>
            )}
          </div>
        ))}
        {Array.from({ length: busy }).map((_, i) => <div className="photo" key={'b' + i} style={{ display: 'grid', placeItems: 'center' }}><span className="small muted">Guardando…</span></div>)}
        {!readOnly && ids.length + busy < max && (
          <button className="photo add" onClick={() => input.current?.click()} aria-label="Añadir fotos">
            <span className="stack" style={{ alignItems: 'center', gap: 4 }}><Icon name="camera" /><span className="small">Añadir</span></span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      <PhotoViewer id={view} onClose={() => setView(null)} />
    </>
  );
}

export function PlaceSearch({ onPick, placeholder = 'Buscar ciudad o país', countries = true, autoFocus, manual = false }: { onPick: (p: PlaceHit) => void; placeholder?: string; countries?: boolean; autoFocus?: boolean; manual?: boolean }) {
  const { geo } = useStore();
  const [q, setQ] = useState('');
  const [hand, setHand] = useState<{ name: string; lat?: number; lon?: number; code?: string } | null>(null);
  const hits = geo ? searchPlaces(geo, q).filter((h) => countries || h.kind !== 'country') : [];
  const icon = (k: PlaceHit['kind']) => (k === 'country' ? 'globe' : 'pin');
  const done = () => {
    if (!hand?.code || hand.lat == null || hand.lon == null) return;
    onPick({ kind: 'city', name: hand.name.trim() || 'Sin nombre', code: hand.code, lat: hand.lat, lon: hand.lon, sub: '' });
    setHand(null); setQ('');
  };
  return (
    <div className="stack">
      <label className="row input" style={{ gap: 8 }}>
        <Icon name="search" size={18} />
        <input aria-label={placeholder} placeholder={placeholder} value={q} autoFocus={autoFocus} onChange={(e) => setQ(e.target.value)}
          style={{ border: 0, background: 'none', outline: 'none', flex: 1, fontSize: 16, minWidth: 0 }} />
      </label>
      {(hits.length > 0 || (manual && q.trim().length >= 2)) && (
        <div className="stack" style={{ gap: 6 }}>
          {hits.map((h, i) => (
            <button key={i} className="list-item" style={{ minHeight: 52 }} onClick={() => { onPick(h); setQ(''); }}>
              <span className="badge"><Icon name={icon(h.kind)} size={18} /></span>
              <span className="stack" style={{ gap: 0 }}><b>{h.name}</b><span className="small muted">{h.sub}</span></span>
            </button>
          ))}
          {manual && q.trim().length >= 2 && (
            <button className="list-item" style={{ minHeight: 52 }} onClick={() => setHand({ name: q.trim() })}>
              <span className="badge"><Icon name="plus" size={18} /></span>
              <span className="stack" style={{ gap: 0 }}><b>Añadir «{q.trim()}» a mano</b><span className="small muted">Le pones nombre y tocas dónde está en el mapa</span></span>
            </button>
          )}
        </div>
      )}
      {geo && (
        <Sheet open={!!hand} onClose={() => setHand(null)} title="Añadir a mano">
          <label className="field">Nombre<input className="input" value={hand?.name ?? ''} onChange={(e) => setHand((h) => h && { ...h, name: e.target.value })} /></label>
          <WorldMap geo={geo} status={() => null} height="45vh" layersUI={false}
            pickPoint={hand?.lat != null && hand.lon != null ? { lat: hand.lat, lon: hand.lon } : null}
            onPick={(lat, lon) => setHand((h) => h && { ...h, lat, lon, code: countryAt(geo, lon, lat) ?? nearestCountry(geo, lat, lon) })} />
          <span className="small muted">
            {hand?.code ? `${geo.byCode.get(hand.code)?.name ?? hand.code} · pellizca para afinar y vuelve a tocar si quieres moverlo.` : 'Pellizca para acercarte y toca el punto exacto.'}
          </span>
          <button className="btn primary" disabled={!hand?.code || !hand.name.trim()} onClick={done}>Añadir parada</button>
        </Sheet>
      )}
    </div>
  );
}

export function TagInput({ value, onChange, suggestions }: { value: string[]; onChange: (v: string[]) => void; suggestions: string[] }) {
  const [t, setT] = useState('');
  const add = (s: string) => { const x = s.trim(); if (x && !value.includes(x)) onChange([...value, x]); setT(''); };
  const sug = suggestions.filter((s) => !value.includes(s) && (!t || s.toLowerCase().includes(t.toLowerCase()))).slice(0, 6);
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        {value.map((v) => (
          <button key={v} className="chip on" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={'Quitar ' + v}>{v} <Icon name="x" size={12} /></button>
        ))}
      </div>
      <input className="input" placeholder="Familia, amigos, un nombre…" value={t} onChange={(e) => setT(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(t); } }} onBlur={() => t && add(t)} />
      {sug.length > 0 && (
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {sug.map((s) => <button key={s} className="chip" onClick={() => add(s)}>+ {s}</button>)}
        </div>
      )}
    </div>
  );
}

export function Bars({ rows }: { rows: { label: string; value: number; total: number; right?: string }[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr) auto', gap: '10px 12px', alignItems: 'center', fontSize: 13 }}>
      {rows.map((r) => (
        <div key={r.label} style={{ display: 'contents' }}>
          <span className="muted">{r.label}</span>
          <div className="bar"><div style={{ width: `${r.total ? Math.max(r.value ? 2 : 0, (100 * r.value) / r.total) : 0}%` }} /></div>
          <span className="muted" style={{ textAlign: 'right' }}>{r.right ?? `${r.value}/${r.total}`}</span>
        </div>
      ))}
    </div>
  );
}
