/* ============================================================
   BIBLIOTHÈQUE D'ESSENCES (première version)
   ============================================================
   Essences courantes des espaces publics en France, de climat tempéré à méditerranéen.
   VALEURS PROVISOIRES : ordres de grandeur issus de fiches pépinières et de la littérature générale,
   pour le dessin et la projection de croissance. Elles seront recalées sur la base SESAME
   (Arbres_V4-2-4) et sur la littérature (paramètres OMAG, hydrauliques medfate) aux étapes suivantes.

   Champs :
   - feuillage : "caduc" | "persistant" ; port : forme d'enveloppe du houppier (voir PORTS) ;
   - Hadulte (m), Dh (m) : hauteur et diamètre de houppier adultes en contexte urbain courant ;
   - lai : indice de surface foliaire du houppier en pleine feuillaison (m²/m²) ;
   - omag : potentiel physiologique (Hmax m, Dmax cm, Ch cm/an et Cd cm/an au point d'inflexion, Amax ans). */

export const PORTS = {
  ovoide:     "Ovoïde",
  spherique:  "Sphérique",
  etale:      "Étalé",
  conique:    "Conique",
  colonnaire: "Colonnaire",
  parasol:    "Parasol",
};

const E = (id, nom, latin, feuillage, port, Hadulte, Dh, lai, croissance, Hmax, Dmax, Ch, Cd, Amax) =>
  ({ id, nom, latin, feuillage, port, Hadulte, Dh, lai, croissance, omag: { Hmax, Dmax, Ch, Cd, Amax } });

