/* ============================================================
   OMAG : projection de la croissance en hauteur et en diamètre
   ============================================================
   D'après « Modélisation de la croissance des arbres », Laboratoire rural Agroforesterie et paysage,
   CHG et FRP, 2015 (Outil de modélisation agroforestier gaspésien, section 2).
   Taux annuel Tc par période (identique pour diamètre et hauteur) :
     acclimatation (Aa < Ta)       : Tc = C · ICS · R · Ra · log_P(Aa + Am)
     maturation   (Aa+Am < P)      : Tc = C · ICS · R · log_P(Aa + Am)
     maturité     (P ≤ Aa+Am < As) : Tc = C · ICS · R · P / (Aa + Am)
     sénescence   (Aa+Am ≥ As)     : Tc = Tc(année précédente) · Td
   avec Ra = log_Ta(Aa) borné à [0,43 ; 1] et P (âge au point d'inflexion) cherché pour que
   la somme des taux + la dimension à l'implantation atteigne Xmax = Xmaxlit · ICS · R à l'âge Amax.
   Écarts au document source (hypothèses de cette version) :
   - l'âge de sénescence As, dont la formule n'est pas reproduite dans le document, vaut 0,75 · Amax ;
   - le ratio R (agroforestier, 1,95 dans le document) vaut 1 par défaut pour un arbre urbain ;
   - la variabilité interannuelle Vi est nulle (projection déterministe). */

const logb = (x, b) => Math.log(x) / Math.log(b);

export function amaxSite(Amaxlit, ICS) { return ICS >= 0.6 ? Amaxlit * 0.6 / ICS : Amaxlit; }

/* taux annuels pour un âge au point d'inflexion P donné */
function taux(C, { ICS, R, Am, Ta, Td, As }, P, n) {
  const out = []; let prev = 0;
  for (let Aa = 1; Aa <= n; Aa++) {
    const A = Aa + Am; let t;
    if (A >= As) t = prev * Td;
    else if (A >= P) t = C * ICS * R * P / A;
    else { t = C * ICS * R * Math.max(0, logb(A, P)); if (Aa < Ta) t *= Math.max(0.43, Math.min(1, logb(Math.max(1, Aa), Ta))); }
    out.push(t); prev = t;
  }
  return out;
}

/* série d'une dimension (diamètre en cm ou hauteur en cm) : renvoie { P, serie[Aa-1] = dimension en fin d'année Aa } */
export function serieDimension(C, Xmaxlit, X0, o) {
  const Amax = amaxSite(o.Amaxlit, o.ICS), As = 0.75 * Amax, n = Math.max(1, Math.round(Amax - o.Am));
  const Xmax = Xmaxlit * o.ICS * o.R, cfg = { ...o, As };
  let best = null;
  for (let P = 10; P <= 250; P++) {
    const s = taux(C, cfg, P, n).reduce((a, b) => a + b, 0), err = Math.abs(X0 + s - Xmax);
    if (!best || err < best.err) best = { P, err };
  }
  const t = taux(C, cfg, best.P, n), serie = []; let x = X0;
  for (const v of t) { x = Math.min(Xmax, x + v); serie.push(x); }
  return { P: best.P, Xmax, serie, ecart: best.err / Xmax };
}

/* Projection d'un arbre : essence (paramètres omag), dimensions à la plantation (H en m, dhp en cm),
   âge à la plantation Am (ans), indice de compatibilité au site ICS (0..1). */
export function projectionOMAG(ess, { H0, D0, Am = 6, ICS = 0.7, R = 1, Ta = 6, Td = 0.97 }) {
  const p = ess.omag, o = { ICS, R, Am, Ta, Td, Amaxlit: p.Amax };
  const d = serieDimension(p.Cd, p.Dmax, D0, o), h = serieDimension(p.Ch, p.Hmax * 100, H0 * 100, o);
  const n = Math.min(d.serie.length, h.serie.length);
  return { Pd: d.P, Ph: h.P, Dmax: d.Xmax, Hmax: h.Xmax / 100, annees: Array.from({ length: n }, (_, i) => ({ an: i + 1, D: d.serie[i], H: h.serie[i] / 100 })) };
}
/* âge pépinière indicatif d'un arbre tige à partir de sa force (borné à la plage OMAG [1 ; 10] ans) */
export const agePlantation = (circMax) => Math.max(2, Math.min(10, Math.round(2 + circMax / 4)));
