/* Repris de l'outil UTCI (michael-nha/Outil-UTCI, src/physique/constantes.js, v3.4) sans modification de la physique. */
/* ============================================================
   ÉDITEUR SPATIAL DE SCÈNE RADIATIVE — grille 2D/3D + lancer de rayons
   ============================================================ */
export const SIG = 5.670e-8, D2R = Math.PI / 180, R2D = 180 / Math.PI, K = (c) => c + 273.15;
export const angDiff = (a, b) => { const d = ((a - b) % 360 + 540) % 360 - 180; return Math.abs(d); };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* ---------- soleil / atmosphère ---------- */
export function esat(ta) { const g = [-2836.5744, -6028.076559, 19.54263612, -0.02737830188, 0.000016261698, 7.0229056e-10, -1.8680009e-13]; const tk = ta + 273.15; let e = 2.7150305 * Math.log(tk); for (let i = 0; i < 7; i++) e += g[i] * Math.pow(tk, i - 2); return Math.exp(e) * 0.01; }
export function doy(m, d) { const c = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]; return c[(m - 1) % 12] + d; }
