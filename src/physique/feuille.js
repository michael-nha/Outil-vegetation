/* ============================================================
   TEMPÉRATURE DES FEUILLES : bilan d'énergie d'une feuille (Campbell et Norman 1998, chap. 14)
   ============================================================
   Par m² de feuille (deux faces) :
     rayonnement absorbé = aCL × (Rg dessus + albédo du sol × Rg dessous) + εf × (L ciel + L sol)
                        = 2 εf σ Tf⁴ + 2 cp gHa (Tf − Ta) + λ E
   - aCL = 0,5 : absorptivité moyenne des feuilles pour le rayonnement solaire (PAR 0,85, proche infrarouge 0,2) ;
   - L ciel : émissivité de l'air de Brutsaert (1975), 1,24 (ea/Ta)^(1/7), ciel clair ;
   - L sol : sol à la température de l'air (pas encore de température de surface du sol) ;
   - gHa = 1,4 × 0,135 √(u/d) mol/m²/s par face (convection forcée, × 1,4 pour la turbulence en extérieur),
     d = 0,72 × largeur de feuille, u = 0,7 × vent à 10 m (vent dans le houppier) ;
   - E : transpiration de la feuille issue du bilan hydrique (stomates, potentiels, sécheresse), en mol/m²/s ;
   - feuille au soleil : rayonnement global plein, transpiration de la feuille de haut de houppier ;
     feuille moyenne : rayonnement et transpiration moyens du houppier (facteur d'ombrage interne, loi de Beer).
   La température est obtenue par Newton sur l'équation complète (Tf⁴ non linéarisé). */

const SIGMA = 5.67e-8, CP_AIR = 29.3, LAMBDA_EAU = 44000, EPS_FEUILLE = 0.97, A_SOLAIRE = 0.5, ALBEDO_SOL = 0.15;

/* largeur caractéristique des feuilles (m), ordre de grandeur par essence (folioles pour les feuilles composées) ;
   valeurs provisoires */
export const LARGEUR_FEUILLE = {
  platane: 0.15, tilleul_c: 0.05, tilleul_t: 0.08, erable_ch: 0.06, erable_pl: 0.12, erable_sy: 0.12, erable_mo: 0.05,
  chene_pe: 0.06, chene_ro: 0.10, chene_ce: 0.06, chene_pu: 0.05, chene_ve: 0.03, frene_co: 0.03, frene_fl: 0.03, frene_os: 0.02,
  micocoulier: 0.04, sophora: 0.02, fevier: 0.01, zelkova: 0.04, orme: 0.05, charme: 0.04, ostrya: 0.04, bouleau: 0.04,
  aulne: 0.06, merisier: 0.05, poirier: 0.04, liquidambar: 0.10, ginkgo: 0.05, koelreuteria: 0.03, parrotia: 0.06,
  alisier: 0.07, arbre_judee: 0.09, pin_pa: 0.002, pin_no: 0.002, olivier: 0.012, magnolia: 0.10, peuplier_co: 0.08,
};
export const largeurFeuille = (id) => LARGEUR_FEUILLE[id] ?? 0.05;

/* Ta °C, RH %, Rg W/m² (global horizontal), vent m/s à 10 m, d largeur de feuille (m),
   Eleaf transpiration (mol/m²/s de feuille), fRay part du rayonnement global reçue (1 au soleil) → Tf °C */
export function temperatureFeuille(Ta, RH, Rg, vent, d, Eleaf, fRay = 1) {
  const TK = Ta + 273.15, es = 0.6108 * Math.exp(17.27 * Ta / (Ta + 237.3)), ea = es * RH / 100;
  const epsCiel = Math.min(1, 1.24 * Math.pow(ea * 10 / TK, 1 / 7)), Lciel = epsCiel * SIGMA * TK ** 4, Lsol = SIGMA * TK ** 4;
  const Rabs = A_SOLAIRE * Math.max(0, Rg) * fRay * (1 + ALBEDO_SOL) + EPS_FEUILLE * (Lciel + Lsol);
  const u = Math.max(0.2, 0.7 * vent), gHa = 1.4 * 0.135 * Math.sqrt(u / (0.72 * Math.max(0.001, d)));
  const LE = LAMBDA_EAU * Math.max(0, Eleaf);
  let T = TK;
  for (let it = 0; it < 30; it++) {
    const f = Rabs - 2 * EPS_FEUILLE * SIGMA * T ** 4 - 2 * CP_AIR * gHa * (T - TK) - LE, df = -8 * EPS_FEUILLE * SIGMA * T ** 3 - 2 * CP_AIR * gHa;
    const dT = f / df; T -= dT; if (Math.abs(dT) < 1e-4) break;
  }
  return T - 273.15;
}
