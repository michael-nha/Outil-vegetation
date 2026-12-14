/* ============================================================
   HYDRODYNAMIQUE DU SOL : van Genuchten (1980) – Mualem
   ============================================================
   θ(h) = θr + (θs − θr) [1 + (α|h|)^n]^−m, m = 1 − 1/n ; K(Se) = Ks Se^L [1 − (1 − Se^(1/m))^m]², avec le paramètre
   de connectivité L = −1 recommandé par Schaap et Leij (2000) plutôt que 0,5 (meilleure conductivité en sol sec).
   Capacité au champ et point de flétrissement : selon la référence choisie (retention.js), la courbe est recalée.
   h en m de colonne d'eau (1 MPa ≈ 102 m). θ est ramené au volume total du voxel par la part de terre fine.
   Compaction : au-delà de la densité de référence, porosité plafonnée à 1 − da/2,65 et Ks divisé par
   exp(6 × Δda) (hypothèse de l'outil : environ ÷ 6 pour + 0,3 g/cm³). */
import { SOLS } from "./sols.js";
import { REFERENCES_SOL, REF_SOL_DEFAUT, bruandCCPF, recalerVG } from "./retention.js";

export const M_PAR_MPA = 102, L_MUALEM = -1;
export const PSI_CC = -0.033, PSI_PF = -1.5;   // capacité au champ et point de flétrissement (MPa)
/* ref : réglages de sol de la scène { reference, manuel } (voir retention.js) ; par défaut la référence française. */
export function paramsHydro(id, da, ref) {
  const p = SOLS[id]; if (!p || p.kind === "surface") return null;
  const daV = da || p.da, dda = Math.max(0, daV - p.da), ts = Math.min(p.ts, Math.max(p.tr + 0.05, 1 - daV / 2.65 + (p.ts - (1 - p.da / 2.65))));
  const r = (ref && REFERENCES_SOL[ref.reference]) ? ref.reference : REF_SOL_DEFAUT, psiCC = REFERENCES_SOL[r].psiCC;
  const man = ref && ref.manuel && ref.manuel[id];
  let tr = p.tr, tsF = dda > 0 ? ts : p.ts, a = p.a, n = p.n, cible = null;
  if (man && man.cc > man.pf && man.pf >= 0) cible = { cc: man.cc / p.fines, pf: man.pf / p.fines };
  else if (r !== "carsel" && p.aisne) cible = bruandCCPF(p.aisne, p.hz, (p.daFine || p.da) + (daV - p.da), r === "bruand20");
  if (cible) { const f = recalerVG(tr, tsF, cible.cc, cible.pf, -psiCC * M_PAR_MPA, -PSI_PF * M_PAR_MPA); tr = f.tr; tsF = f.ts; a = f.a; n = f.n; }
  return { tr: tr * p.fines, ts: tsF * p.fines, a, n, m: 1 - 1 / n, ks: p.ks / 1000 * Math.exp(-6 * dda), psiCC, source: man ? "manuel" : (cible ? r : "carsel") };   // ks en m/h
}
/* Capacité au champ, point de flétrissement et réserve utile (mm/m) d'un matériau à sa densité de référence. */
export function retentionMateriau(id, ref, da) {
  const pp = paramsHydro(id, da, ref); if (!pp) return null;
  const cc = thetaCC(pp), pf = thetaPF(pp); return { cc, pf, ru: (cc - pf) * 1000, source: pp.source };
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
export const thetaCC = (pp) => theta(pp, pp.psiCC || PSI_CC), thetaPF = (pp) => theta(pp, PSI_PF);
