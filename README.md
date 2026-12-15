# Outil végétation · arbres urbains

Outil d'aide à la conception pour les espaces publics : il simule, pour un ou plusieurs arbres et arbustes, l'état hydrique sur une saison, la croissance et le stockage de carbone, selon la fosse, le sol, la compaction, les revêtements, l'impluvium, la météo et l'ensoleillement.

## Utilisation

- Version autonome : ouvrir `livrables/Outil-vegetation.html` (double-clic, hors ligne).
- Développement : `npm install`, puis `npm run dev`.

## État (v0.5, étapes 1 à 3)

- **Scène** : plan 2D pour planter des arbres (tige par force, cépée, ou existant avec dimensions relevées), placer des arbustes, peindre les revêtements (enrobé, pavés, paillages, gazon, prairie, massif…), dessiner des fosses et des zones compactées ; coupe verticale et vue 3D en voxels avec écorché du sol.
- **Essences** : 37 essences courantes en France, avec port, dimensions adultes, LAI et paramètres de croissance OMAG (valeurs provisoires) ; projection de croissance.
- **Bilan hydrique** : simulation horaire d'une saison (météo EPW ou Paris intégré, impluvium, arrosage) : ETR/ETP des arbres et de la strate basse, stress cumulé, potentiels hydriques et cavitation (SurEau simplifié), humidité du sol et racines par voxel. Réserve utile des sols selon Bruand et al. 2004 (sols de France), Carsel et Parrish, ou valeurs saisies.
- **Modèles** : chaque modèle est documenté (pourquoi, source, limites) et rappelé par une infobulle.

Le plan de développement est dans `docs/specifications.md`. Les réponses aux questions de méthode (CC/PF, ETP, partage de l'eau, phénologie, LAI, couplage UTCI, températures) sont dans `docs/questions_reponses.md`.
