/* ============================================================
   VOXELISATION DE LA SCÈNE (sous-sol + végétation)
   ============================================================
   Grille nx × ny × nz : maille horizontale = grid.cell. Verticalement, les nzs premières tranches (k = 0 au fond)
   sont le sous-sol, de -prof à 0, d'épaisseur grid.dz (fine, pour les couches de surface) ; au-dessus, l'air
   jusqu'au sommet du plus grand végétal, en tranches d'épaisseur grid.cell.
   Pour chaque voxel : mat (indice dans « mats »), da (densité apparente, sols), lad (densité foliaire m²/m³), own (indice de l'arbre / arbuste). */
import { enveloppe } from "./essences.js";
import { PROFILS, SOLS, SUBSTRATS, SURFACES } from "./sols.js";
import { geomArbre, geomArbuste, inRect } from "./scene.js";

export const KIND_AIR = "air";
export function voxeliser(s) {
  const { extent: E, cell, dz, prof } = s.grid;
  const nx = Math.round(2 * E / cell), ny = nx, nzs = Math.round(prof / dz);
  const arbres = s.arbres.map((a) => geomArbre(a, s)), arbustes = s.arbustes.map(geomArbuste);
  const Htop = Math.max(1, ...arbres.map((g) => g.H), ...arbustes.map((g) => g.H), ...Object.values(SURFACES).map((x) => (x.strate ? x.strate.H : 0)));
  const dza = cell, nza = Math.ceil(Htop / dza) + 1, nz = nzs + nza, N = nx * ny * nz;
  const mats = [{ id: "air", kind: KIND_AIR, label: "Air", col: null }], mIdx = { air: 0 };
  const m = (id, kind, label, col) => { const key = kind + ":" + id; if (mIdx[key] == null) { mIdx[key] = mats.length; mats.push({ id, kind, label, col }); } return mIdx[key]; };
  const mSol = (id) => { const p = SOLS[id]; return m(id, p.kind, p.label, p.col); };
  const mat = new Uint16Array(N), da = new Float32Array(N), lad = new Float32Array(N), own = new Int16Array(N).fill(-1);
  const idx = (i, j, k) => (k * ny + j) * nx + i;
  const xc = (i) => -E + (i + 0.5) * cell;
  const zc = (k) => k < nzs ? -prof + (k + 0.5) * dz : (k - nzs + 0.5) * dza, dzk = (k) => (k < nzs ? dz : dza);
  const profil = (PROFILS[s.profil] || PROFILS.remblai_limon).couches;
  const surfCol = new Array(nx * ny);   // type de surface de chaque colonne (j * nx + i)
  /* ---- sous-sol ---- */
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = xc(i), y = xc(j), sid = SURFACES[s.cells[`${i}_${j}`]] ? s.cells[`${i}_${j}`] : (SURFACES[s.bg] ? s.bg : "enrobe"), surf = SURFACES[sid];
    surfCol[j * nx + i] = sid;
    const f = s.fosses.find((r) => inRect(r, x, y));
    const comp = s.compactions.filter((r) => inRect(r, x, y));
    // pile de couches de cette colonne, depuis la surface
    let pile;
    if (f) {
      const c0 = surf.couches[0]; pile = [];
      if (c0 && SOLS[c0.m].kind === "surface") pile.push(c0);
      pile.push({ m: SUBSTRATS.includes(f.substrat) ? f.substrat : "substrat_fosse", ep: Math.max(0, f.prof - (pile[0] ? pile[0].ep : 0)) });
      pile.push(...profilSous(profil, f.prof));
    } else pile = [...surf.couches, ...profilSous(profil, surf.couches.reduce((a, c) => a + c.ep, 0))];
    for (let k = 0; k < nzs; k++) {
      const d = -zc(k); let acc = 0, c = pile[pile.length - 1];
      for (const q of pile) { acc += q.ep; if (d < acc) { c = q; break; } }
      const p = SOLS[c.m], v = idx(i, j, k);
      mat[v] = mSol(c.m); da[v] = p.da || 0;
      if (p.kind !== "surface") for (const r of comp) if (d >= r.z1 && d <= r.z2) da[v] = Math.max(da[v], r.da);
    }
    // strate herbacée / arbustive basse portée par la surface
    if (surf.strate && surf.strate.H >= dza * 0.5) {
      const kmax = Math.round(surf.strate.H / dza), mm = m(surf.strate.type, "strate", surf.strate.type === "herbacee" ? "Strate herbacée" : "Strate arbustive basse", surf.col);
      for (let k = nzs; k < nzs + kmax && k < nz; k++) { const v = idx(i, j, k); mat[v] = mm; lad[v] = surf.strate.lai / surf.strate.H; }
    }
  }
  /* ---- arbres : houppier selon le port de l'essence, LAD uniforme répartissant le LAI ---- */
  const mFeu = m("feuillage", "feuillage", "Feuillage", "#3f8f4a"), mTronc = m("tronc", "tronc", "Tronc / charpentières", "#7a5a3c"), mArbu = m("arbuste", "arbuste", "Arbuste", "#5f9e55");
  arbres.forEach((g, t) => {
    const a = s.arbres[t], hc = Math.max(0.1, g.H - g.fut), cells = [];
    for (let k = nzs; k < nz; k++) {
      const z = zc(k); if (z < g.fut || z > g.H) continue;
      const r = g.rc * enveloppe(g.ess.port, (z - g.fut) / hc); if (r <= 0) continue;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (Math.hypot(xc(i) - a.x, xc(j) - a.y) <= Math.max(r, cell * 0.5)) cells.push(idx(i, j, k));
    }
    const vol = cells.length * cell * cell * dza, ladV = vol > 0 ? g.ess.lai * Math.PI * g.rc * g.rc / vol : 0;
    for (const v of cells) { if (mat[v] && own[v] >= 0 && lad[v] > 0) { lad[v] += ladV; continue; } mat[v] = mFeu; lad[v] += ladV; own[v] = t; }
    // tronc (et départ des charpentières dans le bas du houppier)
    const it = Math.floor((a.x + E) / cell), jt = Math.floor((a.y + E) / cell);
    if (it >= 0 && it < nx && jt >= 0 && jt < ny) for (let k = nzs; k < nz && zc(k) < g.fut + 0.4 * hc; k++) { const v = idx(it, jt, k); mat[v] = mTronc; own[v] = t; }
  });
  arbustes.forEach((g, b) => {
    const a = s.arbustes[b];
    for (let k = nzs; k < nz; k++) { const z = zc(k); if (z > g.H) break; const e = 1 - Math.pow((z - g.H / 2) / (g.H / 2), 2); if (e <= 0) continue; const r = g.rc * Math.sqrt(e);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (Math.hypot(xc(i) - a.x, xc(j) - a.y) <= Math.max(r, cell * 0.5)) { const v = idx(i, j, k); if (mat[v] && mats[mat[v]].kind !== "strate") continue; mat[v] = mArbu; lad[v] = 3 / Math.max(0.3, g.H); own[v] = 1000 + b; } }
  });
  return { nx, ny, nz, nzs, cell, dz, dza, E, prof, mat, da, lad, own, mats, surfCol, idx, xc, zc, dzk, arbres, arbustes };
}
/* couches du profil en place situées sous la profondeur d0 */
function profilSous(profil, d0) {
  const out = []; let acc = 0;
  for (const c of profil) { const top = acc, bot = acc + c.ep; acc = bot; if (bot <= d0) continue; out.push({ m: c.m, ep: bot - Math.max(top, d0) }); }
  return out;
}

