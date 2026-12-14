/* ============================================================
   RÉTENTION EN EAU DES SOLS : CAPACITÉ AU CHAMP, POINT DE FLÉTRISSEMENT, RÉSERVE UTILE
   ============================================================
   Trois sources possibles, au choix dans l'outil (scene.sol.reference) :
   - « carsel »   : courbes van Genuchten moyennes par texture (Carsel et Parrish 1988, sols des États-Unis),
                    CC = θ(−33 kPa), PF = θ(−1,5 MPa) ;
   - « bruand25 » : classes de pédotransfert de Bruand, Duval et Cousin (2004), sols de France (base SOLHYDRO),
                    par texture (triangle de l'Aisne) et densité apparente : CC = θ à pF 2,5 (−33 kPa),
                    PF = θ à pF 4,2 (−1,5 MPa) ;
   - « bruand20 » : même source, CC = θ à pF 2,0 (−10 kPa), plus proche de la capacité au champ mesurée au
                    champ dans les sols sableux et limoneux.
   Toute référence peut être remplacée, matériau par matériau, par des valeurs saisies (rapport de sol) :
   scene.sol.manuel[id] = { cc, pf } en m³/m³ du matériau en place (pierres comprises).
   Les courbes van Genuchten utilisées par le bilan sont alors recalées (α et n) pour passer exactement par
   CC et PF ; θs et θr restent ceux de la texture. */

export const REFERENCES_SOL = {
  carsel:   { label: "Carsel et Parrish 1988 (moyennes USDA)", psiCC: -0.033 },
  bruand25: { label: "Bruand 2004, CC à pF 2,5 (sols de France)", psiCC: -0.033 },
  bruand20: { label: "Bruand 2004, CC à pF 2,0 (sols de France)", psiCC: -0.010 },
};
export const REF_SOL_DEFAUT = "bruand25";

/* Bruand, Duval et Cousin (2004), Étude et Gestion des Sols 11(3), tableau 3 : teneurs en eau volumiques
   (cm³/cm³) par classe de texture du triangle de l'Aisne et densité apparente du matériau.
   [da, θ à pF 2,0, θ à pF 2,5, θ à pF 4,2]. « A » : horizons de surface ; « B » : horizons E, B, C. */
export const BRUAND_2004 = {
  A: {
    ALO: [[1.1, .397, .365, .267], [1.3, .389, .356, .258]],
    AL: [[1.3, .336, .308, .195], [1.5, .345, .322, .204]],
    AS: [[1.3, .369, .332, .211]],
    LA: [[1.3, .310, .289, .146], [1.5, .336, .310, .160]],
    LAS: [[1.3, .327, .296, .155], [1.5, .315, .295, .149]],
    LSA: [[1.5, .281, .258, .133]],
    LM: [[1.3, .330, .271, .104], [1.5, .326, .287, .108]],
    LMS: [[1.3, .325, .288, .143], [1.5, .300, .272, .108]],
    LS: [[1.7, .274, .255, .102]],
    SA: [[1.7, .267, .235, .134]],
    SL: [[1.5, .241, .203, .113], [1.7, .230, .181, .081]],
    S: [[1.3, .133, .108, .060], [1.5, .102, .082, .053]],
  },
  B: {
    ALO: [[1.25, .496, .464, .347], [1.35, .418, .392, .314], [1.45, .398, .376, .286], [1.55, .377, .360, .283], [1.65, .328, .315, .259]],
    AL: [[1.35, .352, .322, .226], [1.45, .345, .323, .225], [1.55, .339, .313, .228], [1.65, .335, .315, .231]],
    AS: [[1.55, .341, .314, .231], [1.65, .299, .276, .198], [1.75, .283, .263, .198]],
    A: [[1.65, .337, .315, .230], [1.75, .307, .289, .220]],
    LA: [[1.45, .319, .286, .164], [1.55, .325, .287, .168]],
    LAS: [[1.55, .311, .269, .167], [1.65, .301, .272, .152]],
    LSA: [[1.55, .271, .237, .163], [1.65, .251, .208, .128]],
    LM: [[1.55, .344, .297, .108]],
    LMS: [[1.55, .312, .252, .130]],
    SA: [[1.65, .238, .203, .131]],
    SL: [[1.55, .202, .156, .061]],
    S: [[1.65, .129, .093, .038]],
  },
};
export const CLASSES_AISNE = { ALO: "Argile lourde", AL: "Argile limoneuse", AS: "Argile sableuse", A: "Argile", LA: "Limon argileux", LAS: "Limon argilo-sableux", LSA: "Limon sablo-argileux", LM: "Limon moyen", LMS: "Limon moyen sableux", LS: "Limon sableux", SA: "Sable argileux", SL: "Sable limoneux", S: "Sable" };

/* Teneurs de la terre fine (CC, PF) d'une classe à la densité da : interpolation linéaire entre les
   densités du tableau, bornée aux densités extrêmes (pas d'extrapolation). */
export function bruandCCPF(classe, hz, da, pf2) {
  const t = (BRUAND_2004[hz] || {})[classe] || BRUAND_2004.A[classe] || BRUAND_2004.B[classe]; if (!t) return null;
  const c = pf2 ? 1 : 2, pick = (r) => ({ cc: r[c], pf: r[3] });
  if (da <= t[0][0]) return pick(t[0]); if (da >= t[t.length - 1][0]) return pick(t[t.length - 1]);
  for (let i = 1; i < t.length; i++) if (da <= t[i][0]) { const a = t[i - 1], b = t[i], w = (da - a[0]) / (b[0] - a[0]); return { cc: a[c] + w * (b[c] - a[c]), pf: a[3] + w * (b[3] - a[3]) }; }
  return pick(t[t.length - 1]);
}

/* Recalage van Genuchten : θr et θs fixés (terre fine), on cherche n (puis α) tels que θ(hcc) = cc et
   θ(hpf) = pf. Pour n donné, α découle de cc ; on ajuste n par dichotomie sur l'écart à pf. */
export function recalerVG(tr, ts, cc, pf, hcc, hpf) {
  const trE = Math.min(tr, 0.6 * pf), tsE = Math.max(ts, cc + 0.03);
  const Scc = (cc - trE) / (tsE - trE), Spf = (pf - trE) / (tsE - trE);
  const alphaDe = (n) => { const m = 1 - 1 / n; return Math.pow(Math.pow(Scc, -1 / m) - 1, 1 / n) / hcc; };
  const SpfDe = (n) => { const m = 1 - 1 / n, a = alphaDe(n); return Math.pow(1 + Math.pow(a * hpf, n), -m); };
  let lo = 1.02, hi = 8;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (SpfDe(mid) > Spf) lo = mid; else hi = mid; }
  const n = (lo + hi) / 2;
  return { tr: trE, ts: tsE, a: alphaDe(n), n };
}
