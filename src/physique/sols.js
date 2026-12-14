/* ============================================================
   MATÉRIAUX DU SOL ET DES REVÊTEMENTS
   ============================================================
   Chaque matériau de sol porte :
   - une densité apparente « da » (g/cm³) de référence ; « daIdeal » et « daRac » : densités idéale et limitante
     pour l'enracinement (USDA-NRCS, Soil Quality Indicators : Bulk Density) ;
   - les paramètres de van Genuchten de la terre fine (θr « tr », θs « ts », α « a » en 1/m, n), valeurs moyennes
     par classe de texture de Carsel et Parrish (1988) ; « fines » : part du volume occupée par la terre fine
     (le reste, pierres ou graves, ne retient pas d'eau) ; « ks » : conductivité à saturation du matériau (mm/h).
   - « aisne », « hz » : classe de texture du triangle de l'Aisne et type d'horizon (A surface, B profond) pour
     les références françaises de rétention (Bruand et al. 2004, voir retention.js) ; « daFine » : densité de la
     terre fine pour les matériaux pierreux.
   Valeurs indicatives par texture, à caler sur des analyses de sol (saisie possible dans l'onglet Bilan hydrique). */

export const SOLS = {
  terre_veg:   { label: "Terre végétale",          col: "#6b4f2e", da: 1.30, tr: 0.078, ts: 0.43, a: 3.6, n: 1.56, fines: 1, daIdeal: 1.40, ks: 10,  daRac: 1.60, kind: "sol", aisne: "LAS", hz: "A" },
  terre_pierre:{ label: "Mélange terre-pierre",    col: "#7d6a55", da: 1.80, tr: 0.078, ts: 0.43, a: 3.6, n: 1.56, fines: 0.3, daIdeal: 1.90, ks: 60,  daRac: 2.10, kind: "sol", aisne: "LAS", hz: "A", daFine: 1.30 },
  stockholm:   { label: "Substrat type Stockholm (pierres + biochar)", col: "#4b4038", da: 1.60, tr: 0.078, ts: 0.50, a: 3.6, n: 1.56, fines: 0.3, daIdeal: 1.80, ks: 200, daRac: 2.10, kind: "sol", aisne: "LAS", hz: "A", daFine: 1.30 },
  substrat_fosse: { label: "Substrat de fosse (terre amendée)", col: "#5a4126", da: 1.25, tr: 0.078, ts: 0.46, a: 3.6, n: 1.56, fines: 1, daIdeal: 1.35, ks: 15, daRac: 1.60, kind: "sol", aisne: "LAS", hz: "A" },
  limon:       { label: "Limon",                   col: "#a08463", da: 1.40, tr: 0.067, ts: 0.45, a: 2.0, n: 1.41, fines: 1, daIdeal: 1.40, ks: 4.5,   daRac: 1.65, kind: "sol", aisne: "LM", hz: "B" },
  sable:       { label: "Sable",                   col: "#d8c38e", da: 1.55, tr: 0.045, ts: 0.43, a: 14.5, n: 2.68, fines: 1, daIdeal: 1.60, ks: 120, daRac: 1.80, kind: "sol", aisne: "S", hz: "B" },
  argile:      { label: "Argile",                  col: "#8a6a5a", da: 1.35, tr: 0.068, ts: 0.38, a: 0.8, n: 1.09, fines: 1, daIdeal: 1.10, ks: 0.2,   daRac: 1.47, kind: "sol", aisne: "A", hz: "B" },
  remblai:     { label: "Remblai urbain",          col: "#8d8577", da: 1.70, tr: 0.065, ts: 0.41, a: 7.5, n: 1.89, fines: 0.7, daIdeal: 1.50, ks: 10,  daRac: 1.75, kind: "sol", aisne: "LSA", hz: "B", daFine: 1.60 },
  // couches de structure (sous revêtement) : peu ou pas prospectables
  grave:       { label: "Grave non traitée (fondation)", col: "#9a9a92", da: 2.00, tr: 0.057, ts: 0.41, a: 12.4, n: 2.28, fines: 0.2, daIdeal: 1.80, ks: 100, daRac: 1.90, kind: "structure", aisne: "S", hz: "B", daFine: 1.65 },
  sable_pose:  { label: "Sable / lit de pose",     col: "#cdbb8e", da: 1.60, tr: 0.045, ts: 0.43, a: 14.5, n: 2.68, fines: 1, daIdeal: 1.60, ks: 100, daRac: 1.80, kind: "structure", aisne: "S", hz: "B" },
  // couches de surface
  enrobe:      { label: "Enrobé",                  col: "#3a3d42", kind: "surface", impermeable: true },
  beton:       { label: "Béton",                   col: "#a7a9ac", kind: "surface", impermeable: true },
  paves:       { label: "Pavés",                   col: "#8f8a86", kind: "surface" },
  dalles:      { label: "Dalles",                  col: "#b9b4ad", kind: "surface" },
  stabilise:   { label: "Stabilisé",               col: "#c9b48a", kind: "surface" },
  paill_org:   { label: "Paillage organique (BRF, écorces)", col: "#7a5230", kind: "surface" },
  paill_min:   { label: "Paillage minéral (gravillons)", col: "#b3aca2", kind: "surface" },
};

