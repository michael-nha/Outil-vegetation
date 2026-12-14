# Comparaison avec Coolveg (étape 3)

*14/12/2026. Script de reproduction : cas décrits ci-dessous, météo intégrée Paris Montsouris 2025-26.*

## Ce que fournit Coolveg

Le rapport Coolveg (CEREMA, synthèse 35 p., 2020) donne des rapports ETR/ETP calculés par le modèle hydrologique MARIE pour le Mail Finot (village olympique), au climat 2050 projeté par Météo-France, pour une strate haute (racines jusqu'à 2 m) et une strate basse (racines de 20 à 70 cm). Le tableau 3 donne les cumuls pendant une canicule :

| Zone | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| ETR/ETP strate haute | 0,92 | 0,73 | 0,89 | 0,66 | 0,32 |
| ETR/ETP strate basse | 0,78 | 0,45 | 0,38 | 0,34 | 0,64 |

**Ce ne sont pas des mesures** : ce sont des résultats d'un autre modèle, sur un autre climat (2050), avec des sols et des surfaces d'alimentation que le rapport ne détaille pas. Les séries temporelles ne sont disponibles que sous forme de figures. Une comparaison chiffrée stricte n'est donc pas possible ; on compare les ordres de grandeur et les comportements.

## Cas simulés avec l'outil

Pleine terre couverte de prairie (strate basse, racines 0,5 m), un orme existant de 12 m (strate haute, racines jusqu'à 2 m), saison du 1er avril au 30 septembre 2026, réserve pleine au départ, sans arrosage ni impluvium. Semaine la plus chaude de l'année : 21-27 juin (31,3 °C de moyenne).

| Sol | ETR/ETP arbre, semaine chaude | ETR/ETP strate basse, semaine chaude | ETR/ETP arbre, saison | Cavitation max |
|---|---|---|---|---|
| Remblai sur limon | 0,57 | 0,01 | 0,69 | 28 % |
| Limon naturel | 0,97 | 0,03 | 0,93 | 8 % |

## Ce qui concorde

- La strate haute, aux racines profondes, est **moins limitée** que la strate basse pendant les périodes sèches, comme dans Coolveg (explication du rapport : réserve plus grande).
- Les rapports de la strate haute pendant la canicule (0,57 à 0,97) sont **dans la plage de Coolveg** (0,32 à 0,92).
- Un sol plus pauvre en eau (remblai) dégrade nettement la strate haute, comme les zones 2, 4 et 5 de Coolveg.

## Ce qui diffère

- La **strate basse** est beaucoup plus limitée dans l'outil (0,01 à 0,03 contre 0,34 à 0,78). L'année 2026 de Paris Montsouris est très sèche au printemps (6 mm en avril, 21 mm en juin, 5 mm en juillet) ; la strate basse épuise sa réserve de 30 à 50 cm dès juin. Le climat 2050 de Coolveg, ses surfaces d'alimentation et ses sols ne sont pas connus : l'écart ne peut pas être attribué à l'un ou l'autre.
- Coolveg note que la strate haute **reste stressée après la canicule**, faute de recharge. Dans l'outil, elle se rétablit en septembre (0,98 dans le cas « remblai ») grâce aux 40 mm d'août et 37 mm de septembre.

## Pour une vraie validation

Il faudrait, auprès du CEREMA : la météo horaire utilisée par MARIE, les paramètres de sol (θr, θs, α, n, Ks) et de végétation (LAI, résistance stomatique, profils racinaires) de chaque zone, et les séries ETR/ETP. Avec ces entrées, l'outil peut être confronté à MARIE zone par zone. Des mesures de flux de sève ou de potentiel de base sur arbres d'alignement seraient encore préférables.