export const ESSENCES = [
  E("platane",      "Platane commun",        "Platanus × acerifolia",       "caduc",      "etale",      25, 18, 4.0, "rapide",  35, 150, 60, 1.4, 300),
  E("tilleul_c",    "Tilleul à petites feuilles", "Tilia cordata",          "caduc",      "ovoide",     18, 10, 4.5, "moyenne", 25, 100, 40, 0.9, 300),
  E("tilleul_t",    "Tilleul argenté",       "Tilia tomentosa",             "caduc",      "ovoide",     20, 12, 4.5, "moyenne", 25, 100, 40, 0.9, 250),
  E("erable_ch",    "Érable champêtre",      "Acer campestre",              "caduc",      "spherique",  12, 8,  4.0, "moyenne", 15, 60,  35, 0.7, 150),
  E("erable_pl",    "Érable plane",          "Acer platanoides",            "caduc",      "spherique",  18, 12, 4.5, "rapide",  25, 80,  50, 1.0, 150),
  E("erable_sy",    "Érable sycomore",       "Acer pseudoplatanus",         "caduc",      "ovoide",     20, 13, 4.5, "rapide",  30, 100, 50, 1.0, 300),
  E("erable_mo",    "Érable de Montpellier", "Acer monspessulanum",         "caduc",      "spherique",  8,  7,  3.5, "lente",   12, 50,  25, 0.5, 150),
  E("chene_pe",     "Chêne pédonculé",       "Quercus robur",               "caduc",      "etale",      22, 16, 5.0, "lente",   35, 150, 35, 0.8, 500),
  E("chene_ro",     "Chêne sessile",         "Quercus petraea",             "caduc",      "ovoide",     22, 14, 5.0, "lente",   35, 130, 35, 0.8, 500),
  E("chene_ce",     "Chêne chevelu",         "Quercus cerris",              "caduc",      "ovoide",     20, 14, 4.5, "moyenne", 30, 100, 45, 0.9, 200),
  E("chene_pu",     "Chêne pubescent",       "Quercus pubescens",           "caduc",      "etale",      12, 10, 3.5, "lente",   20, 80,  25, 0.6, 300),
  E("chene_ve",     "Chêne vert",            "Quercus ilex",                "persistant", "spherique",  12, 10, 4.5, "lente",   20, 80,  25, 0.6, 400),
  E("frene_co",     "Frêne commun",          "Fraxinus excelsior",          "caduc",      "ovoide",     22, 13, 3.5, "rapide",  35, 100, 55, 1.1, 200),
  E("frene_fl",     "Frêne à fleurs",        "Fraxinus ornus",              "caduc",      "spherique",  10, 8,  3.5, "moyenne", 15, 50,  35, 0.7, 120),
  E("frene_os",     "Frêne oxyphylle",       "Fraxinus angustifolia",       "caduc",      "ovoide",     18, 11, 3.5, "rapide",  25, 80,  50, 1.0, 150),
  E("micocoulier",  "Micocoulier de Provence","Celtis australis",           "caduc",      "spherique",  18, 14, 4.0, "moyenne", 25, 100, 40, 0.9, 300),
  E("sophora",      "Sophora du Japon",      "Styphnolobium japonicum",     "caduc",      "spherique",  15, 13, 3.0, "moyenne", 25, 80,  40, 0.9, 150),
  E("fevier",       "Févier d'Amérique",     "Gleditsia triacanthos",       "caduc",      "etale",      16, 12, 2.5, "rapide",  25, 80,  50, 1.0, 150),
  E("zelkova",      "Zelkova du Japon",      "Zelkova serrata",             "caduc",      "etale",      16, 14, 4.0, "moyenne", 25, 90,  40, 0.9, 200),
  E("orme",         "Orme résistant (cultivars)", "Ulmus 'Lutèce', 'Resista'","caduc",    "ovoide",     18, 12, 4.0, "rapide",  25, 90,  55, 1.1, 150),
  E("charme",       "Charme commun",         "Carpinus betulus",            "caduc",      "ovoide",     14, 9,  5.0, "moyenne", 20, 60,  35, 0.6, 150),
  E("ostrya",       "Charme-houblon",        "Ostrya carpinifolia",         "caduc",      "ovoide",     12, 8,  4.0, "moyenne", 18, 50,  35, 0.6, 150),
  E("bouleau",      "Bouleau verruqueux",    "Betula pendula",              "caduc",      "ovoide",     15, 7,  3.0, "rapide",  25, 50,  60, 0.9, 90),
  E("aulne",        "Aulne de Corse",        "Alnus cordata",               "caduc",      "conique",    15, 8,  4.0, "rapide",  25, 60,  60, 1.0, 100),
  E("merisier",     "Merisier",              "Prunus avium",                "caduc",      "ovoide",     15, 9,  3.5, "rapide",  25, 60,  50, 0.9, 90),
  E("poirier",      "Poirier de Chine",      "Pyrus calleryana",            "caduc",      "ovoide",     10, 6,  3.5, "moyenne", 15, 40,  35, 0.6, 80),
  E("liquidambar",  "Copalme d'Amérique",    "Liquidambar styraciflua",     "caduc",      "conique",    16, 9,  4.0, "moyenne", 25, 70,  45, 0.8, 150),
  E("ginkgo",       "Ginkgo",                "Ginkgo biloba",               "caduc",      "conique",    18, 9,  3.0, "lente",   30, 90,  30, 0.6, 1000),
  E("koelreuteria", "Savonnier",             "Koelreuteria paniculata",     "caduc",      "spherique",  9,  7,  3.0, "moyenne", 12, 40,  35, 0.6, 80),
  E("parrotia",     "Arbre de fer",          "Parrotia persica",            "caduc",      "etale",      8,  8,  4.0, "lente",   10, 35,  25, 0.5, 100),
  E("alisier",      "Alisier blanc",         "Sorbus aria",                 "caduc",      "ovoide",     10, 6,  3.5, "moyenne", 15, 40,  35, 0.6, 100),
  E("arbre_judee",  "Arbre de Judée",        "Cercis siliquastrum",         "caduc",      "etale",      8,  7,  3.0, "moyenne", 12, 35,  30, 0.5, 100),
  E("pin_pa",       "Pin parasol",           "Pinus pinea",                 "persistant", "parasol",    16, 12, 3.0, "moyenne", 25, 90,  40, 0.9, 250),
  E("pin_no",       "Pin noir",              "Pinus nigra",                 "persistant", "conique",    20, 8,  3.5, "moyenne", 35, 90,  45, 0.8, 300),
  E("olivier",      "Olivier",               "Olea europaea",               "persistant", "spherique",  7,  6,  3.0, "lente",   12, 60,  20, 0.5, 1000),
  E("magnolia",     "Magnolia à grandes fleurs","Magnolia grandiflora",     "persistant", "ovoide",     12, 8,  4.5, "lente",   20, 60,  30, 0.6, 150),
  E("peuplier_co",  "Peuplier fastigié",     "Populus nigra 'Italica'",     "caduc",      "colonnaire", 25, 5,  3.5, "rapide",  30, 60,  60, 1.2, 90),
];
export const essence = (id) => ESSENCES.find((e) => e.id === id) || ESSENCES[0];

