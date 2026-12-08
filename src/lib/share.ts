import type { GeoData } from '../data/geo';
import { fmtPct, type Stats } from './stats';

/** Imagen 1080×1350 con tu mapa y tu % para compartir en Instagram o WhatsApp. */
export async function makeShareImage(g: GeoData, s: Stats, theme: 'dark' | 'light'): Promise<Blob> {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const dark = theme === 'dark';
  const bg = dark ? '#0E1522' : '#FFFFFF', text = dark ? '#EEF2F7' : '#0F1729', muted = dark ? '#9AA8BC' : '#5A6478';
  const acc = dark ? '#5EEAD4' : '#2747F5', land = dark ? '#26364F' : '#D5D9E2';
  await document.fonts.load('800 40px Manrope').catch(() => undefined);
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.fillStyle = muted; x.font = '700 30px Manrope, sans-serif';
  x.fillText('MI MUNDO · ATLAS', 80, 130);
  x.fillStyle = text; x.font = '800 92px Manrope, sans-serif';
  x.fillText('He visto el', 80, 250);
  x.fillStyle = acc;
  x.fillText(fmtPct(s.pct), 80, 360);
  x.fillStyle = text;
  x.fillText('del mundo', 80, 470);
  // mapa de puntos
  const mx = 40, my = 560, mw = W - 80, mh = (mw * 142) / 360;
  const r = (mw / 360) * 0.38;
  for (const [lon, lat, code] of g.dots) {
    const px = mx + ((lon + 180) / 360) * mw, py = my + ((84 - lat) / 142) * mh;
    x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2);
    x.fillStyle = s.visitedAll.has(code) ? acc : land;
    x.fill();
  }
  const items = [
    [String(s.countedVisited), 'países'],
    [String(s.cityCount), 'ciudades'],
    [`${s.continentsVisited}/7`, 'continentes'],
    [String(s.unescoSeen), 'Patrimonios'],
  ];
  items.forEach(([n, l], i) => {
    const cx = 80 + i * 240;
    x.fillStyle = text; x.font = '800 64px Manrope, sans-serif'; x.fillText(n, cx, 1110);
    x.fillStyle = muted; x.font = '600 30px Manrope, sans-serif'; x.fillText(l, cx, 1155);
  });
  x.fillStyle = muted; x.font = '600 28px Manrope, sans-serif';
  x.fillText(new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }), 80, 1270);
  return new Promise((res) => c.toBlob((b) => res(b!), 'image/png'));
}

export async function shareOrDownload(blob: Blob, name: string) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Mi mapa de viajes' }); return; }
    catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
