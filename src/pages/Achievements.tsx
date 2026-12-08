import { useState } from 'react';
import { uid, useStore } from '../store/Store';
import { Icon } from '../components/Icon';
import { shortDate } from '../lib/stats';

export function Achievements() {
  const { achievements, challenges, settings, saveSettings, saveChallenge, deleteChallenge, withCelebration } = useStore();
  const [edit, setEdit] = useState(false);
  const [title, setTitle] = useState('');
  const visible = achievements.filter((a) => edit || !a.hidden);
  const doneCount = achievements.filter((a) => a.done && !a.hidden).length + challenges.filter((c) => c.done).length;
  const toggleHidden = (id: string) => {
    const h = settings.hiddenAchievements;
    saveSettings({ hiddenAchievements: h.includes(id) ? h.filter((x) => x !== id) : [...h, id] });
  };
  return (
    <div className="page">
      <div className="between">
        <h1>Logros</h1>
        <button className="btn ghost small" onClick={() => setEdit(!edit)}>{edit ? 'Hecho' : 'Elegir logros'}</button>
      </div>
      <span className="muted" style={{ marginTop: -8 }}>{doneCount} conseguidos{edit ? ' · apaga los que no te interesen' : ''}</span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
        {visible.map((a) => (
          <div key={a.id} className="card stack" style={{ gap: 8, opacity: a.hidden ? 0.45 : 1, border: a.done ? '1px solid var(--accent)' : '1px solid transparent' }}>
            <div className="between">
              <span style={{ color: a.done ? 'var(--accent)' : 'var(--muted)' }}><Icon name="trophy" size={26} /></span>
              {edit && <input type="checkbox" className="switch" aria-label={'Mostrar ' + a.title} checked={!a.hidden} onChange={() => toggleHidden(a.id)} />}
            </div>
            <b>{a.title}</b>
            <span className="small muted">{a.desc}</span>
            <div className="bar"><div style={{ width: `${a.progress * 100}%` }} /></div>
            <span className="small muted">{a.label}</span>
          </div>
        ))}
      </div>

      <section className="stack">
        <h2>Mis retos</h2>
        <span className="small muted">Retos que te pones tú, como «Ver una aurora boreal». Al cumplirlos ganas su sello en el pasaporte.</span>
        {challenges.slice().sort((a, b) => a.createdAt - b.createdAt).map((c) => (
          <div key={c.id} className="list-item">
            <button className="iconbtn" aria-label={c.done ? 'Marcar como pendiente' : 'Marcar como cumplido'} aria-pressed={c.done}
              style={{ background: c.done ? 'var(--accent)' : undefined, color: c.done ? 'var(--accent-ink)' : undefined }}
              onClick={() => withCelebration(() => saveChallenge({ ...c, done: !c.done, date: !c.done ? new Date().toISOString().slice(0, 10) : undefined }))}>
              <Icon name="check" size={18} />
            </button>
            <span className="stack" style={{ gap: 2, flex: 1 }}><b>{c.title}</b>{c.done && <span className="small muted">Cumplido el {shortDate(c.date)}</span>}</span>
            <button className="iconbtn" aria-label={'Borrar ' + c.title} onClick={() => confirm('¿Borrar este reto?') && deleteChallenge(c.id)}><Icon name="trash" size={18} /></button>
          </div>
        ))}
        <form className="row" onSubmit={(e) => { e.preventDefault(); if (title.trim()) { saveChallenge({ id: uid(), title: title.trim(), done: false, createdAt: Date.now() }); setTitle(''); } }}>
          <input className="input" placeholder="Nuevo reto" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Nuevo reto" />
          <button className="btn primary" style={{ flex: 'none' }} aria-label="Añadir reto"><Icon name="plus" /></button>
        </form>
      </section>
    </div>
  );
}
