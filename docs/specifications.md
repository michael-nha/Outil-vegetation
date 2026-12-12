# Spécifications : Outil végétation

*État : v0.1 (étape 1), 12/12/2026.*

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
| `src/physique/` | `essences`, `pepiniere`, `omag`, `sols`, `scene`, `voxels`, `modeles` ; `constantes`, `soleil`, `meteo` repris de l'outil UTCI. Sans React. |
| `src/ui/` | `composants` (dont `InfoModele`), `Plan2D`, `VuesVoxels` (coupe et 3D) |
| `src/onglets/` | `SceneTab`, `EssencesTab`, `ModelesTab` |

## Scène

- Repère : x vers l'est, y vers le nord, z vers le haut, origine au centre et au niveau du sol fini.
- Surface : grille de maille `cell` (0,25 / 0,5 / 1 m), un type de surface par maille (couches, coefficient de ruissellement, strate éventuelle).
- Sous-sol : tranches de `dz` = 0,1 m jusqu'à `prof`. Dans une fosse, seule la couche de surface du revêtement est conservée, puis le substrat jusqu'au fond de fosse, puis le sol en place.
- Compaction : rectangle × plage de profondeur × densité apparente imposée (sols seulement, pas les structures de chaussée). Un voxel de sol est compacté au-delà du seuil racinaire `daRac` de son matériau.
- Air : tranches d'épaisseur `cell` ; houppier = enveloppe de révolution selon le port de l'essence entre le fût et le sommet, LAD uniforme qui restitue le LAI.
- Volume de sol prospectable par arbre : sol non compacté dans sa fosse, ou sous l'aplomb du houppier jusqu'à 1,5 m s'il est hors fosse.
