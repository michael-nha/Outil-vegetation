# Questions et réponses de méthode

Réponses données à Michaël pendant le développement (décembre 2026). Elles décrivent l'état du code à la version indiquée ; les textes des infobulles (pourquoi, source, limites) sont dans `src/physique/modeles.js`.

## Croissance et sol (v0.1)

**Le volume de fosse et la compacité entrent-ils dans la croissance ?**
Pas directement dans OMAG. Un ICS provisoire (indicatif) est calculé à partir du volume de sol prospectable : ICS = 0,3 + 0,6 × min(1, V / Vrec), Vrec = 0,6 m³ par m² de projection du houppier adulte, borné à [10 ; 60] m³. Le volume prospectable exclut le sol plus dense que la densité limitante d'enracinement (NRCS).

**Retrouve-t-on les résultats du document LabAgf ?**
Oui pour le chêne (CHG), avec un ICS calé de 0,80 : hauteur et diamètre à 10, 50 et 100 ans à quelques % près (test `tests/physique/omag_labagf.test.mjs`). Le frêne (FRP) s'écarte jusqu'à environ 5 m en hauteur.

**Ratio de croissance arbre isolé / forêt** : au choix dans l'onglet Scène (1 = ICS seul ; 1 à 1,8 selon l'ICS ; 1,95 OMAG ; 2,26 i-Tree ; LBC 2 ou 1,6), une infobulle par option.

## Eau du sol (v0.2 à v0.3)

**Où interviennent la capacité au champ (CC) et le point de flétrissement (PF) ?**
- Drainage : seule l'eau au-dessus de CC descend vers la couche inférieure.
- Réserve relative (θ − PF)/(CC − PF) : état initial, carte du sol, évaporation du sol nu.
- Strate basse : transpiration réduite de −0,05 à −1,5 MPa (Feddes), nulle au PF.
- Arbres : pas de seuil ; absorption selon ψsol − ψcollet, voxel par voxel.

Valeurs : référence au choix (Bruand et al. 2004, CC à pF 2,5 ou 2,0 ; Carsel et Parrish 1988) ou saisie par matériau ; la courbe van Genuchten est recalée sur CC et PF.

**L'ETP est-elle celle de la FAO ou celle du document CEREMA ?**
C'est la même formule : Penman-Monteith FAO-56 pour un gazon de référence. L'outil la calcule au pas horaire (FAO-56, éq. 53 : constante 37 au lieu de 900, G = 0,1 Rn le jour et 0,5 Rn la nuit) ; la somme des heures donne l'ETP journalière. Pour l'arbre, l'« ETP » du rapport ETR/ETP est sa transpiration sans manque d'eau (g_s × DPV), pas ET0 × Kc.

**Les bilans des arbres sont-ils séparés ou communs ?**
Communs : une seule réserve, la teneur en eau de chaque voxel. Ordre à chaque heure : infiltration (pluie, impluvium, arrosage), évaporation du sol (voxel de surface), strate basse (jusqu'à sa profondeur d'enracinement), arbres (au prorata conductance racinaire × écart de potentiel), puis drainage. La strate basse se sert donc la première dans les horizons superficiels ; les arbres compensent par leurs racines profondes.
Jusqu'à la v0.4, l'ordre était séquentiel (strate puis A1, A2…) et les arbustes isolés hors bilan.

**Prorata ou « premières racines servies » ? (v0.5)**
Le « premier servi » de la v0.4 venait de l'ordre de calcul, pas des racines. Depuis la v0.5, toutes les racines absorbent en même temps : chaque plante calcule ce qu'elle tirerait de chaque voxel (arbre : conductance de ses racines × écart ψsol − ψcollet ; strate basse et arbustes : Kc × ET0 répartie selon leur profil racinaire, réduite par Feddes) ; si le voxel ne peut pas tout fournir, chacun est réduit dans la même proportion. Les racines denses et les plantes les plus « assoiffées » prennent donc le plus. Le « premier servi » par la position reste : la pluie s'infiltre par le haut et les racines superficielles du gazon (profil de Jackson, β = 0,943) captent d'abord l'eau des petites pluies. Les arbustes isolés ont désormais une zone racinaire, une transpiration et un ETR/ETP. Reste non modélisé : la redistribution hydraulique nocturne par les racines.

