// Vérification d'OMAG sur le document source : LabAgf 2015, tableau 11 (chêne à gros fruits, parcelle de référence,
// paillis plastique : Ta = 4 ans). L'ICS de la parcelle n'est pas publié : 0,80 est la valeur qui reproduit le mieux le tableau.
import test from "node:test";
import assert from "node:assert/strict";
import { projectionOMAG } from "../../src/physique/omag.js";

const CHG = { omag: { Dmax: 122, Hmax: 30, Ch: 52, Cd: 0.64, As: 300, Amax: 400, Td: 0.98 } };
const TAB11 = { 10: [4.06, 3.85], 30: [12.81, 18.86], 50: [17.58, 37.06], 100: [24.26, 73.85] };   // an : [H m, DHP cm]
test("OMAG reproduit le tableau 11 du document LabAgf (chêne à gros fruits)", () => {
  const p = projectionOMAG(CHG, { H0: 0.65, D0: 0, Am: 3, ICS: 0.8, Rd: 1.95, Rh: 1.4, Ta: 4 });
  for (const [an, [H, D]] of Object.entries(TAB11)) {
    const y = p.annees[an - 1];
    assert.ok(Math.abs(y.H - H) < 0.6, `H à ${an} ans : ${y.H.toFixed(2)} contre ${H}`);
    assert.ok(Math.abs(y.D - D) < 5, `DHP à ${an} ans : ${y.D.toFixed(1)} contre ${D}`);
  }
});
