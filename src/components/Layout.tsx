import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { Sheet } from './ui';
import { Celebrate } from './Celebrate';
import { useStore } from '../store/Store';

const MAIN = [
  { to: '/', label: 'Mapa', icon: 'globe' },
  { to: '/viajes', label: 'Viajes', icon: 'plane' },
  { to: '/lugares', label: 'Lugares', icon: 'list' },
  { to: '/imprescindibles', label: 'Imprescindibles', icon: 'landmark' },
  { to: '/pasaporte', label: 'Pasaporte', icon: 'stamp' },
  { to: '/logros', label: 'Logros', icon: 'trophy' },
  { to: '/estadisticas', label: 'Estadísticas', icon: 'chart' },
];

export const ADD_ACTIONS = [
  { to: '/viaje/nuevo', label: 'Nuevo viaje', sub: 'Fechas, ciudades, fotos y gastos', icon: 'plane' },
  { to: '/desde-fotos', label: 'Crear desde mis fotos', sub: 'La app lee dónde y cuándo se hicieron', icon: 'photo' },
  { to: '/imprescindible/nuevo', label: 'Imprescindible', sub: 'Un monumento o sitio que has visto', icon: 'landmark' },
  { to: '/marcar', label: 'Marcar países', sub: 'Toca los países donde has estado', icon: 'check' },
];

export function Layout({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [add, setAdd] = useState(false);
  const [more, setMore] = useState(false);
  const { error } = useStore();
  const on = (to: string) => (to === '/' ? pathname === '/' : pathname.startsWith(to));
  const go = (to: string) => { setAdd(false); setMore(false); nav(to); };

  return (
    <div className="app">
      <nav className="sidebar" aria-label="Secciones">
        <div className="row" style={{ padding: '0 8px 22px' }}>
          <img src={import.meta.env.BASE_URL + 'icons/icon-192.png'} alt="" width={32} height={32} style={{ borderRadius: 8 }} />
          <span style={{ fontSize: 20, fontWeight: 800 }}>Atlas</span>
        </div>
        {MAIN.map((m) => (
          <button key={m.to} className={'side-item' + (on(m.to) ? ' on' : '')} onClick={() => go(m.to)}>
            <Icon name={m.icon} size={19} />{m.label}
          </button>
        ))}
        <div style={{ flex: 1, minHeight: 16 }} />
        <button className="btn primary" onClick={() => setAdd(true)}><Icon name="plus" size={18} /> Añadir</button>
        <button className={'side-item' + (on('/ajustes') ? ' on' : '')} style={{ marginTop: 6 }} onClick={() => go('/ajustes')}><Icon name="gear" size={19} />Ajustes</button>
      </nav>

      <main className="main" id="main">
        {error && <div className="card small" role="alert" style={{ margin: 'calc(env(safe-area-inset-top) + 12px) 16px 0', color: 'var(--danger)' }}>{error}</div>}
        {children}
      </main>

      <nav className="tabbar" aria-label="Secciones">
        <button className={'tab' + (on('/') ? ' on' : '')} onClick={() => go('/')}><Icon name="globe" />Mapa</button>
        <button className={'tab' + (on('/viajes') || on('/viaje') ? ' on' : '')} onClick={() => go('/viajes')}><Icon name="plane" />Viajes</button>
        <button className="fab" aria-label="Añadir" onClick={() => setAdd(true)}><Icon name="plus" size={26} stroke={2.4} /></button>
        <button className={'tab' + (on('/lugares') || on('/pais') ? ' on' : '')} onClick={() => go('/lugares')}><Icon name="list" />Lugares</button>
        <button className={'tab' + (more ? ' on' : '')} onClick={() => setMore(true)}><Icon name="menu" />Más</button>
      </nav>

      <Sheet open={add} onClose={() => setAdd(false)} title="Añadir">
        {ADD_ACTIONS.map((a) => (
          <button key={a.to} className="list-item" onClick={() => go(a.to)}>
            <span className="badge"><Icon name={a.icon} size={20} /></span>
            <span className="stack" style={{ gap: 2 }}><b>{a.label}</b><span className="small muted">{a.sub}</span></span>
          </button>
        ))}
      </Sheet>
      <Sheet open={more} onClose={() => setMore(false)} title="Más">
        {[...MAIN.slice(3), { to: '/ajustes', label: 'Ajustes', icon: 'gear' }].map((m) => (
          <button key={m.to} className="list-item" onClick={() => go(m.to)}>
            <span className="badge"><Icon name={m.icon} size={20} /></span><b>{m.label}</b>
          </button>
        ))}
      </Sheet>
      <Celebrate />
    </div>
  );
}
