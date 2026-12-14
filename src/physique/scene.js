/* ============================================================
   SCÈNE : description d'un projet (surface, sous-sol, végétaux)
   ============================================================
   Repère : x vers l'est, y vers le nord, z vers le haut, origine au centre de la scène et au niveau du sol fini.
   Les positions sont en mètres. La grille de surface a une maille « cell » (aussi l'épaisseur des tranches d'air) ;
   le sous-sol est découpé en tranches d'épaisseur « dz » jusqu'à « prof ». */
import { essence } from "./essences.js";
import { agePlantation, projectionOMAG } from "./omag.js";
import { diametreHouppier, dimensionsArbre, dimensionsArbuste, forceTige } from "./pepiniere.js";
import { ratiosArbre } from "./ratios.js";

export function sceneVide() {
  return {
    format: "outil-vegetation-scene", version: 1,
    grid: { extent: 8, cell: 0.5, dz: 0.1, prof: 2.0 },
    profil: "remblai_limon", bg: "enrobe", cells: {},
    croissance: { ratio: "ville" },
    sol: { reference: "bruand25", manuel: {} },   // rétention en eau des sols (retention.js)
    fosses: [], compactions: [], arbres: [], arbustes: [],
  };
}
/* Scène d'exemple : un arbre d'alignement 16/18 dans une fosse de 3 × 3 m sous trottoir enrobé, entourage paillé, pied compacté par le chantier. */
export function sceneExemple() {
  const s = sceneVide();
  s.fosses.push({ x1: -1.5, y1: -1.5, x2: 1.5, y2: 1.5, prof: 1.25, substrat: "substrat_fosse" });
  paintRect(s, -1, -1, 1, 1, "paill_org");
  paintRect(s, -8, 3, 8, 8, "gazon");
  s.compactions.push({ x1: 1.5, y1: -4, x2: 8, y2: -1.5, z1: 0, z2: 0.75, da: 1.85 });
  s.arbres.push({ x: 0, y: 0, essence: "tilleul_c", mode: "tige", force: "16/18", projection: 0, ICS: 0.7, icsMode: "volume" });
  s.arbres.push({ x: -5, y: 5.5, essence: "erable_ch", mode: "existant", H: 9, fut: 2.5, Dh: 7, circ: 110 });
  s.arbustes.push({ x: 4, y: 5, mode: "conteneur", classe: "100/125" }, { x: 5.5, y: 4.5, mode: "conteneur", classe: "80/100" });
  return s;
}
export const cellKey = (s, x, y) => { const E = s.grid.extent, c = s.grid.cell; return `${Math.floor((x + E) / c)}_${Math.floor((y + E) / c)}`; };
export const cellCenter = (s, key) => { const [i, j] = key.split("_").map(Number), E = s.grid.extent, c = s.grid.cell; return [-E + (i + 0.5) * c, -E + (j + 0.5) * c]; };
export function paintRect(s, x1, y1, x2, y2, surf) {
  const c = s.grid.cell, E = s.grid.extent;
  for (let x = Math.min(x1, x2) + c / 2; x < Math.max(x1, x2); x += c) for (let y = Math.min(y1, y2) + c / 2; y < Math.max(y1, y2); y += c) {
    if (Math.abs(x) > E || Math.abs(y) > E) continue;
    const k = cellKey(s, x, y); if (surf === s.bg) delete s.cells[k]; else s.cells[k] = surf;
  }
}
export const surfaceAt = (s, x, y) => s.cells[cellKey(s, x, y)] || s.bg;
export const inRect = (r, x, y) => x >= Math.min(r.x1, r.x2) && x <= Math.max(r.x1, r.x2) && y >= Math.min(r.y1, r.y2) && y <= Math.max(r.y1, r.y2);
export const fosseAt = (s, x, y) => s.fosses.findIndex((f) => inRect(f, x, y));

/* Géométrie d'un arbre à la date affichée : dimensions à la plantation (standards pépinières ou relevé),
   puis, si « projection » > 0 an, croissance projetée par OMAG (ratio des arbres isolés selon l'hypothèse de la scène). */
export function geomArbre(a, s) {
  const ess = essence(a.essence), d0 = dimensionsArbre(a, ess);
  const n = Math.round(a.projection || 0);
  if (n <= 0 || a.mode === "existant") return { ...d0, ess, age: null };
  const circMax = a.mode === "tige" ? forceTige(a.force).cmax : 12;
  const Am = agePlantation(circMax), D0 = d0.dhp || circMax / Math.PI;
  const ICS = a.ICS != null ? a.ICS : 0.7, R = ratiosArbre(s && s.croissance ? s.croissance.ratio : "ville", ICS);
  const pr = projectionOMAG(ess, { H0: d0.H, D0, Am, ICS, Rd: R.Rd, Rh: R.Rh });
  const y = pr.annees[Math.min(n, pr.annees.length) - 1];
  const H = Math.max(d0.H, y.H);
  return { ...d0, H, dhp: y.D, rc: Math.max(d0.rc, diametreHouppier(ess, H) / 2), fut: Math.min(d0.fut + 0.1 * n, Math.max(d0.fut, 0.35 * H)), ess, age: Am + n, Pd: pr.Pd, Ph: pr.Ph };
}
export const geomArbuste = (b) => dimensionsArbuste(b);

/* Scène à l'année « y » après l'état saisi : chaque arbre est projeté de y années de plus (OMAG), ses racines aussi.
   Sert à la simulation pluriannuelle du bilan hydrique (même année météo répétée, sans rétroaction du stress). */
export function sceneAnnee(s, y) {
  return { ...s, arbres: s.arbres.map((a) => ({ ...a, projection: Math.round(a.projection || 0) + y })) };
}
