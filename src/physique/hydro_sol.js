/* ============================================================
   HYDRODYNAMIQUE DU SOL : van Genuchten (1980) – Mualem
   ============================================================
   θ(h) = θr + (θs − θr) [1 + (α|h|)^n]^−m, m = 1 − 1/n ; K(Se) = Ks Se^L [1 − (1 − Se^(1/m))^m]², avec le paramètre
   de connectivité L = −1 recommandé par Schaap et Leij (2000) plutôt que 0,5 (meilleure conductivité en sol sec).
   h en m de colonne d'eau (1 MPa ≈ 102 m). θ est ramené au volume total du voxel par la part de terre fine.
   Compaction : au-delà de la densité de référence, porosité plafonnée à 1 − da/2,65 et Ks divisé par
   exp(6 × Δda) (hypothèse de l'outil : environ ÷ 6 pour + 0,3 g/cm³). */
import { SOLS } from "./sols.js";

export const M_PAR_MPA = 102, L_MUALEM = -1;
export const PSI_CC = -0.033, PSI_PF = -1.5;   // capacité au champ et point de flétrissement (MPa)
export function paramsHydro(id, da) {
  const p = SOLS[id]; if (!p || p.kind === "surface") return null;
  const dda = Math.max(0, (da || p.da) - p.da), ts = Math.min(p.ts, Math.max(p.tr + 0.05, 1 - (da || p.da) / 2.65 + (p.ts - (1 - p.da / 2.65))));
  return { tr: p.tr * p.fines, ts: (dda > 0 ? ts : p.ts) * p.fines, a: p.a, n: p.n, m: 1 - 1 / p.n, ks: p.ks / 1000 * Math.exp(-6 * dda) };   // ks en m/h
}
export function theta(pp, psi) {          // psi en MPa (≤ 0)
  if (psi >= 0) return pp.ts;
  const h = -psi * M_PAR_MPA; return pp.tr + (pp.ts - pp.tr) * Math.pow(1 + Math.pow(pp.a * h, pp.n), -pp.m);
}
export function psiDeTheta(pp, th) {
  const Se = Math.min(1, Math.max(1e-6, (th - pp.tr) / (pp.ts - pp.tr))); if (Se >= 0.9999) return 0;
  return -Math.pow(Math.pow(Se, -1 / pp.m) - 1, 1 / pp.n) / pp.a / M_PAR_MPA;
}
export function conductivite(pp, th) {    // m/h
  const Se = Math.min(1, Math.max(0, (th - pp.tr) / (pp.ts - pp.tr)));
  return Se <= 0 ? 0 : pp.ks * Math.min(1, Math.pow(Se, L_MUALEM)) * Math.pow(1 - Math.pow(1 - Math.pow(Se, 1 / pp.m), pp.m), 2);
}
export const thetaCC = (pp) => theta(pp, PSI_CC), thetaPF = (pp) => theta(pp, PSI_PF);