## Retours du 15/12 (v0.4)

**L'ETR s'arrête-t-elle hors période végétative ?**
Oui. Caducs : feuilles du 15 avril au 11 novembre (montée et chute sur 20 jours) ; hors de cette période ETP et ETR de l'arbre sont nulles. Persistants : feuilles toute l'année, transpiration hivernale faible par le rayonnement et le DPV. Limites : dates identiques pour toutes les essences et tous les climats ; proposé : débourrement par degrés-jours propre à l'essence.

**Quelle densité sans zone de compaction ?**
La densité de référence de chaque matériau : terre végétale 1,30, substrat de fosse 1,25, limon 1,40, remblai 1,70, grave 2,00. Une zone compactée relève la densité, sans jamais la baisser.

**Le LAI est-il pris en compte ?**
Oui : surface foliaire = LAI adulte × projection du houppier × part feuillée, répartie uniformément dans les voxels du houppier (LAD = LAI × projection / volume) ; elle pilote la transpiration, avec un facteur d'ombrage interne (Beer, k = 0,5). Le LAI ne varie pas encore avec le stress ni l'âge.

**LAI par voxel et couplage avec l'outil UTCI**
L'outil UTCI représente un houppier par un ellipsoïde de transmittance fixe. Avec les voxels, la transmittance d'un rayon suit Beer-Lambert : τ = exp(−G · Ω · Σ LADᵢ · lᵢ), G ≈ 0,5, Ω (agrégation) ≈ 0,7 à 1, lᵢ longueur traversée dans le voxel i. Le nombre de voxels ne change pas l'interception totale (la LAD conserve la surface foliaire) ; une maille plus fine décrit mieux la forme (bord plus clair, rayons rasants plus interceptés). Rayon vertical au centre : τ ≈ exp(−0,5 × 4) ≈ 14 %, cohérent avec les mesures sous tilleul ou platane (10 à 20 %).

**Faut-il itérer la croissance après le bilan hydrique ?**
Oui (étape 4) : chaque année, dimensions et racines de l'année n → bilan de la saison → accroissement OMAG × réducteur de stress (stress cumulé ou ETR/ETP, comme le modificateur hydrique de 3-PG), report partiel de la cavitation (environ moitié réparée par le nouveau xylème), LAI réduit après une année très sèche. En attendant, la simulation pluriannuelle de la v0.4 projette l'arbre d'un an par an sans rétroaction.

**Température du sol et des feuilles : méthode conseillée** (T feuille réalisée en v0.6 : feuille au soleil et feuille moyenne, maxima journaliers ; sol supposé à la température de l'air en attendant la température de surface)
- Feuille : bilan d'énergie de la feuille (Campbell et Norman 1998) avec rayonnement absorbé, grande longueur d'onde, convection (vent, taille de feuille) et chaleur latente issue du bilan hydrique. La feuille dépasse l'air quand les stomates ferment : lien direct avec l'UTCI.
- Sol : reprendre (copie) la conduction multicouche de l'outil UTCI, avec des propriétés thermiques dépendant de l'humidité de chaque voxel ; Tsurf en vue Scène, T à 10–30 cm pour les racines.

## Phénologie (15/12, à intégrer plus tard)

**Que proposer avec les degrés-jours (modèles de Chuine) et qu'est-ce que ça modulerait ?**
Débourrement selon UniForc, ou UniChill pour les essences qui ont besoin de froid. Chute selon Delpierre (2009), avec une option de chute précoce par sécheresse. Groupe phénologique pour les essences sans paramètres. Cela modulerait le début de l'ETP et de l'ETR des caducs, l'allongement de la saison en climat futur, la saison active de la croissance et du carbone, et l'ombrage de printemps pour l'UTCI. Rien n'est codé : voir [`a_integrer/phenologie.md`](a_integrer/phenologie.md) et le tableau de 106 essences [`a_integrer/phenologie_essences.csv`](a_integrer/phenologie_essences.csv).