/* Bilans géométriques par arbre :
   - volume de sol prospectable (m³) : voxels de sol (hors structure et surface) non compactés au-delà du seuil racinaire,
     dans la fosse de l'arbre s'il est planté en fosse, sinon dans un cylindre de rayon = rayon du houppier, jusqu'à 1,5 m ;
   - volume compacté au-delà du seuil dans la même zone ; surface foliaire totale (m²). */
export function bilanArbres(s, vx) {
  const { nx, ny, nzs, cell, dz, dza, mat, da, lad, own, mats, idx, xc, zc } = vx, vs = cell * cell * dz, va = cell * cell * dza;
  return s.arbres.map((a, t) => {
    const g = vx.arbres[t], f = s.fosses.find((r) => inRect(r, a.x, a.y));
    let utile = 0, compact = 0, surfF = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = xc(i), y = xc(j), dedans = f ? inRect(f, x, y) : Math.hypot(x - a.x, y - a.y) <= g.rc; if (!dedans) continue;
      for (let k = 0; k < nzs; k++) {
        const d = -zc(k); if (d > (f ? f.prof : 1.5)) continue;
        const v = idx(i, j, k), mm = mats[mat[v]]; if (mm.kind !== "sol") continue;
        if (da[v] > SOLS[mm.id].daRac) compact += vs; else utile += vs;
      }
    }
    for (let v = 0; v < own.length; v++) if (own[v] === t) surfF += lad[v] * va;
    return { utile, compact, surfF, fosse: !!f };
  });
}

/* ICS PROVISOIRE À PARTIR DU VOLUME DE SOL (à titre indicatif, en attendant le bilan hydrique de l'étape 2).
   Volume recommandé : 0,6 m³ de sol par m² de projection du houppier ADULTE de l'essence, borné à [10 ; 60] m³.
   ICS = 0,3 + 0,6 × min(1, volume prospectable / volume recommandé) : de 0,3 (pas de sol utile) à 0,9 (volume atteint).
   Le volume prospectable est mesuré sur la scène plantée (sans projection), compaction comprise. */
export const VOL_PAR_M2_HOUPPIER = 0.6;
export const volumeRecommande = (ess) => Math.max(10, Math.min(60, VOL_PAR_M2_HOUPPIER * Math.PI * (ess.Dh / 2) ** 2));
export const icsDepuisVolume = (utile, ess) => 0.3 + 0.6 * Math.min(1, utile / volumeRecommande(ess));
/* Scène prête à dessiner : l'ICS des arbres en mode « volume » est remplacé par l'ICS provisoire.
   Renvoie { scene, ics: [{ ics, utile, vrec } | null par arbre] }. */
export function appliquerIcsVolume(s) {
  if (!s.arbres.some((a) => a.icsMode === "volume")) return { scene: s, ics: s.arbres.map(() => null) };
  const s0 = { ...s, arbres: s.arbres.map((a) => ({ ...a, projection: 0 })) }, b = bilanArbres(s0, voxeliser(s0));
  const ics = s.arbres.map((a, t) => { const ess = geomArbre(a, s).ess; return { ics: icsDepuisVolume(b[t].utile, ess), utile: b[t].utile, vrec: volumeRecommande(ess) }; });
  return { scene: { ...s, arbres: s.arbres.map((a, t) => (a.icsMode === "volume" ? { ...a, ICS: ics[t].ics } : a)) }, ics };
}
