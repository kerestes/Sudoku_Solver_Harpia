# T01 — Squelette du projet et coquille de l'application

**Statut :** non démarrée

## Contexte du projet

« Sudoku Studio » est une application web de Sudoku avec trois écrans :
**Jouer** (9×9 et 16×16, grilles prédéfinies valides avec solution unique et
niveaux de difficulté), **Résoudre** (4×4, 9×9, 16×16, 25×25, trois algorithmes
Dancing Links avec comparaison de performances) et **Vérifier** (validité +
unicité, quatre résultats possibles). Les moteurs algorithmiques doivent être
génériques pour toutes les tailles, exécutés dans des web workers pour ne pas
bloquer l'interface, et interrompables (une interruption n'est jamais une preuve
d'absence de solution ni d'unicité).

Voir `tasks/README.md` pour l'index complet, l'ordre de réalisation et les
décisions d'architecture à respecter.

Le dépôt est actuellement **vide** (uniquement le répertoire `.git`). Cette tâche
crée le squelette du projet.

## Objectif

Mettre en place l'infrastructure du projet (build, lint, tests) et la coquille
de l'application avec la navigation entre les trois écrans (placeholders).

## Exigences techniques

- **Stack** : Vite + React + TypeScript.
- **Outils** : ESLint + Prettier ; Vitest pour les tests.
- **Structure** :
  ```
  src/
    main.tsx
    App.tsx
    styles/
      main.css
    screens/        # PlayScreen.tsx, SolveScreen.tsx, VerifyScreen.tsx (placeholders)
    components/     # composants UI réutilisables (à créer dans les tâches suivantes)
    engine/         # moteurs algorithmiques (TypeScript pur, sans DOM)
    workers/        # web workers (à créer dans T07)
    data/           # grilles prédéfinies en JSON (à créer dans T06)
  scripts/          # scripts hors ligne (générateur de grilles — T06)
  tasks/            # plan de développement
  ```
- L'application doit disposer d'une barre de navigation avec trois onglets :
  **Jouer**, **Résoudre**, **Vérifier**. Chaque onglet affiche un placeholder
  simple (titre + texte « à implémenter »).
- `index.html` : titre « Sudoku Studio ».
- Un thème CSS de base (variables CSS, palette moderne, thème sombre) pour
  orienter le style visuel final.

## Livrables

- `package.json` avec les scripts : `dev`, `build`, `preview`, `test`,
  `test:watch`, `lint`, `format`.
- `vite.config.ts`, `tsconfig.json`, configuration ESLint et Prettier.
- `src/main.tsx`, `src/App.tsx` (navigation à 3 onglets),
  `src/styles/main.css`, `src/screens/*.tsx` (placeholders).
- `README.md` à la racine : description du projet, commandes d'exécution,
  rappel de l'index des tâches (`tasks/README.md`).
- Premier commit du dépôt (baseline).

## Critères d'acceptation

- [ ] `npm install && npm run dev` fonctionne.
- [ ] `npm run build` et `npm test` passent.
- [ ] `npm run lint` ne renvoie aucune erreur.
- [ ] La navigation entre les trois onglets fonctionne (placeholders affichés).
- [ ] Le premier commit est présent dans `git log`.

## Notes pour les sessions suivantes

- Le moteur (`src/engine/`) doit rester du **TypeScript pur** : aucun import
  React ni DOM, afin d'être testable sous Node et utilisable dans des web workers.
- Commit à la fin de la tâche : `T01: squelette du projet`.