/* Rayon relatif de l'enveloppe du houppier (0..1) à la hauteur relative zc (0 = base du houppier, 1 = sommet). */
export function enveloppe(port, zc) {
  if (zc < 0 || zc > 1) return 0;
  const ell = (c) => Math.sqrt(Math.max(0, 1 - Math.pow((zc - c) / Math.max(c, 1 - c), 2)));
  switch (port) {
    case "conique":    return Math.max(0, 1 - 0.95 * zc) * Math.min(1, zc * 6 + 0.4);
    case "colonnaire": return 0.9 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * zc - 1, 8)));
    case "etale":      return ell(0.42);
    case "parasol":    return zc < 0.35 ? 0.35 + 1.8 * zc : Math.sqrt(Math.max(0, 1 - Math.pow((zc - 0.35) / 0.65, 2)));
    case "ovoide":     return ell(0.45) * (1 - 0.15 * zc);
    default:           return ell(0.5);
  }
}

/* ---- Traits hydrauliques et racinaires (VALEURS PROVISOIRES, ordres de grandeur) ----
   P50 : potentiel de perte de 50 % de conductance du xylème des branches (MPa), d'après les synthèses
   de vulnérabilité à la cavitation (Choat et al. 2012, base Xylem Functional Traits) ; à remplacer par les
   paramètres medfate (SpParamsFR) et les critères SESAME. pente : pente de la courbe de vulnérabilité (%/MPa).
   gsmax : conductance stomatique maximale (mol H2O/m²/s). beta : profil racinaire vertical de Jackson et al. (1996).
   Kl : conductance hydraulique de la plante rapportée à la surface foliaire (mmol/m²/s/MPa) ; gmin : conductance
   cuticulaire (mol/m²/s) ; Cs : réserve d'eau mobilisable de la plante (kg par m² de feuilles).
   vRac : vitesse d'avancée du front racinaire (m/an), selon la vitesse de croissance de l'essence. */
const P50 = {
  platane: -2.2, tilleul_c: -2.7, tilleul_t: -2.8, erable_ch: -4.0, erable_pl: -3.0, erable_sy: -3.3, erable_mo: -4.5,
  chene_pe: -2.8, chene_ro: -3.0, chene_ce: -3.5, chene_pu: -4.0, chene_ve: -5.5, frene_co: -2.9, frene_fl: -4.0, frene_os: -3.5,
  micocoulier: -4.0, sophora: -3.0, fevier: -3.5, zelkova: -3.0, orme: -2.8, charme: -3.8, ostrya: -4.0, bouleau: -2.3,
  aulne: -2.0, merisier: -3.0, poirier: -3.5, liquidambar: -2.5, ginkgo: -3.5, koelreuteria: -3.5, parrotia: -3.0,
  alisier: -3.5, arbre_judee: -4.0, pin_pa: -3.5, pin_no: -3.3, olivier: -6.0, magnolia: -3.0, peuplier_co: -1.8,
};
const V_RAC = { lente: 0.3, moyenne: 0.5, rapide: 0.7 };
for (const e of ESSENCES) {
  const resineux = e.id.startsWith("pin_");
  e.hyd = { P50: P50[e.id] ?? -3, pente: resineux ? 45 : 60, gsmax: e.feuillage === "persistant" ? 0.18 : 0.25, Kl: 3, gmin: 0.002, Cs: 1 };
  e.rac = { beta: e.id.startsWith("chene") || e.id === "pin_pa" ? 0.98 : 0.97, vRac: V_RAC[e.croissance] || 0.5 };
}
