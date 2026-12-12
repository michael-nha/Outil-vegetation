/* Repris de l'outil UTCI (michael-nha/Outil-UTCI, src/physique/soleil.js, v3.4) sans modification de la physique. */
import { D2R, R2D, clamp, doy, esat } from "./constantes.js";

export function sunPos(lat, lon, m, d, hour, tz) {
  const N = doy(m, d), g = 2 * Math.PI / 365 * (N - 1 + (hour - 12) / 24);
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const tst = hour * 60 + eqt + 4 * lon - 60 * tz, ha = (tst / 4 - 180) * D2R, la = lat * D2R;
  const cz = clamp(Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(ha), -1, 1);
  const h = 90 - Math.acos(cz) * R2D;
  let az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(decl) * Math.cos(la)) * R2D;
  return { h, az: (az + 180) % 360, N };
}
export function clearSky(h, N, tau) {
  if (h <= 0) return { DNI: 0, Ddiff: 0 };
  const I0 = 1361 * (1 + 0.033 * Math.cos(2 * Math.PI * N / 365)), sinh = Math.sin(h * D2R);
  const AM = 1 / (sinh + 0.50572 * Math.pow(h + 6.07995, -1.6364)), beam = Math.pow(tau, Math.pow(AM, 0.678));
  return { DNI: Math.round(I0 * beam), Ddiff: Math.round(0.3 * (1 - beam) * I0 * sinh) };
}
export function skyTemp(ta, rh, cloud) {
  const ea = rh / 100 * esat(ta), ec = 0.605 + 0.048 * Math.sqrt(Math.max(0, ea));
  const es = clamp(ec + (1 - ec) * cloud, 0, 1);
  return Math.round(((ta + 273.15) * Math.pow(es, 0.25) - 273.15) * 10) / 10;
}
/* profil log de vent : rabat le vent 10 m (entrée UTCI) vers ~2 m (T opérative locale) */
export const WIND_ENV = { open: { z0: 0.03, d: 0, label: "Dégagé / parc" }, peri: { z0: 0.25, d: 0.5, label: "Périurbain / bâti bas" }, dense: { z0: 0.8, d: 2.0, label: "Urbain dense" } };
export function windProfile(v10, z0, d) {
  const zp = 2 - d, den = Math.log((10 - d) / z0);
  if (zp <= z0 || den <= 0) return { v2: Math.max(0.3, v10 * 0.4), invalid: true }; // 2 m sous la canopée urbaine : profil log non valide
  return { v2: Math.max(0.3, v10 * Math.log(zp / z0) / den), invalid: false };
}
