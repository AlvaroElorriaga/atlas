import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './store/Store';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Home } from './pages/Home';
import { Trips } from './pages/Trips';
import { TripView } from './pages/TripView';
import { TripEditor } from './pages/TripEditor';
import { FromPhotos } from './pages/FromPhotos';
import { Places } from './pages/Places';
import { CountryPage } from './pages/CountryPage';
import { QuickMark } from './pages/QuickMark';
import { Sights } from './pages/Sights';
import { SightEditor } from './pages/SightEditor';
import { Passport } from './pages/Passport';
import { Achievements } from './pages/Achievements';
import { StatsPage } from './pages/StatsPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const { ready, user, demo, error } = useStore();
  const { pathname } = useLocation();
  useEffect(() => { document.getElementById('main')?.scrollTo(0, 0); }, [pathname]);

  if (!ready) {
    return (
      <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}>
        <div className="stack" style={{ alignItems: 'center', padding: 24, textAlign: 'center' }}>
          <img src={import.meta.env.BASE_URL + 'icons/icon-192.png'} alt="Cargando Atlas" width={72} height={72} style={{ borderRadius: 16, opacity: 0.9 }} />
          {error ? <span style={{ color: 'var(--danger)' }}>{error}</span> : <span className="muted small">Cargando…</span>}
        </div>
      </div>
    );
  }
  if (!demo && !user) return <Login />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/viajes" element={<Trips />} />
        <Route path="/viaje/nuevo" element={<TripEditor />} />
        <Route path="/viaje/:id" element={<TripView />} />
        <Route path="/viaje/:id/editar" element={<TripEditor />} />
        <Route path="/desde-fotos" element={<FromPhotos />} />
        <Route path="/lugares" element={<Places />} />
        <Route path="/pais/:code" element={<CountryPage />} />
        <Route path="/marcar" element={<QuickMark />} />
        <Route path="/imprescindibles" element={<Sights />} />
        <Route path="/imprescindible/nuevo" element={<SightEditor />} />
        <Route path="/imprescindible/:id" element={<SightEditor />} />
        <Route path="/pasaporte" element={<Passport />} />
        <Route path="/logros" element={<Achievements />} />
        <Route path="/estadisticas" element={<StatsPage />} />
        <Route path="/ajustes" element={<SettingsPage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Layout>
  );
}
