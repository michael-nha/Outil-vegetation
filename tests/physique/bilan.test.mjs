import test from "node:test";
import assert from "node:assert/strict";
import { sceneExemple, geomArbre, paintRect } from "../../src/physique/scene.js";
import { voxeliser } from "../../src/physique/voxels.js";
import { meteoIntegree, et0Horaire } from "../../src/physique/climat.js";
import { simulerSaison, plc, psi12 } from "../../src/physique/bilan.js";
import { paramsHydro, theta, psiDeTheta, conductivite, thetaCC, thetaPF } from "../../src/physique/hydro_sol.js";
import { racinesArbre } from "../../src/physique/racines.js";
import { RATIOS, ratiosArbre } from "../../src/physique/ratios.js";
import { MODELES } from "../../src/physique/modeles.js";

const met = meteoIntegree();
const juillet = { debut: { m: 6, d: 15 }, fin: { m: 7, d: 31 } };

test("météo intégrée : 8760 h, pluie et ETP de référence plausibles pour Paris", () => {
  assert.equal(met.h.length, 8760);
  const P = met.h.reduce((s, x) => s + x.P, 0), et0 = met.h.reduce((s, x) => s + et0Horaire(x, 78), 0);
  assert.ok(P > 400 && P < 900, "pluie " + P); assert.ok(et0 > 550 && et0 < 1000, "ET0 " + et0);
});
test("van Genuchten : θ(ψ) et ψ(θ) réciproques, K croît avec θ, la compaction réduit Ks", () => {
  for (const id of ["limon", "sable", "argile", "terre_veg", "terre_pierre"]) {
    const p = paramsHydro(id);
    for (const ps of [-0.01, -0.1, -1]) assert.ok(Math.abs(psiDeTheta(p, theta(p, ps)) - ps) < 0.01 * Math.abs(ps) + 1e-4, id);
    assert.ok(thetaCC(p) > thetaPF(p)); assert.ok(conductivite(p, thetaCC(p)) > conductivite(p, thetaPF(p)));
  }
  assert.ok(paramsHydro("limon", 1.8).ks < paramsHydro("limon").ks / 5);
  assert.ok(paramsHydro("terre_pierre").ts < paramsHydro("terre_veg").ts / 2);
});
test("cavitation : 50 % à P50, fermeture stomatique avant P50", () => {
  assert.ok(Math.abs(plc(-3, -3, 60) - 0.5) < 1e-9); assert.ok(psi12(-3, 60) > -3);
});
test("racines : une paroi étanche ou une compaction réduit le sol colonisé", () => {
  const s = sceneExemple(); s.arbres[0].projection = 8; const vx = voxeliser(s), r0 = racinesArbre(s, vx, 0);
  const s2 = sceneExemple(); s2.arbres[0].projection = 8; s2.fosses[0].paroi = true; const r1 = racinesArbre(s2, voxeliser(s2), 0);
  const s3 = sceneExemple(); s3.arbres[0].projection = 8; s3.compactions.push({ x1: -1.5, y1: -1.5, x2: 1.5, y2: 1.5, z1: 0.3, z2: 2, da: 1.9 }); const r2 = racinesArbre(s3, voxeliser(s3), 0);
  assert.ok(r1.colonise < r0.colonise, `paroi ${r1.colonise} < ${r0.colonise}`); assert.ok(r1.confinement > r0.confinement);
  assert.ok(r2.colonise < r0.colonise, `compaction ${r2.colonise} < ${r0.colonise}`);
});
test("bilan : conservation de l'eau et ETR ≤ ETP", () => {
  const s = sceneExemple(), r = simulerSaison(s, voxeliser(s), met, juillet), b = r.bil;
  const ecart = b.infiltration - b.drainage - b.evaporation - b.strate - b.transpiration - b.arbustes - (b.stockFin - b.stockDebut);
  assert.ok(Math.abs(ecart) < 1e-6, "écart " + ecart);
  for (const a of r.arbres) { assert.ok(a.cumul.ETR <= a.cumul.ETP + 1e-9); assert.ok(a.cumul.ratio >= 0 && a.cumul.ratio <= 1); }
  assert.ok(r.arbustes.length > 0 && b.arbustes > 0, "les arbustes isolés transpirent");
  for (const a of r.arbustes) assert.ok(a.cumul.ratio >= 0 && a.cumul.ratio <= 1 + 1e-9);
});
test("bilan : un impluvium et l'arrosage améliorent ETR/ETP de l'arbre planté", () => {
  const s = sceneExemple(), r0 = simulerSaison(s, voxeliser(s), met, juillet);
  const s1 = sceneExemple(); s1.fosses[0].impluvium = 40; const r1 = simulerSaison(s1, voxeliser(s1), met, { ...juillet, arrosage: 100 });
  assert.ok(r1.arbres[0].cumul.ratio > r0.arbres[0].cumul.ratio, `${r1.arbres[0].cumul.ratio} > ${r0.arbres[0].cumul.ratio}`);
  assert.ok(r1.bil.impluvium > 0 && r1.bil.arrosage > 0);
});
test("Coolveg (comportement) : en été sec, la strate basse est plus limitée que l'arbre établi", () => {
  const s = sceneExemple(), r = simulerSaison(s, voxeliser(s), met, { debut: { m: 5, d: 1 }, fin: { m: 6, d: 30 } });
  assert.ok(r.strate.ratio < r.arbres[1].cumul.ratio, `strate ${r.strate.ratio} < arbre ${r.arbres[1].cumul.ratio}`);
});
test("ratios des arbres isolés : chaque option a son infobulle et augmente ou garde la croissance", () => {
  for (const k in RATIOS) { assert.ok(MODELES["ratio_" + k], k); const R = ratiosArbre(k, 0.7); assert.ok(R.Rd >= 1 && R.Rh >= 1); }
  const a = { essence: "tilleul_c", mode: "tige", force: "16/18", ICS: 0.7, projection: 20 };
  assert.ok(geomArbre(a, { croissance: { ratio: "itree" } }).dhp > geomArbre(a, { croissance: { ratio: "ville" } }).dhp);
});
test("rétention : courbe recalée sur CC et PF, références françaises plus réalistes, saisie prise en compte", async () => {
  const { recalerVG, REFERENCES_SOL } = await import("../../src/physique/retention.js");
  const { retentionMateriau } = await import("../../src/physique/hydro_sol.js");
  const f = recalerVG(0.078, 0.43, 0.30, 0.15, 0.033 * 102, 1.5 * 102), pp = { ...f, m: 1 - 1 / f.n };
  assert.ok(Math.abs(theta(pp, -0.033) - 0.30) < 1e-4 && Math.abs(theta(pp, -1.5) - 0.15) < 1e-4);
  for (const k in REFERENCES_SOL) assert.ok(MODELES["ret_" + k], k);
  assert.ok(MODELES.ret_manuel);
  const ru = (r) => retentionMateriau("terre_veg", { reference: r }).ru;
  assert.ok(ru("carsel") < ru("bruand25") && ru("bruand25") < ru("bruand20"));
  assert.ok(ru("bruand25") > 120 && ru("bruand25") < 180, "RU terre végétale " + ru("bruand25"));
  assert.ok(retentionMateriau("sable", { reference: "bruand25" }).ru > 30);
  const man = retentionMateriau("terre_pierre", { reference: "bruand25", manuel: { terre_pierre: { cc: 0.15, pf: 0.05 } } });
  assert.ok(Math.abs(man.ru - 100) < 0.5 && man.source === "manuel");
  // une réserve plus forte saisie pour le substrat améliore ETR/ETP de l'arbre planté
  const s0 = sceneExemple(), r0 = simulerSaison(s0, voxeliser(s0), met, juillet);
  const s1 = sceneExemple(); s1.sol = { reference: "bruand25", manuel: { substrat_fosse: { cc: 0.40, pf: 0.10 } } };
  const r1 = simulerSaison(s1, voxeliser(s1), met, juillet);
  assert.ok(r1.arbres[0].cumul.ratio > r0.arbres[0].cumul.ratio, `${r1.arbres[0].cumul.ratio} > ${r0.arbres[0].cumul.ratio}`);
});
test("partage de l'eau : simultané, sans priorité liée à l'ordre des arbres", () => {
  // deux arbres identiques dans une même fosse : mêmes ETR quel que soit leur ordre dans la liste
  const fab = (inv) => { const s = sceneExemple(); s.arbres = [{ x: -1.25, y: 0.25, essence: "tilleul_c", mode: "tige", force: "16/18", projection: 3, ICS: 0.7 }, { x: 1.25, y: 0.25, essence: "tilleul_c", mode: "tige", force: "16/18", projection: 3, ICS: 0.7 }]; s.arbustes = []; if (inv) s.arbres.reverse(); return s; };
  const r = simulerSaison(fab(false), voxeliser(fab(false)), met, juillet), q = simulerSaison(fab(true), voxeliser(fab(true)), met, juillet);
  const e = (x) => x.arbres.map((a) => a.cumul.ETR);
  assert.ok(r.arbres[0].racines.colonise > 0 && geomArbre(fab(false).arbres[0], fab(false)).rc < 1.25, "racines qui se croisent, houppiers séparés");
  assert.ok(Math.abs(e(r)[0] - e(q)[1]) < 1e-6 * Math.max(1, e(r)[0]) && Math.abs(e(r)[1] - e(q)[0]) < 1e-6 * Math.max(1, e(r)[1]), `${e(r)} / ${e(q)}`);
});
test("partage de l'eau : un gazon sous l'arbre lui prend de l'eau en surface", async () => {
  const { SURFACES } = await import("../../src/physique/sols.js");
  const s = sceneExemple(); s.arbustes = []; s.arbres = [s.arbres[1]]; const a = s.arbres[0];
  paintRect(s, a.x - 3, a.y - 3, a.x + 3, a.y + 3, "gazon");
  const Kc = SURFACES.gazon.strate.Kc;
  SURFACES.gazon.strate.Kc = 0; const r0 = simulerSaison(s, voxeliser(s), met, juillet);   // gazon qui ne transpire pas
  SURFACES.gazon.strate.Kc = Kc; const r1 = simulerSaison(s, voxeliser(s), met, juillet);
  assert.ok(r1.arbres[0].cumul.ETR < r0.arbres[0].cumul.ETR, `${r1.arbres[0].cumul.ETR} < ${r0.arbres[0].cumul.ETR}`);
});
test("température des feuilles : plus chaude quand la transpiration baisse, proche de l'air la nuit", async () => {
  const { temperatureFeuille } = await import("../../src/physique/feuille.js");
  const ouverte = temperatureFeuille(30, 40, 900, 2, 0.05, 0.005), fermee = temperatureFeuille(30, 40, 900, 2, 0.05, 0);
  assert.ok(fermee > ouverte && fermee - 30 > 2 && fermee - 30 < 12, `${fermee} > ${ouverte}`);
  assert.ok(temperatureFeuille(30, 40, 900, 2, 0.15, 0) > fermee, "grande feuille plus chaude");
  const nuit = temperatureFeuille(18, 80, 0, 1, 0.05, 0); assert.ok(nuit < 18 && nuit > 14);
  const s = sceneExemple(), r = simulerSaison(s, voxeliser(s), met, juillet);
  for (const a of r.arbres) assert.ok(a.cumul.TfMax > 25 && a.cumul.TfMax < 55, "Tf max " + a.cumul.TfMax);
});
