# Spécifications : Outil végétation

*État : v0.2 (étapes 1 à 3), 14/12/2026.*

## Finalité

Aider un bureau d'études environnement à choisir les essences et à concevoir les fosses face au changement climatique, puis à estimer l'effet réel des arbres sur le confort (température des feuilles, effet sur l'air) en lien avec l'outil UTCI. Projets d'espaces publics dans toute la France.

## Plan de développement

1. **Socle et scène 3D, sol compris** (v0.1) : scène en voxels avec sous-sol (fosses, couches, compaction, revêtements, paillage, strates), bibliothèque d'essences, tailles pépinières, dessin automatique, projection OMAG.
2. **Bilan hydrique sur une saison** : fichier météo (EPW), impluvium, bilan d'eau par couche de sol avec compaction, transpiration. Sorties : ETR/ETP en continu (comparable à Coolveg) et stress cumulé.
3. **État physiologique et validation** : SurEau simplifié (potentiel foliaire, taux de cavitation), paramètres medfate ; comparaison aux mesures Coolveg.
4. **Croissance et carbone, puis couplage UTCI** : moteur 3-PG, plasticité du houppier selon la lumière, carbone (allométries USDA), base SESAME complète, bilan radiatif de l'outil UTCI.

## Architecture

| Dossier | Contenu |
|---|---|
| `src/physique/` | `essences`, `pepiniere`, `omag`, `ratios`, `sols`, `scene`, `voxels`, `modeles` ; étape 2 : `climat`, `meteo_paris` (généré), `hydro_sol`, `racines`, `bilan` ; `constantes`, `soleil`, `meteo` repris de l'outil UTCI. Sans React. |
| `src/ui/` | `composants` (dont `InfoModele`), `Plan2D`, `VuesVoxels` (coupe et 3D) |
| `src/onglets/` | `SceneTab`, `HydroTab`, `EssencesTab`, `ModelesTab` |

## Scène

- Repère : x vers l'est, y vers le nord, z vers le haut, origine au centre et au niveau du sol fini.
- Surface : grille de maille `cell` (0,25 / 0,5 / 1 m), un type de surface par maille (couches, coefficient de ruissellement, strate éventuelle).
- Sous-sol : tranches de `dz` = 0,1 m jusqu'à `prof`. Dans une fosse, seule la couche de surface du revêtement est conservée, puis le substrat jusqu'au fond de fosse, puis le sol en place.
- Compaction : rectangle × plage de profondeur × densité apparente imposée (sols seulement, pas les structures de chaussée). Un voxel de sol est compacté au-delà du seuil racinaire `daRac` de son matériau.
- Air : tranches d'épaisseur `cell` ; houppier = enveloppe de révolution selon le port de l'essence entre le fût et le sommet, LAD uniforme qui restitue le LAI.
- Volume de sol prospectable par arbre : sol non compacté dans sa fosse, ou sous l'aplomb du houppier jusqu'à 1,5 m s'il est hors fosse.

## Bilan hydrique (étapes 2 et 3)

- Météo horaire : EPW chargé (pluie colonne 34) ou Paris Montsouris 2025-26 intégré ; ETP de référence FAO-56 horaire.
- Sol : van Genuchten – Mualem, terre fine seule pour les mélanges pierreux ; compaction : porosité et Ks réduits.
- Sorties : graphiques journaliers alignés (ETR/ETP et pluie, météo au choix, potentiels et cavitation) avec curseur de date commun ; coupe du sol (réserve relative, θ ou ψ, échelle réglable) avec lecture d'un voxel au survol. Simulation pluriannuelle : chaque année, arbres projetés d'un an (OMAG) et front racinaire avancé, même météo répétée, sans rétroaction du stress (prévue étape 4).
- Partage de l'eau : prélèvements simultanés de toutes les plantes sur le même état du sol, réduction proportionnelle quand un voxel ne peut pas tout fournir ; strate basse répartie selon un profil de Jackson (β = 0,943) ; arbustes isolés : Kc 1,0 × ET0 × projection, zone racinaire cylindrique (β = 0,97).
- Température des feuilles (`src/physique/feuille.js`) : bilan d'énergie des deux faces (Campbell et Norman 1998), transpiration du bilan hydrique, feuille au soleil et feuille moyenne ; sol supposé à la température de l'air en attendant le couplage UTCI.
- Capacité au champ (CC), point de flétrissement (PF) et réserve utile : référence au choix dans l'onglet Bilan hydrique (`src/physique/retention.js`) : Carsel et Parrish 1988 (USDA) ; Bruand et al. 2004 (France, triangle de l'Aisne × densité, CC à pF 2,5 par défaut ou pF 2,0) ; ou saisie par matériau (rapport de sol). La courbe van Genuchten est recalée (α, n) pour passer par CC et PF. Rôles : CC = seuil du drainage ; (θ − PF)/(CC − PF) = réserve relative (état initial, carte, évaporation du sol) ; PF = arrêt de la strate basse ; l'arbre absorbe selon ψsol − ψcollet, sans seuil. Réservoirs en cascade par colonne de voxels, drainage libre au fond.
- Entrées d'eau : pluie × (1 − Cr) par maille, impluvium de chaque fosse (surface amont × 0,9), arrosage hebdomadaire sur la motte des arbres plantés.
- Racines : RLD par voxel, front depuis la motte (vitesse par essence), accessibilité (paroi, structure, compaction NRCS), profil de Jackson ; indicateur de confinement.
- Arbre : transpiration gs × DPV ; prélèvement Σ conductance sol-racine × (ψsol − ψcollet) ; SurEau simplifié (fermeture au P12, réserve, cavitation sans réparation).
- Sorties : ETR/ETP journalier (arbres et strate basse), stress cumulé, ψ de base et minimal, cavitation, carte d'humidité et de racines, bilan d'eau de la scène.
- Comparaison avec Coolveg : `docs/validation_coolveg.md`.
