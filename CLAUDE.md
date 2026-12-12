# Consignes pour Claude : Outil végétation

## Contexte

- Utilisateur : Michaël, bureau d'études environnement (études bioclimatiques d'espaces publics, avec paysagistes et BET VRD). **Répondre en français.**
- Outil : application React qui simule, pour des arbres et arbustes urbains, l'état hydrique sur une saison, puis la croissance et le stockage carbone, selon le sol, la fosse, la compaction, les revêtements, la météo et l'ensoleillement.
- Lire `docs/specifications.md` avant toute modification ; le plan en 4 étapes y figure.
- **Outil UTCI** (`michael-nha/Outil-UTCI`) : on s'en inspire et on en reprend des modules (`constantes`, `soleil`, `meteo`), mais **on ne le modifie jamais depuis ce dépôt**. Il évolue de son côté ; le couplage se décidera plus tard.

## Règle des modèles

- Chaque modèle utilisé a une entrée dans `src/physique/modeles.js` (titre, pourquoi, source, limites) et une infobulle `<InfoModele id="…" />` à l'endroit où l'interface montre son résultat.
- Les valeurs provisoires (essences, sols) sont signalées comme telles dans l'interface et dans le code.

## Règles de code (identiques à l'outil UTCI)

- `src/physique/` ne doit **jamais** importer React ni `src/ui` : testable sous Node.
- Les imports locaux portent leur extension (`./scene.js`, `./Plan2D.jsx`).
- **Pas de nom de déclaration en double entre modules** : `scripts/livrables.mjs` recompose un fichier unique pour l'artifact.
- Interface : pas de classes Tailwind à valeurs libres hors de celles déclarées dans `ARB_CSS` (`src/ui/composants.jsx`) ; les grilles s'écrivent en `style={{display:"grid", gridTemplateColumns:…}}`.
- Textes de l'interface en français, unités SI, virgule décimale dans les textes.
- Ne pas modifier `livrables/` à la main : généré par `npm run build`.

## Vérifications avant de rendre la main

```bash
npm run test:physique   # rapide
npm test                # complet : build et tests d'interface (Chromium sans écran ; CHROME=/chemin/chrome si besoin)
```

Regarder les captures de `tests/ui/captures/` quand la disposition change.

## Git

- Un commit par évolution, message en français qui décrit le changement pour l'utilisateur ; une ligne au journal (`docs/journal_versions.md`) pour toute version livrée.
- Auteur des commits : `michael-nha <michael-nha@users.noreply.github.com>`. **Ne jamais utiliser ni publier l'adresse e-mail personnelle de l'utilisateur.**
