/* Repris de l'outil UTCI (michael-nha/Outil-UTCI, src/physique/meteo.js, v3.4) sans modification de la physique. */
import { D2R } from "./constantes.js";
import { clearSky, skyTemp, sunPos } from "./soleil.js";

/* ---- EPW ---- */
export function parseEPW(text) {
  const lines = text.split(/\r?\n/);
  const loc = lines[0].split(",");
  const site = { city: loc[1], lat: parseFloat(loc[6]), lon: parseFloat(loc[7]), tz: parseFloat(loc[8]), elev: parseFloat(loc[9]) };
  const hours = [];
  for (let i = 8; i < lines.length; i++) {
    const c = lines[i].split(","); if (c.length < 22) continue;
    hours.push({ year: +c[0], month: +c[1], day: +c[2], hour: +c[3] - 0.5, Ta: +c[6], RH: +c[8], DNI: +c[14], DHI: +c[15], ws: +c[21] });
  }
  return { site, hours };
}
export const doyIndex = (m, d) => { const c = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]; return c[(m - 1) % 12] + d; };
/* trouve l'index EPW le plus proche d'un (mois,jour,heure) */
export function epwIndex(epw, m, d, hour, year) { let best = 0, bd = 1e9; for (let i = 0; i < epw.hours.length; i++) { const h = epw.hours[i]; const yp = (year && h.year && h.year !== year) ? 1e7 : 0; const dd = yp + Math.abs((doyIndex(h.month, h.day) - doyIndex(m, d)) * 24 + (h.hour - hour)); if (dd < bd) { bd = dd; best = i; } } return best; }
export function buildDayProfile(epw, month, day, year, irrSrc, tau) {
  const s = epw.site, out = [];
  for (let h = 0; h < 24; h++) {
    const r = epw.hours[epwIndex(epw, month, day, h + 0.5, year)];
    const sp = sunPos(s.lat, s.lon, month, day, h + 0.5, s.tz);
    const el = Math.max(0, Math.sin(sp.h * D2R));
    let DNI, DHI;
    if (irrSrc === "clear") { const cs = clearSky(sp.h, sp.N, tau || 0.72); DNI = sp.h > 0 ? cs.DNI : 0; DHI = sp.h > 0 ? cs.Ddiff : 0; }
    else { DNI = sp.h > 0 ? r.DNI : 0; DHI = r.DHI; }
    const Ghdir = sp.h > 0 ? DNI * el : 0, Ghdiff = DHI;
    out.push({ Ghdir, Ghdiff, DNI, hsun: sp.h, azsun: sp.az, Tair: r.Ta, Tsky: skyTemp(r.Ta, r.RH, 0), ws: r.ws, ET: Math.max(0, 0.25 * (Ghdir + Ghdiff)) });
  }
  return out;
}
/* conditions initiales : liste de profils-jours (dernier = jour d'étude).
   1 jour -> équilibre diurne périodique ; N+1 jours -> spin-up (jour-0 équilibré, puis intégration vers l'avant). */
export const asDayList = (days) => Array.isArray(days[0]) ? days : [days];
export function precedingDates(month, day, year, n) {
  const base = new Date(Date.UTC(year || 2020, month - 1, day)), out = [];
  for (let k = n; k >= 1; k--) { const dd = new Date(base); dd.setUTCDate(dd.getUTCDate() - k); out.push({ month: dd.getUTCMonth() + 1, day: dd.getUTCDate(), year }); }
  out.push({ month, day, year });
  return out;
}
export function dayListFor(epw, date, irrSrc, tau, initCond) {
  const n = (initCond && initCond.mode === "prev") ? Math.max(0, Math.min(15, Math.round(initCond.days || 0))) : 0;
  return precedingDates(date.month, date.day, date.year, n).map((dt) => buildDayProfile(epw, dt.month, dt.day, dt.year, irrSrc, tau));
}
export function epwInterp(epw, m, d, t, year) {
  const i0 = epwIndex(epw, m, d, t, year), r0 = epw.hours[i0];
  const dir = t >= r0.hour ? 1 : -1, i1 = Math.max(0, Math.min(epw.hours.length - 1, i0 + dir)), r1 = epw.hours[i1];
  const span = r1.hour - r0.hour; let fr = span !== 0 ? (t - r0.hour) / span : 0; fr = Math.max(0, Math.min(1, fr));
  const L = (a, b) => a + (b - a) * fr;
  return { Ta: L(r0.Ta, r1.Ta), RH: L(r0.RH, r1.RH), ws: L(r0.ws, r1.ws), DNI: L(r0.DNI, r1.DNI), DHI: L(r0.DHI, r1.DHI) };
}
export const MONTH1 = ["", "J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
export const dstr = (h) => h ? `${h.day}/${h.month}` : "";
