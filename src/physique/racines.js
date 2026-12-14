/* ============================================================
   RACINES : densité de longueur racinaire (RLD) par voxel de sous-sol
   ============================================================
   Méthode de la fiche « Densité racinaire par voxel » (fichiers projet, Modèles racinaires/) :
   1. front de colonisation depuis la motte : distance de parcours ≤ rayon de motte + vRac × années depuis la plantation ;
      le parcours d'un voxel à l'autre coûte sa longueur divisée par l'accessibilité (plus court chemin) ;
   2. accessibilité 0-1 : 0 pour un revêtement ou hors d'une fosse à paroi étanche ; 0,3 pour une couche de structure
      (grave, lit de pose) ; pour un sol, 1 sous la densité idéale de la texture, puis décroissance linéaire jusqu'à 0
      à la densité limitante (USDA-NRCS) ;
   3. profil vertical de Jackson et al. (1996) : densité ∝ β^z (z en cm) ;
   4. décroissance avec la distance de parcours (longueur caractéristique = rayon du houppier, au moins 1 m),
      densité de référence RLD0 = 2 cm/cm³ au collet, plafonnée à 5 cm/cm³.
   Indicateur de confinement : 1 − volume colonisé / volume qu'aurait colonisé le même front sans obstacle. */
import { SOLS } from "./sols.js";
import { inRect } from "./scene.js";

export const RLD0 = 2, RLD_MAX = 5;
export function accessibilite(m, da) {
  if (!m || m.kind === "surface" || m.kind === "air") return 0;
  if (m.kind === "structure") return 0.3;
  const p = SOLS[m.id]; if (!p) return 0;
  if (da <= p.daIdeal) return 1;
  return Math.max(0, 1 - (da - p.daIdeal) / Math.max(0.01, p.daRac - p.daIdeal));
}
/* années depuis la plantation retenues pour le front : arbre planté = projection + 1 (la saison en cours compte) ; existant = 30 ans (+ projection) */
export const anneesRacines = (a) => (a.mode === "existant" ? 30 + (a.projection || 0) : (a.projection || 0) + 1);

export function racinesArbre(s, vx, t) {
  const { nx, ny, nzs, cell, dz, mat, da, mats, idx, xc, zc } = vx, a = s.arbres[t], g = vx.arbres[t];
  const N = nx * ny * nzs, rld = new Float32Array(N), cout = new Float32Array(N).fill(Infinity);
  const f = s.fosses.find((r) => inRect(r, a.x, a.y)), paroi = f && f.paroi;
  const acc = new Float32Array(N);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nzs; k++) {
    const v = idx(i, j, k); acc[v] = paroi && !inRect(f, xc(i), xc(j)) ? 0 : accessibilite(mats[mat[v]], da[v]);
  }
  const rMotte = Math.max(0.25, (g.motte || 0.5) / 2), D = rMotte + g.ess.rac.vRac * anneesRacines(a), lam = Math.max(1, g.rc);
  const Rlat = Math.max(2.5 * g.rc, rMotte + 0.5);
  // plus court chemin (Dijkstra, tas binaire) depuis les voxels de la motte
  const tas = [], pousse = (v) => { tas.push(v); let c = tas.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (cout[tas[p]] <= cout[tas[c]]) break; [tas[p], tas[c]] = [tas[c], tas[p]]; c = p; } };
  const retire = () => { const top = tas[0], last = tas.pop(); if (tas.length) { tas[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < tas.length && cout[tas[l]] < cout[tas[m]]) m = l; if (r < tas.length && cout[tas[r]] < cout[tas[m]]) m = r; if (m === c) break; [tas[m], tas[c]] = [tas[c], tas[m]]; c = m; } } return top; };
  const fait = new Uint8Array(N);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nzs; k++) {
    const r = Math.hypot(xc(i) - a.x, xc(j) - a.y), z = -zc(k), v = idx(i, j, k);
    if (r <= rMotte + cell / 2 && z <= Math.max(0.5, rMotte) && acc[v] > 0) { cout[v] = r; pousse(v); }
  }
  const pas = [[1, 0, 0, cell], [-1, 0, 0, cell], [0, 1, 0, cell], [0, -1, 0, cell], [0, 0, 1, dz], [0, 0, -1, dz]];
  while (tas.length) {
    const v = retire(); if (fait[v]) continue; fait[v] = 1;
    const k = Math.floor(v / (nx * ny)), j = Math.floor((v - k * nx * ny) / nx), i = v - k * nx * ny - j * nx;
    for (const [di, dj, dk, L] of pas) {
      const i2 = i + di, j2 = j + dj, k2 = k + dk; if (i2 < 0 || j2 < 0 || k2 < 0 || i2 >= nx || j2 >= ny || k2 >= nzs) continue;
      const w = idx(i2, j2, k2); if (acc[w] <= 0.02) continue;
      const c = cout[v] + L / acc[w]; if (c >= cout[w] || c > D) continue;
      if (Math.hypot(xc(i2) - a.x, xc(j2) - a.y) > Rlat) continue;
      cout[w] = c; pousse(w);
    }
  }
  let colonise = 0, potentiel = 0, longueur = 0;
  const vol = cell * cell * dz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nzs; k++) {
    const v = idx(i, j, k), z = -zc(k), r = Math.hypot(xc(i) - a.x, xc(j) - a.y);
    if (Math.hypot(r, z) <= D && r <= Rlat && mats[mat[v]].kind !== "surface") potentiel += vol;
    if (cout[v] === Infinity) continue;
    rld[v] = Math.min(RLD_MAX, RLD0 * acc[v] * Math.pow(g.ess.rac.beta, z * 100) * Math.exp(-cout[v] / lam));
    if (rld[v] < 0.01) { rld[v] = 0; continue; }
    colonise += vol; longueur += rld[v] * 1e4 * vol;
  }
  potentiel = Math.max(potentiel, colonise);
  return { rld, colonise, potentiel, confinement: potentiel > 0 ? 1 - colonise / potentiel : 0, longueur, front: D };
}
