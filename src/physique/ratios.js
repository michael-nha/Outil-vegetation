/* ============================================================
   RATIO DE CROISSANCE DES ARBRES ISOLÉS (choix de l'hypothèse)
   ============================================================
   Les potentiels de croissance d'OMAG (Cd, Ch) sont des valeurs forestières. Un arbre isolé, éclairé de tous côtés,
   grossit plus vite en diamètre. Chaque option donne les ratios appliqués au diamètre (Rd) et à la hauteur (Rh) ;
   l'option est rappelée par une infobulle (registre des modèles, clé « ratio_<id> »). */
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
export const RATIOS = {
  ville: { label: "1 : contrainte portée par l'ICS (défaut)", f: () => ({ Rd: 1, Rh: 1 }) },
  ics:   { label: "1 à 1,8 selon l'ICS",                         f: (ICS) => ({ Rd: 1 + 0.8 * borne((ICS - 0.3) / 0.6, 0, 1), Rh: 1 }) },
  omag:  { label: "1,95 : OMAG agroforestier",                   f: () => ({ Rd: 1.95, Rh: 1.2 }) },
  itree: { label: "2,26 : i-Tree, arbre ouvert / forêt",          f: () => ({ Rd: 2.26, Rh: 1 }) },
  lbc:   { label: "2 : Label bas-carbone, isolé / forêt (G 1 / 0,5)", f: () => ({ Rd: 2.0, Rh: 1 }) },
  lbc_parc: { label: "1,6 : Label bas-carbone, parc / forêt (G 0,8 / 0,5)", f: () => ({ Rd: 1.6, Rh: 1 }) },
};
export const ratiosArbre = (mode, ICS) => (RATIOS[mode] || RATIOS.ville).f(ICS);
