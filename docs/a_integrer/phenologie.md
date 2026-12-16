# Phénologie des essences : note à intégrer plus tard

Statut : **à intégrer plus tard**. Rien n'est codé : cette note garde les propositions du 15/12/2026 pour une évolution future. Le tableau des 106 essences est dans [`phenologie_essences.csv`](phenologie_essences.csv) (séparateur `;`, UTF-8). La version Excel, avec ses onglets Groupes, Modèles et Sources, est rangée dans les fichiers du projet (`Phenologie/phenologie_essences.xlsx`).

## 1. État actuel de l'outil

- Tous les caducs sont feuillés du jour 105 (15 avril) au jour 315 (11 novembre).
- Le débourrement et la chute sont progressifs sur 20 jours (`Po()` dans le bilan hydrique ; infobulle `phenologie` dans `src/physique/modeles.js`).
- Les dates sont identiques pour toutes les essences, tous les climats et toutes les années.
- Les persistants gardent leurs feuilles toute l'année.

## 2. Proposition

1. **Débourrement : UniForc (Chuine 2000) par défaut.**
   - On cumule les degrés de forçage (fonction sigmoïde de la température) à partir du 1er janvier.
   - L'arbre débourre quand la somme atteint F*.
   - Le modèle a 3 paramètres par essence (t1, F*, plus la pente et le point d'inflexion de la sigmoïde).
2. **UniChill (Chuine 2000)** pour les essences calées qui ont besoin de froid (chênes, hêtre, charme).
   - On cumule d'abord le froid depuis l'automne jusqu'à C*, puis le forçage jusqu'à F*.
   - C'est indispensable au sud et en climat futur : un hiver trop doux peut retarder le débourrement au lieu de l'avancer.
3. **Chute : modèle de Delpierre et al. (2009).**
   - On cumule les degrés de froid sous un seuil, modulés par la photopériode quand les jours raccourcissent.
   - Le modèle s'applique aux essences calées. Les autres suivent leur groupe.
4. **Option de chute précoce par sécheresse.**
   - La chute est avancée quand le stress hydrique cumulé du bilan dépasse un seuil.
   - Ce phénomène a été observé en 2003, 2018 et 2022 sur les tilleuls, les marronniers, les hêtres et les bouleaux (Bréda et al. 2006 pour le principe).
   - Les seuils restent à caler.
5. **Repli par groupe phénologique.** Une essence sans paramètres publiés reçoit un groupe de débourrement (très précoce à très tardif) et un groupe de chute. Le F* de son groupe est calé une fois sur la météo de référence, de façon à retrouver la date moyenne du groupe.
6. **Persistants.** Il n'y a pas de période sans feuilles. On peut réduire la transpiration par grand froid. La date des pousses nouvelles servira à la croissance (étape 4).

Chaque modèle aura son entrée dans `modeles.js` et son infobulle : pourquoi on l'a choisi, sa source et ses limites.

## 3. Effets attendus dans l'outil

- **Eau** : l'ETP et l'ETR des caducs démarrent à une date propre à l'essence et à l'année météo. Un débourrement 2 à 3 semaines plus tôt avance la consommation de la réserve de la fosse.
- **Comparaison d'essences** : un tilleul et un chêne ne vident pas la fosse au même moment.
- **Climat futur (DRIAS)** : la saison feuillée s'allonge toute seule, ce qui évite de sous-estimer la demande en eau.
- **Croissance et carbone (étape 4)** : la durée de la saison active entre directement dans 3-PG.
- **Ombrage et UTCI** : la surface foliaire suit la vraie date de feuillaison au printemps.
- **Alerte** : on peut signaler un gel tardif survenu après le débourrement.

## 4. Contenu du tableau

Le tableau couvre 106 essences : SESAME (88), l'outil (37) et la liste de l'image du 15/12. Pour chaque essence, il donne :
- le caractère foliaire ;
- le groupe de débourrement et le groupe de chute, avec des dates indicatives (jour julien et période) ;
- la durée feuillée ;
- la sensibilité à une chute précoce en sécheresse ;
- la date et le meilleur modèle de la série Marsham, quand ils existent ;
- le modèle proposé, les sources et la confiance.

Niveaux de confiance :
- **A (12 essences)** : espèces de référence des réseaux, avec des paramètres publiés (Vitasse 2011, supplément GMD 2020, PHENOFIT) ;
- **B (22 essences)** : espèces suivies par un réseau (PEP725, IPG, Observatoire des Saisons), sans paramètres repérés ;
- **C (72 essences)** : groupe attribué par analogie, à confirmer.

## 5. Limites

- Les dates sont des ordres de grandeur pour le nord de la moitié de la France (climat 1991-2020), pas des mesures. En climat méditerranéen, il faut avancer le débourrement de 10 à 20 jours.
- Les dates Marsham (Roberts et al. 2015) viennent du Norfolk, sous un climat ancien. Elles servent seulement à ordonner les essences.
- L'îlot de chaleur urbain avance le débourrement. Les modèles le prennent en compte seulement si la météo utilisée est urbaine.
- Les paramètres publiés n'ont pas encore été extraits des annexes. Il faut les vérifier avant toute intégration.
- Les fiches SESAME contiennent deux erreurs : Photinia serratifolia y est noté « caduc » (il est persistant) et Ligustrum vulgare « persistant » (il est semi-persistant).

## 6. Avant d'intégrer

- Extraire les paramètres de Vitasse et al. 2011 (annexes 1 et 2) et du supplément GMD 13:537 (2020, tables S3 et S4).
- Demander les paramètres PHENOFIT au CEFE (équipe d'I. Chuine).
- Demander les données TEMPO / Observatoire des Saisons (micocoulier, platane, chêne pubescent, poirier).
- Demander l'accès au trait « Leaf phenology type » de TRY pour vérifier le caractère foliaire.

## Références

- Chuine I. 2000. A unified model for budburst of trees. J. Theor. Biol. 207:337-347.
- Chuine I., Beaubien E. 2001. Phenology is a major determinant of tree species range. Ecol. Lett. 4:500-510 (PHENOFIT).
- Delpierre N. et al. 2009. Modelling interannual and spatial variability of leaf senescence for three deciduous tree species in France. Agric. For. Meteorol. 149:938-948.
- Vitasse Y. et al. 2011. Assessing the effects of climate change on the phenology of European temperate trees. Agric. For. Meteorol. 151:969-980.
- Roberts A.M.I. et al. 2015. Predicting a change in the order of spring phenology in temperate forests. Glob. Change Biol. (https://pmc.ncbi.nlm.nih.gov/articles/PMC4964954/).
- Geosci. Model Dev. 13:537-564 (2020), supplément, tables S3 et S4 (https://gmd.copernicus.org/articles/13/537/2020/gmd-13-537-2020-supplement.pdf).
- Bréda N. et al. 2006. Ann. For. Sci. 63:625-644.
- Observatoire des Saisons, protocole (TEMPO, INRAE) ; jardins phénologiques internationaux IPG / PEP725.
