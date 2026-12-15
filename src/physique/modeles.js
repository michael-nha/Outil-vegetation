/* ============================================================
   REGISTRE DES MODÈLES : pourquoi ce choix, source, limites
   ============================================================
   Règle du projet : chaque modèle utilisé dans l'outil a une infobulle dans l'interface
   (composant <InfoModele id="…" />). Tout nouveau modèle doit être ajouté ici. */

export const MODELES = {
  pepiniere: {
    titre: "Dimensions des sujets de pépinière",
    pourquoi: "Les projets prescrivent les arbres par leur force (circonférence à 1 m) ou leur classe de hauteur. Partir de ces standards permet de dessiner automatiquement le sujet tel qu'il sera livré.",
    source: "Usages des catalogues de pépinières françaises (force, hauteur, hauteur de fût, motte) ; rapport diamètre de houppier / hauteur d'environ 0,4 pour un sujet formé en pépinière.",
    limites: "Ordres de grandeur : les dimensions réelles varient selon l'essence, le pépiniériste et la conduite. À vérifier avec le fournisseur pour un projet précis.",
  },
  houppier: {
    titre: "Forme du houppier par port",
    pourquoi: "Une enveloppe simple par type de port (ovoïde, étalé, conique…) suffit pour le volume foliaire, l'ombre portée et, plus tard, le bilan radiatif. Elle reste paramétrable par essence.",
    source: "Enveloppes géométriques classiques des modèles de houppier (révolution autour du tronc), comme dans l'onglet Arbre (voxel) de l'outil UTCI.",
    limites: "Houppier symétrique et densité foliaire uniforme : pas encore d'asymétrie due aux façades ou aux voisins (prévue avec la plasticité du houppier à l'étape 4), ni de taille.",
  },
  omag: {
    titre: "Projection de croissance OMAG",
    pourquoi: "OMAG donne la hauteur et le diamètre selon l'âge avec peu de paramètres par essence (potentiel de croissance, dimensions maximales, longévité) et un indice de compatibilité au site. C'est adapté à une large liste d'essences.",
    source: "Laboratoire rural Agroforesterie et paysage, « Modélisation de la croissance des arbres », CHG et FRP, 2015 (Outil de modélisation agroforestier gaspésien).",
    limites: "Modèle empirique calé en milieu agroforestier québécois : l'eau, la lumière et le sol n'agissent qu'à travers l'indice de site (ICS), saisi à la main dans cette version. Paramètres d'essences provisoires ; sans âge de sénescence connu pour l'essence, il est pris à 0,75 × âge maximal. Ratios agroforestiers du document ramenés à 1 en ville. Vérification : le tableau du chêne à gros fruits du document est reproduit à 0,5 m et 5 cm près ; l'écart atteint 5 m en hauteur pour le frêne de Pennsylvanie, dont l'indice de site n'est pas publié.",
  },
  ratio_ville: {
    titre: "Ratio des arbres isolés : 1 (contrainte par l'ICS)",
    pourquoi: "Hypothèse par défaut : l'arbre urbain est isolé, mais sa fosse, la compaction et les revêtements le contraignent. On garde le potentiel forestier et on fait porter toute la contrainte du site par l'ICS, pour ne pas compter deux fois l'effet de la ville.",
    source: "Choix de l'outil. Potentiels Cd et Ch d'OMAG en conditions forestières optimales (LabAgf 2015, tableau 2).",
    limites: "Sous-estime probablement la croissance en diamètre d'un arbre bien alimenté en eau et en lumière, qui grossit plus vite qu'en forêt.",
  },
  ratio_ics: {
    titre: "Ratio des arbres isolés : 1 à 1,8 selon l'ICS",
    pourquoi: "Un arbre isolé n'a l'avantage de croissance de la lumière que si le sol le permet. Le ratio monte de 1 (ICS 0,3 : fosse très contrainte) à 1,8 (ICS 0,9 : volume de sol atteint), ordre de grandeur des écarts isolé / forêt publiés.",
    source: "Interpolation propre à l'outil (Rd = 1 + 0,8 × (ICS − 0,3) / 0,6, borné). Ordre de grandeur 1,8 à 2 : comparaisons arbres urbains / forestiers (Pretzsch et al. 2017 ; Moser et al. 2016) et i-Tree (2,26).",
    limites: "Relation linéaire non calée. Hauteur inchangée (Rh = 1) : les arbres isolés sont plutôt moins hauts à diamètre égal.",
  },
  ratio_omag: {
    titre: "Ratio des arbres isolés : 1,95 (OMAG agroforestier)",
    pourquoi: "Valeur du document source d'OMAG pour des arbres agroforestiers, isolés en bord de champ ou en alignement intercalaire. Utile pour comparer à OMAG tel que publié.",
    source: "LabAgf 2015, tableau 9 : Rd = 1,95 (Dupraz et Liagre) ; Rh = 1,4 (chêne à gros fruits) et 0,95 (frêne de Pennsylvanie), d'où Rh = 1,2 retenu ici (moyenne).",
    limites: "Calé en milieu agricole québécois, sans contrainte de fosse. Rh n'est connu que pour deux essences.",
  },
  ratio_itree: {
    titre: "Ratio des arbres isolés : 2,26 (i-Tree)",
    pourquoi: "i-Tree Eco divise la croissance d'un arbre ouvert par 2,26 en conditions forestières : c'est le ratio implicite isolé / forêt de l'outil de référence des forestiers urbains.",
    source: "i-Tree Eco (USDA Forest Service, Nowak) : croissance standard 0,83 cm/an pour un arbre ouvert, ÷ 2,26 pour une exposition du houppier de classe 0-1 (Smith et Shifley 1984).",
    limites: "Ratio sur la croissance standard américaine, sans sol ni eau. Le plus optimiste des choix proposés.",
  },
  ratio_lbc: {
    titre: "Ratio des arbres isolés : 2 (Label bas-carbone)",
    pourquoi: "La méthode Ville arborée du Label bas-carbone applique un coefficient G de 1 aux arbres isolés et d'alignement et de 0,5 en forêt, soit un ratio de 2. Cohérent avec une comptabilité carbone certifiable.",
    source: "Label bas-carbone, méthode « Ville arborée » v1 (2023) : Dhp25 = Dhp0 + 25 × Ad × G.",
    limites: "Coefficient forfaitaire, sans lien avec la fosse ni l'eau ; conçu pour un horizon de 25 ans.",
  },
  ratio_lbc_parc: {
    titre: "Ratio des arbres isolés : 1,6 (Label bas-carbone, parc)",
    pourquoi: "Variante du Label bas-carbone pour les arbres de parc ou de jardin (G = 0,8 rapporté à 0,5 en forêt), moins éclairés qu'un arbre d'alignement.",
    source: "Label bas-carbone, méthode « Ville arborée » v1 (2023), coefficient G par typologie.",
    limites: "Mêmes limites que le ratio du Label bas-carbone pour les arbres isolés.",
  },
  icsVolume: {
    titre: "Indice de site provisoire à partir du volume de sol",
    pourquoi: "En attendant le bilan hydrique (étape 2), l'indice de site d'OMAG est relié au volume de sol prospectable, le premier facteur limitant des arbres en fosse. Une petite fosse ou un sol compacté ralentissent ainsi la projection.",
    source: "Volume recommandé de l'ordre de 0,6 m³ de sol par m² de projection du houppier adulte, d'après les approches de dimensionnement des fosses (Lindsey et Bassuk, 1991 ; Urban, 1992), borné à 10–60 m³. ICS = 0,3 + 0,6 × min(1, volume disponible / volume recommandé).",
    limites: "À titre indicatif. Ne tient pas compte du climat, de l'impluvium, de la qualité du substrat ni des racines qui sortent de la fosse. La relation linéaire et les bornes 0,3–0,9 sont des choix de cette version. Sera remplacé par le stress hydrique cumulé à l'étape 2.",
  },
  sol: {
    titre: "Profil de sol, fosse et compaction",
    pourquoi: "La réserve en eau et le volume prospectable par les racines dépendent des couches traversées. Le sous-sol est découpé en voxels pour représenter fosses, structures de chaussée et zones compactées.",
    source: "Classes de texture usuelles (capacité au champ, point de flétrissement, conductivité à saturation), seuils de densité apparente limitant l'enracinement de la littérature agronomique (de l'ordre de 1,5 à 1,8 g/cm³ selon la texture).",
    limites: "Valeurs indicatives par texture, à caler à l'étape 2. Aucun modèle existant ne traite la compaction en ville : elle est représentée ici par une densité apparente imposée sur une zone.",
  },
  volume: {
    titre: "Volume de sol prospectable",
    pourquoi: "Le volume de terre disponible par arbre est l'indicateur de conception le plus utilisé pour les fosses. Il se compare directement aux recommandations des guides de plantation.",
    source: "Calcul géométrique sur les voxels : sol (hors structure de chaussée) sous le seuil de densité racinaire, dans la fosse de l'arbre, ou à défaut sous l'aplomb du houppier jusqu'à 1,5 m.",
    limites: "Ne tient pas compte des racines qui passent sous les structures, des réseaux ni des tranchées de liaison entre fosses. Indicateur géométrique, sans bilan d'eau (étape 2).",
  },
  revetements: {
    titre: "Revêtements et coefficient de ruissellement",
    pourquoi: "Le revêtement décide de la part de pluie qui atteint la fosse et de l'évaporation du sol. Le coefficient de ruissellement est la grandeur que manipulent déjà les BET VRD.",
    source: "Coefficients de ruissellement usuels en assainissement pluvial ; structures de chaussée types.",
    limites: "Valeurs moyennes, sans effet de la pente ni de l'intensité de pluie. Utilisé à l'étape 2 pour l'impluvium.",
  },
  et0: {
    titre: "Demande climatique : ETP de référence FAO-56",
    pourquoi: "Formule standard (Penman-Monteith) que tous les bureaux d'études et Météo-France utilisent. Elle sert de référence pour l'évaporation du sol et la strate basse (× coefficient cultural Kc), comme l'ETP des surfaces végétalisées dans le modèle MARIE de Coolveg.",
    source: "Allen R.G. et al. (1998), Crop evapotranspiration, FAO Irrigation and Drainage Paper 56, équation 53 au pas horaire.",
    limites: "Rayonnement net estimé à partir du global horizontal (albédo 0,23, nébulosité fixe) ; pas d'ombre des bâtiments ni des arbres sur le sol (couplage avec l'outil UTCI prévu).",
  },
  solHydro: {
    titre: "Propriétés hydriques des sols : van Genuchten – Mualem",
    pourquoi: "Relation teneur en eau / potentiel / conductivité continue, nécessaire pour calculer le potentiel du sol vu par les racines et l'écoulement. C'est la loi utilisée par Hydrus et par MARIE (Coolveg).",
    source: "van Genuchten (1980) ; paramètres de texture de Carsel et Parrish (1988), recalés sur la capacité au champ et le point de flétrissement de la référence choisie (Bruand et al. 2004 ou saisie) ; connectivité L = −1 (Schaap et Leij 2000). Les pierres (mélange terre-pierre, substrat Stockholm, grave) réduisent l'eau retenue au prorata de la terre fine.",
    limites: "Paramètres par texture sauf saisie. Écoulement vertical seulement, par réservoirs en cascade : pas de remontée capillaire, de nappe ni d'écoulement latéral entre fosse et sol en place. Compaction : porosité et Ks réduits selon la densité apparente (hypothèse de l'outil).",
  },
  ret_carsel: {
    titre: "Rétention en eau : Carsel et Parrish 1988 (moyennes USDA)",
    pourquoi: "Courbes van Genuchten moyennes par classe de texture, utilisées par Hydrus et par défaut dans de nombreux modèles. Gardée pour comparaison avec les outils américains.",
    source: "Carsel R.F., Parrish R.S. (1988) Developing joint probability distributions of soil water retention characteristics, Water Resources Research 24(5). Capacité au champ à −33 kPa, point de flétrissement à −1,5 MPa.",
    limites: "Moyennes de sols des États-Unis, très dispersées. Elles sous-estiment nettement la réserve utile des sols français (terre végétale environ 75 mm/m au lieu de 120 à 180 ; sable environ 1 mm/m). La compaction y réduit la réserve par la seule baisse de porosité (hypothèse de l'outil).",
  },
  ret_bruand25: {
    titre: "Rétention en eau : Bruand et al. 2004, capacité au champ à pF 2,5",
    pourquoi: "Référence française : teneurs en eau mesurées sur les sols de France (base SOLHYDRO), par classe de texture du triangle de l'Aisne et par densité apparente. La capacité au champ à pF 2,5 (−33 kPa) est la convention la plus courante.",
    source: "Bruand A., Duval O., Cousin I. (2004) Estimation des propriétés de rétention en eau des sols à partir de la base de données SOLHYDRO : une première proposition combinant le type d'horizon, sa texture et sa densité apparente. Étude et Gestion des Sols 11(3), tableau 3. Chaque matériau de l'outil est rattaché à une classe (onglet Bilan hydrique) ; la courbe van Genuchten est recalée pour passer par ces deux points.",
    limites: "Classes de sols agricoles et naturels, pas de terres de remblai ni de substrats urbains : le rattachement des matériaux (substrat de fosse = LAS, remblai = LSA…) est une hypothèse de l'outil. Densité interpolée dans le tableau, sans extrapolation : au-delà, la compaction n'agit plus sur la réserve, seulement sur la porosité, la conductivité et les racines. Pour les sables, pF 2,5 sous-estime l'eau retenue au champ.",
  },
  ret_bruand20: {
    titre: "Rétention en eau : Bruand et al. 2004, capacité au champ à pF 2,0",
    pourquoi: "Même référence, mais capacité au champ prise à pF 2,0 (−10 kPa). Cette valeur est plus proche de l'humidité observée deux à trois jours après une pluie dans les sols sableux et limoneux, et des valeurs de réserve utile des fiches pédologiques françaises.",
    source: "Bruand, Duval et Cousin (2004), Étude et Gestion des Sols 11(3), tableau 3 (colonne pF 2,0). Comparaison : réserves utiles par texture de la fiche technique AFES « RU » (Al Majou et al. 2008), environ 90 à 170 mm/m.",
    limites: "Mêmes limites que pF 2,5. Donne la réserve la plus forte des trois références : le drainage s'arrête plus tôt, l'eau reste disponible plus longtemps. À éviter pour les argiles, où pF 2,5 est plus représentatif.",
  },
  ret_manuel: {
    titre: "Rétention en eau : valeurs saisies",
    pourquoi: "Permet d'utiliser les mesures d'un rapport de sol ou d'un fournisseur de substrat (capacité au champ et point de flétrissement en % volumique) à la place de la référence.",
    source: "Saisie de l'utilisateur. Valeurs du matériau en place, pierres comprises. La courbe van Genuchten est recalée pour passer par ces deux points ; la porosité et la conductivité à saturation restent celles du matériau.",
    limites: "Les valeurs saisies s'appliquent quelle que soit la compaction : la compaction n'agit alors que sur la porosité, la conductivité et l'enracinement. La capacité au champ est prise au potentiel de la référence choisie (−33 ou −10 kPa).",
  },
  phenologie: {
    titre: "Phénologie : période feuillée",
    pourquoi: "Un arbre caduc ne transpire pas sans feuilles : son ETP et son ETR sont nulles hors de la période feuillée, et l'eau de l'hiver recharge le sol. Les persistants gardent leurs feuilles toute l'année.",
    source: "Hypothèse de l'outil : feuillaison du 15 avril (jour 105) au 11 novembre (jour 315), débourrement et chute progressifs sur 20 jours, dates moyennes des feuillus urbains du nord de la France (observatoires phénologiques, ordre de grandeur). Surface foliaire = LAI adulte de l'essence × projection du houppier × part feuillée.",
    limites: "Dates identiques pour toutes les essences caduques et tous les climats : pas de débourrement selon les degrés-jours, pas d'avance liée au réchauffement, pas de chute précoce en cas de sécheresse. Persistants : pas de réduction par le froid hivernal.",
  },
  annees: {
    titre: "Simulation pluriannuelle",
    pourquoi: "Voir comment le bilan hydrique évolue quand l'arbre grandit : chaque année, l'arbre est projeté d'un an de plus (dimensions OMAG, ratio choisi pour les arbres isolés) et son front racinaire avance, puis la saison est recalculée.",
    source: "Dimensions : projection OMAG (onglet Scène). Racines : front depuis la motte à la vitesse de l'essence (fiche Racines). Météo : la même année est répétée (fichier EPW ou Paris intégré).",
    limites: "Pas encore de rétroaction : la croissance ne dépend pas du stress de l'année précédente, la cavitation repart de zéro chaque année et le sol repart de la réserve initiale. Cette boucle (croissance réduite par le stress, report partiel de la cavitation, LAI réduit après une année sèche) est prévue à l'étape 4.",
  },
  partage: {
    titre: "Partage de l'eau entre racines (prélèvement simultané)",
    pourquoi: "Dans la réalité, toutes les racines absorbent en même temps : dans un même volume de sol, la plante qui y a le plus de racines et le potentiel le plus bas prend le plus. Chaque heure, l'outil calcule tous les prélèvements voulus (arbres, arbustes, strate basse) sur le même état du sol ; si un voxel ne peut pas tout fournir, chacun est réduit dans la même proportion. Aucune plante n'est servie avant une autre du fait de l'ordre de calcul. Le « premier servi » par la position reste : la pluie s'infiltre par le haut, donc les racines superficielles (gazon) captent d'abord l'eau des petites pluies.",
    source: "Principe des modèles multi-plantes à potentiels (absorption proportionnelle à la conductance racinaire × écart de potentiel, Gardner 1960), comme les modèles multi-cohortes où les plantes absorbent simultanément dans des couches de sol partagées (medfate, De Cáceres et al. 2021). Le partage proportionnel quand un voxel ne peut pas tout fournir est une hypothèse de l'outil. Évaporation du sol retirée avant, en surface.",
    limites: "Strate basse et arbustes : demande Kc × ET0 réduite par Feddes, sans potentiel de plante. Si un arbre est privé d'une partie de l'eau par la concurrence, sa réserve interne comble l'écart, puis sa transpiration baisse. Pas de redistribution hydraulique nocturne par les racines.",
  },
  strateRacines: {
    titre: "Strate basse : profil racinaire",
    pourquoi: "Un gazon ou une prairie concentre ses racines dans les premiers centimètres. Sa demande est répartie sur sa profondeur racinaire selon ce profil, ce qui la met en concurrence avec les racines superficielles de l'arbre là où elle est réellement active.",
    source: "Jackson et al. (1996) Oecologia 108 : profil 1 − β^z, β = 0,943 pour les prairies tempérées (environ 45 % des racines dans les 10 premiers centimètres). ETP = Kc × ET0 (FAO-56) ; réduction de Feddes entre −0,05 et −1,5 MPa couche par couche.",
    limites: "Pas de compensation : une couche sèche n'est pas remplacée par une couche humide plus profonde. Profondeur racinaire fixe par type de surface (gazon 0,3 m, prairie 0,5 m, massif 0,7 m).",
  },
  arbustesHydro: {
    titre: "Arbustes isolés : transpiration et racines",
    pourquoi: "Les arbustes placés sur le plan puisent dans les mêmes voxels que les arbres et la strate basse ; ils entrent dans le partage de l'eau et ont leur propre ETR/ETP.",
    source: "ETP = Kc × ET0 × projection du houppier, Kc = 1,0 (arbuste isolé bien alimenté, FAO-56 ordre de grandeur pour les ligneux bas). Zone racinaire : cylindre de rayon 1,5 × houppier et de profondeur 0,3 + 0,4 × H (au plus 1,2 m), profil de Jackson β = 0,97 (arbustes), réduit par la compaction comme pour les arbres. Feuillage caduc (période feuillée des arbres) ou persistant, au choix.",
    limites: "Valeurs génériques, provisoires : pas d'essence d'arbuste, pas de potentiel hydrique ni de cavitation, racines fixes (pas de croissance). Kc à préciser par essence avec la base SESAME (étape 4).",
  },
  tfeuille: {
    titre: "Température des feuilles : bilan d'énergie de la feuille",
    pourquoi: "La température des feuilles dépend de ce qu'elles absorbent (soleil, ciel, sol), de ce qu'elles perdent par rayonnement et convection, et surtout de leur transpiration. Quand l'arbre manque d'eau, les stomates se ferment et la feuille chauffe au-dessus de l'air : c'est le lien direct entre l'état hydrique simulé et le confort thermique (UTCI). La transpiration utilisée est celle du bilan hydrique, heure par heure.",
    source: "Campbell G.S., Norman J.M. (1998) An Introduction to Environmental Biophysics, chap. 7 et 14 : bilan des deux faces, absorptivité solaire 0,5, émissivité 0,97, conductance de couche limite 1,4 × 0,135 √(u/d). Émissivité du ciel clair : Brutsaert (1975). Largeur des feuilles par essence : ordre de grandeur (valeurs provisoires). Feuille au soleil : rayonnement global plein et transpiration de haut de houppier ; feuille moyenne : rayonnement et transpiration moyens (loi de Beer, k = 0,5).",
    limites: "Rayonnement global horizontal, sans ombre des bâtiments ni orientation des feuilles ; ciel supposé clair pour le rayonnement thermique ; sol à la température de l'air (une chaussée chaude réchaufferait les feuilles basses : à reprendre avec la température de surface de l'outil UTCI). Vent dans le houppier = 0,7 × vent à 10 m. Valeurs maximales journalières affichées.",
  },
  racines: {
    titre: "Racines : densité par voxel, front depuis la motte",
    pourquoi: "Les racines sont représentées par une densité dans chaque cube de sol. Elles progressent depuis la motte, sont arrêtées par les parois de fosse et ralenties par la compaction. Choisi parce que la méthode colle aux voxels de la scène et reste rapide, contrairement aux modèles d'architecture (RootTyp, CPlantBox).",
    source: "Méthode de grille de sol à coefficients de RootTyp (Pagès et al. 2004) ; densités idéales et limitantes par texture (USDA-NRCS) ; Day et Bassuk (1994) ; profil vertical de Jackson et al. (1996). Fiche « Densité racinaire par voxel » des fichiers du projet.",
    limites: "Pas de racines individuelles : un passage étroit (joint, fissure) est traité comme une moyenne. Vitesse de front par essence (0,3 à 0,7 m/an) et densité de référence (2 cm/cm³) à caler. Arbre existant supposé planté depuis 30 ans. Pas de réduction par l'asphyxie en fond de fosse.",
  },
  absorption: {
    titre: "Prélèvement d'eau : conductance sol-racine × (ψsol − ψcollet)",
    pourquoi: "Chaque voxel raciné fournit de l'eau en proportion de sa conductance et de l'écart de potentiel avec le collet. Un voxel sans racines ne fournit rien, même humide ; un sol qui sèche devient très résistant. C'est l'approche de SurEau et de medfate.",
    source: "Conductance de la rhizosphère de Gardner (1960) et Cowan (1965) avec la longueur de racines du voxel, en série avec une conductance radiale des racines (5·10⁻⁸ m/s/MPa).",
    limites: "Pas de résistance axiale des grosses racines ni de redistribution hydraulique la nuit. La conductance chute très vite en sol sableux sec (comportement physique attendu, mais sensible aux paramètres de sol).",
  },
  transpiration: {
    titre: "Transpiration : gs × déficit de vapeur",
    pourquoi: "La transpiration dépend directement de l'ouverture des stomates et du déficit de vapeur de l'air. La conductance stomatique répond au rayonnement, au déficit de vapeur et au potentiel des feuilles ; c'est ce qui relie le sol à la transpiration réelle.",
    source: "gsmax par type de feuillage ; réponse au rayonnement saturante ; réponse au déficit de vapeur d'Oren et al. (1999) ; ombrage interne du houppier par la loi de Beer (k = 0,5) ; fuite cuticulaire gmin.",
    limites: "Pas de bilan d'énergie de la feuille (la température des feuilles sera apportée par le couplage UTCI) ; houppier sans ombre portée des bâtiments ; gsmax et gmin par défaut, à caler par essence.",
  },
  sureau: {
    titre: "État hydrique de l'arbre : SurEau simplifié",
    pourquoi: "SurEau (INRAE) relie la sécheresse à la cavitation : les stomates se ferment avant que le xylème ne casse, puis la fuite cuticulaire vide les réserves et fait monter l'embolie. C'est le meilleur indicateur du risque de dépérissement, au-delà du simple rapport ETR/ETP.",
    source: "Cochard et al. (2021) et Ruffault et al. (2022), SurEau-ECOS ; fermeture des stomates au P12 de la courbe de vulnérabilité (Martin-StPaul et al. 2017) ; P50 par essence d'après Choat et al. (2012), valeurs provisoires.",
    limites: "Un seul compartiment de réserve (pas de capacitances par organe), pas de réparation de l'embolie dans la saison, pas de température de feuille. P50 et pentes provisoires, à remplacer par les paramètres medfate et SESAME.",
  },
  impluvium: {
    titre: "Impluvium de la fosse",
    pourquoi: "Les eaux de ruissellement des surfaces amont (trottoir, chaussée, toiture) dirigées vers la fosse sont souvent la principale ressource en eau d'un arbre urbain. On saisit la surface amont raccordée à chaque fosse.",
    source: "Surface raccordée × pluie × 0,9 (coefficient de ruissellement d'une surface imperméable), réparti sur la surface de la fosse ; même principe que les surfaces d'alimentation du modèle MARIE (Coolveg).",
    limites: "Pas de stockage intermédiaire (avaloir, noue) ni de surverse : l'eau qui ne s'infiltre pas dans l'heure est comptée en ruissellement.",
  },
  stress: {
    titre: "Indicateurs de stress hydrique",
    pourquoi: "ETR/ETP est l'indicateur de Coolveg : 1 = l'arbre transpire autant que le climat le demande, 0 = il ne transpire plus. Le stress cumulé additionne le déficit de chaque jour feuillé (1 − ETR/ETP) : 10 jours de stress = 10 jours sans transpiration, ou 20 jours à moitié. La cavitation (PLC) dit si le stress a abîmé le xylème.",
    source: "Rapport ETR/ETP : CEREMA, projet Coolveg (2020). Perte de conductance hydraulique : courbes de vulnérabilité (Choat et al. 2012), seuils de mortalité vers 50 % (conifères) à 88 % (feuillus) d'après Urli et al. (2013).",
    limites: "ETP de l'arbre calculée sans limitation par le sol (pas de Penman-Monteith complet avec résistance aérodynamique). Indicateurs d'une saison simulée, sans effet mémoire d'une année sur l'autre.",
  },
};
