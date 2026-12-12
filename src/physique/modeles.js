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
};