/* Types de surface peignables : couches depuis la surface (ep en m), coefficient de ruissellement « cr »
   (part de la pluie qui ruisselle, valeurs usuelles d'assainissement), coefficient d'évaporation du sol « ke »
   (part de l'ETP de référence évaporée par un sol humide sous ce revêtement : 1 sol nu, 0 enrobé) et strate
   végétale éventuelle (Kc : coefficient cultural FAO-56, prof : profondeur d'enracinement en m). */
export const SURFACES = {
  enrobe:     { label: "Enrobé",                     col: "#3a3d42", cr: 0.95, ke: 0, couches: [{ m: "enrobe", ep: 0.08 }, { m: "grave", ep: 0.35 }] },
  beton:      { label: "Béton",                      col: "#a7a9ac", cr: 0.95, ke: 0, couches: [{ m: "beton", ep: 0.15 }, { m: "grave", ep: 0.25 }] },
  paves:      { label: "Pavés joints sable",         col: "#8f8a86", cr: 0.70, ke: 0.15, couches: [{ m: "paves", ep: 0.10 }, { m: "sable_pose", ep: 0.05 }, { m: "grave", ep: 0.30 }] },
  paves_enh:  { label: "Pavés joints enherbés",      col: "#7f8f6a", cr: 0.45, ke: 0.3, couches: [{ m: "paves", ep: 0.10 }, { m: "terre_pierre", ep: 0.30 }] },
  dalles:     { label: "Dalles sur plots / lit de pose", col: "#b9b4ad", cr: 0.80, ke: 0.1, couches: [{ m: "dalles", ep: 0.08 }, { m: "sable_pose", ep: 0.05 }, { m: "grave", ep: 0.25 }] },
  stabilise:  { label: "Stabilisé",                  col: "#c9b48a", cr: 0.50, ke: 0.4, couches: [{ m: "stabilise", ep: 0.10 }, { m: "grave", ep: 0.20 }] },
  terre_nue:  { label: "Sol nu",                     col: "#6b4f2e", cr: 0.25, ke: 1.0, couches: [] },
  paill_org:  { label: "Paillage organique",         col: "#7a5230", cr: 0.05, ke: 0.25, couches: [{ m: "paill_org", ep: 0.08 }] },
  paill_min:  { label: "Paillage minéral",           col: "#b3aca2", cr: 0.10, ke: 0.35, couches: [{ m: "paill_min", ep: 0.06 }] },
  gazon:      { label: "Gazon",                      col: "#5c8f3a", cr: 0.20, ke: 0, strate: { type: "herbacee", H: 0.08, lai: 2.5, Kc: 0.8, prof: 0.3 }, couches: [{ m: "terre_veg", ep: 0.3 }] },
  prairie:    { label: "Prairie / couvre-sol",       col: "#7ea04a", cr: 0.15, ke: 0, strate: { type: "herbacee", H: 0.40, lai: 3.0, Kc: 0.9, prof: 0.5 }, couches: [{ m: "terre_veg", ep: 0.3 }] },
  massif:     { label: "Massif arbustif bas",        col: "#4e7a3a", cr: 0.10, ke: 0.1, strate: { type: "arbustive", H: 0.8, lai: 3.5, Kc: 0.9, prof: 0.7 }, couches: [{ m: "paill_org", ep: 0.08 }, { m: "terre_veg", ep: 0.4 }] },
};

/* Profils de sol en place (sous la structure de surface), du haut vers le bas, ep en m (la dernière couche va jusqu'au fond). */
export const PROFILS = {
  remblai_limon: { label: "Remblai sur limon",        couches: [{ m: "remblai", ep: 0.8 }, { m: "limon", ep: 9 }] },
  remblai_argile:{ label: "Remblai sur argile",       couches: [{ m: "remblai", ep: 0.6 }, { m: "argile", ep: 9 }] },
  limon:         { label: "Limon (sol naturel)",      couches: [{ m: "terre_veg", ep: 0.3 }, { m: "limon", ep: 9 }] },
  sableux:       { label: "Sol sableux",              couches: [{ m: "terre_veg", ep: 0.2 }, { m: "sable", ep: 9 }] },
};

/* Substrats de fosse proposés */
export const SUBSTRATS = ["substrat_fosse", "terre_veg", "terre_pierre", "stockholm"];
