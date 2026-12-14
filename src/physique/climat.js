/* ============================================================
   CLIMAT HORAIRE POUR LE BILAN HYDRIQUE
   ============================================================
   Série horaire { site, h: [{ m, d, hr, Ta, RH, ws, Rg, P }] } : mois, jour, heure (0-23), T air (°C), HR (%),
   vent à 10 m (m/s), rayonnement global horizontal (W/m²), pluie (mm/h).
   ETP de référence (gazon) : Penman-Monteith FAO-56 au pas horaire (Allen et al. 1998, équation 53). */
import { METEO_PARIS_DATA, METEO_PARIS_SITE } from "./meteo_paris.js";

const JOURS_MOIS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function datesAnnee(n) { const out = []; let m = 1, d = 1, hr = 0; for (let i = 0; i < n; i++) { out.push([m, d, hr]); if (++hr === 24) { hr = 0; if (++d > JOURS_MOIS[(m - 1) % 12]) { d = 1; m = m % 12 + 1; } } } return out; }
export function meteoIntegree() {
  const rows = METEO_PARIS_DATA.split(";"), dt = datesAnnee(rows.length);
  return { site: METEO_PARIS_SITE, source: "Paris Montsouris 2025-26 (intégré)", h: rows.map((r, i) => { const c = r.split(",").map(Number); return { m: dt[i][0], d: dt[i][1], hr: dt[i][2], Ta: c[0] / 10, RH: c[1], ws: c[2] / 10, Rg: c[3], P: c[4] / 10 }; }) };
}
/* Lecture d'un fichier EPW : Ta col. 7, HR col. 9, rayonnement global col. 14, vent col. 22, pluie col. 34 (999 = manquant → 0). */
export function lireEPWHydro(text, nom) {
  const L = text.split(/\r?\n/), loc = L[0].split(","), h = []; let pluieManquante = 0;
  for (let i = 8; i < L.length; i++) {
    const c = L[i].split(","); if (c.length < 22) continue;
    let P = c.length > 33 ? +c[33] : NaN; if (!(P >= 0 && P < 900)) { P = 0; pluieManquante++; }
    h.push({ m: +c[1], d: +c[2], hr: +c[3] - 1, Ta: +c[6], RH: +c[8], ws: +c[21], Rg: Math.max(0, +c[13] || 0), P });
  }
  return { site: { city: loc[1], lat: +loc[6], lon: +loc[7], tz: +loc[8], elev: +loc[9] || 0 }, source: nom || loc[1], h, pluieManquante };
}
export const esatKPa = (T) => 0.6108 * Math.exp(17.27 * T / (T + 237.3));
export const dpvKPa = (T, RH) => Math.max(0, esatKPa(T) * (1 - RH / 100));
export const pressionKPa = (z) => 101.3 * Math.pow((293 - 0.0065 * z) / 293, 5.26);
/* ETP de référence FAO-56 horaire (mm/h). Rn = 0,77 Rs − Rnl ; Rnl avec un facteur de nébulosité fixe de 0,6 ; G = 0,1 Rn le jour, 0,5 Rn la nuit. */
export function et0Horaire(x, elev = 0) {
  const T = x.Ta, es = esatKPa(T), ea = es * x.RH / 100, D = 4098 * es / Math.pow(T + 237.3, 2), g = 0.000665 * pressionKPa(elev);
  const u2 = Math.max(0.5, x.ws * 0.748), Rs = x.Rg * 0.0036;   // MJ/m²/h
  const Rnl = 4.903e-9 / 24 * Math.pow(T + 273.16, 4) * (0.34 - 0.14 * Math.sqrt(Math.max(0, ea))) * 0.6;
  const Rn = 0.77 * Rs - Rnl, G = Rs > 0 ? 0.1 * Rn : 0.5 * Rn;
  return Math.max(0, (0.408 * D * (Rn - G) + g * 37 / (T + 273) * u2 * (es - ea)) / (D + g * (1 + 0.34 * u2)));
}
/* indices horaires d'une période (dates au format { m, d }) */
export function indicesPeriode(met, debut, fin) {
  const k = (m, d) => m * 100 + d, a = k(debut.m, debut.d), b = k(fin.m, fin.d), out = [];
  met.h.forEach((x, i) => { const v = k(x.m, x.d); if (v >= a && v <= b) out.push(i); });
  return out;
}
