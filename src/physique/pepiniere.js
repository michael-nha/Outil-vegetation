/* ============================================================
   STANDARDS PÉPINIÈRES : dimensions des végétaux à la plantation
   ============================================================
   Arbres tiges : la « force » est la circonférence du tronc mesurée à 1 m du sol (cm).
   Cépées et baliveaux : classe de hauteur (cm). Arbustes : classe de hauteur en conteneur (cm).
   Les hauteurs, hauteurs de fût et diamètres de motte sont des ORDRES DE GRANDEUR de catalogue,
   à vérifier avec le fournisseur : ils servent à dessiner automatiquement le sujet planté. */

/* force (cm) -> hauteur totale (m), hauteur de fût (m), diamètre de motte (m) */
export const FORCES_TIGE = [
  { id: "8/10",  cmin: 8,  cmax: 10, H: [2.5, 3.0], fut: 1.8, motte: 0.35 },
  { id: "10/12", cmin: 10, cmax: 12, H: [3.0, 3.5], fut: 1.8, motte: 0.40 },
  { id: "12/14", cmin: 12, cmax: 14, H: [3.5, 4.0], fut: 2.0, motte: 0.45 },
  { id: "14/16", cmin: 14, cmax: 16, H: [4.0, 4.5], fut: 2.0, motte: 0.50 },
  { id: "16/18", cmin: 16, cmax: 18, H: [4.5, 5.0], fut: 2.0, motte: 0.55 },
  { id: "18/20", cmin: 18, cmax: 20, H: [5.0, 5.5], fut: 2.2, motte: 0.60 },
  { id: "20/25", cmin: 20, cmax: 25, H: [5.5, 6.5], fut: 2.2, motte: 0.70 },
  { id: "25/30", cmin: 25, cmax: 30, H: [6.5, 7.5], fut: 2.5, motte: 0.85 },
  { id: "30/35", cmin: 30, cmax: 35, H: [7.0, 8.5], fut: 2.5, motte: 1.00 },
  { id: "35/40", cmin: 35, cmax: 40, H: [8.0, 9.5], fut: 2.5, motte: 1.15 },
  { id: "40/45", cmin: 40, cmax: 45, H: [9.0, 10.5], fut: 2.8, motte: 1.30 },
];
/* cépées et baliveaux : classe de hauteur (cm) */
export const CLASSES_CEPEE = ["150/175", "175/200", "200/250", "250/300", "300/350", "350/400", "400/450", "450/500"];
/* arbustes en conteneur : classe de hauteur (cm) */
export const CLASSES_ARBUSTE = ["30/40", "40/60", "60/80", "80/100", "100/125", "125/150", "150/175"];

export const milieu = (cls) => { const [a, b] = String(cls).split("/").map(Number); return (a + b) / 2; };
export const forceTige = (id) => FORCES_TIGE.find((f) => f.id === id) || FORCES_TIGE[4];

/* Diamètre du houppier rapporté à la hauteur : ~0,4 en pépinière (houppier formé et resserré),
   puis tend vers le rapport adulte de l'essence à mesure que l'arbre grandit. */
export const RATIO_HOUPPIER_PEPINIERE = 0.4;
export function diametreHouppier(ess, H) {
  const rA = ess.Dh / ess.Hadulte, f = Math.max(0, Math.min(1, H / ess.Hadulte));
  return H * (RATIO_HOUPPIER_PEPINIERE + (rA - RATIO_HOUPPIER_PEPINIERE) * f);
}

/* Dimensions d'un arbre à partir de son mode de saisie :
   - « tige » : force pépinière -> H, fût, DHP (= circonférence / π) ;
   - « cepee » : classe de hauteur, plusieurs brins, fût bas ;
   - « existant » : dimensions relevées sur place (H, fût, diamètre houppier, circonférence).
   Renvoie { H, fut, rc (rayon houppier), dhp (cm), motte (m) | null, brins }. */
export function dimensionsArbre(a, ess) {
  if (a.mode === "existant") {
    const H = a.H || ess.Hadulte * 0.6;
    return { H, fut: a.fut != null ? a.fut : Math.min(3, H * 0.3), rc: (a.Dh || diametreHouppier(ess, H)) / 2, dhp: a.circ ? a.circ / Math.PI : null, motte: null, brins: a.brins || 1 };
  }
  if (a.mode === "cepee") {
    const H = milieu(a.classe || "300/350") / 100;
    return { H, fut: 0.4, rc: diametreHouppier(ess, H) / 2 * 1.15, dhp: null, motte: Math.max(0.4, H * 0.18), brins: a.brins || 3 };
  }
  const f = forceTige(a.force), H = (f.H[0] + f.H[1]) / 2;
  return { H, fut: f.fut, rc: diametreHouppier(ess, H) / 2, dhp: (f.cmin + f.cmax) / 2 / Math.PI, motte: f.motte, brins: 1 };
}
export function dimensionsArbuste(b) {
  const H = b.mode === "existant" ? (b.H || 1.2) : milieu(b.classe || "60/80") / 100;
  return { H, rc: b.mode === "existant" ? (b.Dh || H) / 2 : Math.max(0.2, H * 0.45) };
}
