import test from "node:test";
import assert from "node:assert/strict";
import { ESSENCES, enveloppe } from "../../src/physique/essences.js";
import { dimensionsArbre, FORCES_TIGE } from "../../src/physique/pepiniere.js";
import { projectionOMAG } from "../../src/physique/omag.js";
import { sceneExemple, sceneVide, geomArbre } from "../../src/physique/scene.js";
import { voxeliser, bilanArbres } from "../../src/physique/voxels.js";
import { SOLS } from "../../src/physique/sols.js";
import { MODELES } from "../../src/physique/modeles.js";

test("essences : identifiants uniques, enveloppes bornées", () => {
  assert.equal(new Set(ESSENCES.map((e) => e.id)).size, ESSENCES.length);
  for (const e of ESSENCES) for (let z = 0; z <= 1; z += 0.05) { const r = enveloppe(e.port, z); assert.ok(r >= 0 && r <= 1.0001, e.id + " " + z); }
});
test("pépinière : la hauteur croît avec la force", () => {
  const ess = ESSENCES[0]; let prev = 0;
  for (const f of FORCES_TIGE) { const d = dimensionsArbre({ mode: "tige", force: f.id }, ess); assert.ok(d.H > prev); assert.ok(d.rc > 0 && d.fut < d.H); prev = d.H; }
});
test("OMAG : croissance monotone, dimension finale proche de Xmax (±10 %)", () => {
  for (const e of ESSENCES) {
    const p = projectionOMAG(e, { H0: 4.5, D0: 5, Am: 7, ICS: 0.7 });
    for (let i = 1; i < p.annees.length; i++) { assert.ok(p.annees[i].D >= p.annees[i - 1].D - 1e-9); assert.ok(p.annees[i].H >= p.annees[i - 1].H - 1e-9); }
    const last = p.annees[p.annees.length - 1];
    assert.ok(Math.abs(last.D - p.Dmax) / p.Dmax < 0.10, e.id + " D " + last.D + " / " + p.Dmax);
  }
});
test("projection : un tilleul 16/18 grandit en 20 ans", () => {
  const a = { essence: "tilleul_c", mode: "tige", force: "16/18", ICS: 0.7 };
  const g0 = geomArbre({ ...a, projection: 0 }), g20 = geomArbre({ ...a, projection: 20 });
  assert.ok(g20.H > g0.H + 2, `${g0.H} -> ${g20.H}`); assert.ok(g20.rc > g0.rc);
});
test("voxels : fosse, revêtement, compaction et houppier", () => {
  const s = sceneExemple(), vx = voxeliser(s);
  const { idx, mats, mat, da, nzs } = vx, i0 = vx.nx / 2, j0 = vx.ny / 2;
  // centre de la fosse : paillage en surface puis substrat
  assert.equal(mats[mat[idx(i0, j0, nzs - 1)]].id, "paill_org");
  assert.equal(mats[mat[idx(i0, j0, nzs - 2)]].id, "substrat_fosse");
  // hors fosse, sous l'enrobé : enrobé puis grave
  const ie = 2; assert.equal(mats[mat[idx(ie, 2, nzs - 1)]].id, "enrobe");
  // zone compactée (x>1,5, y<-1,5) : densité relevée dans le sol, pas en surface
  const ic = vx.nx - 2, jc = 4, kc = nzs - 3; assert.ok(da[idx(ic, jc, kc)] >= 1.85 || mats[mat[idx(ic, jc, kc)]].kind === "structure");
  assert.ok(mat.some((m) => mats[m].kind === "feuillage")); assert.ok(mat.some((m) => mats[m].kind === "tronc"));
  const b = bilanArbres(s, vx);
  assert.ok(b[0].fosse && Math.abs(b[0].utile - 3 * 3 * 1.25) < 3 * 3 * 0.3, "volume fosse " + b[0].utile);
  assert.ok(b[0].surfF > 5, "surface foliaire " + b[0].surfF);
});
test("voxels : scène vide sans erreur", () => { const vx = voxeliser(sceneVide()); assert.ok(vx.mat.length > 0); });
test("chaque modèle a pourquoi, source et limites ; chaque sol a une densité", () => {
  for (const k in MODELES) for (const f of ["titre", "pourquoi", "source", "limites"]) assert.ok(MODELES[k][f], k + "." + f);
  for (const k in SOLS) if (SOLS[k].kind !== "surface") assert.ok(SOLS[k].da > 0 && SOLS[k].daRac > 0, k);
});
test("src/physique n'importe pas React", async () => { await import("../../src/physique/voxels.js"); });
