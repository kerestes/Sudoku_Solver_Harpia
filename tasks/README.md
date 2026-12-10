# Plan de développement — Sudoku Studio

Ce répertoire `tasks/` contient la décomposition du projet en tâches.

**Règle d'or :** chaque tâche est exécutée dans une **session indépendante**, sans
accès à l'historique des conversations précédentes. Chaque fichier de tâche est
donc **autonome** : il contient tout le contexte nécessaire pour être exécuté
tel quel.

## Comment utiliser ce plan

1. Lire ce fichier pour comprendre l'ensemble et l'ordre.
2. Ouvrir le fichier de la **tâche suivante** (celle dont le statut est
   « non démarrée » et qui n'a pas de dépendance non remplie).
3. À l'intérieur d'une session de tâche :
   - Lire d'abord ce `README.md` puis ce fichier de tâche.
   - Inspecter le code déjà présent dans le dépôt (`git log --oneline` indique les
     tâches déjà terminées ; `ls src/` montre l'état actuel).
   - Implémenter la tâche.
   - À la fin : lancer les tests (`npm test`), `npm run lint`, `npm run build`,
     puis faire un commit (`git add -A && git commit -m "T0X: <titre>"`).

## Objectif général du projet

Développer une application web **« Sudoku Studio »** comportant trois écrans :

1. **Jouer** — jouer au Sudoku 9×9 et 16×16 avec des grilles prédéfinies valides
   (solution unique) et plusieurs niveaux de difficulté.
2. **Résoudre** — résoudre un Sudoku (4×4, 9×9, 16×16, 25×25) avec trois
   algorithmes Dancing Links (récursif, non récursif, parallèle non récursif)
   et comparer leurs performances.
3. **Vérifier** — vérifier la validité et l'unicité d'un Sudoku et distinguer
   quatre résultats : invalide, aucune solution, solution unique, solutions
   multiples.

**Exigences transverses :**
- Moteurs algorithmiques génériques pour toutes les tailles (4/9/16/25), sans
  réimplémenter par taille.
- Capacité à traiter des problèmes difficiles en 16×16 et 25×25.
- Les calculs longs ne doivent pas bloquer l'interface (web workers).
- Recherche interrompable ; une recherche interrompue **ne doit jamais** être
  considérée comme une preuve d'absence de solution ni d'unicité.
- Plusieurs résolutions successives sans redémarrer l'application.
- Interface moderne, intuitive et agréable ; application fonctionnelle,
  performante et maintenable.

## Ordre de réalisation

| N° | Tâche | Dépend de | Statut |
|----|-------|-----------|--------|
| T01 | Squelette du projet (Vite + React + TS) | — | non démarrée |
| T02 | Modèle Sudoku et validation | T01 | non démarrée |
| T03 | Dancing Links — cœur (récursif + non récursif) | T02 | non démarrée |
| T04 | Dancing Links parallèle non récursif | T03 | non démarrée |
| T05 | Solveur d'unicité (4 résultats) | T03 | non démarrée |
| T06 | Générateur de grilles et données prédéfinies | T03, T05 | non démarrée |
| T07 | Couche web workers | T03, T04, T05 | non démarrée |
| T08 | Écran « Jouer » | T02, T06 | non démarrée |
| T09 | Écran « Résoudre » | T03, T04, T06, T07 | non démarrée |
| T10 | Écran « Vérifier » | T05, T06, T07 | non démarrée |
| T11 | Intégration, performances, polish, documentation | T08, T09, T10 | non démarrée |

## Décisions d'architecture (à respecter)

- **Frontend** : Vite + React + TypeScript. Style en CSS pur (variables CSS),
  pas de framework CSS.
- **Moteurs** : TypeScript pur dans `src/engine/`, **sans** dépendance React ni
  DOM (testable sous Node, utilisable dans des web workers).
- **Perf** : les recherches s'exécutent dans des web workers (`src/workers/`)
  pour ne pas bloquer l'interface.
- **Format de grille** : tableau plat `number[]` de longueur N² ; `0` = vide,
  sinon `1..N`. En texte : chaîne de chiffres, `0`/`.`/`-` = vide.
- **Ordre des candidats dans le DLX** : paramétrable `'forward'` / `'reverse'` /
  `'random'`.
- **Statistiques** (par exécution) : `timeMs`, `candidatesExplored` (nombre de
  candidats choisis/couverts), `backtracks` (nombre de retours en arrière).
- **Format des données prédéfinies** : JSON, `{ size, difficulty, grid, solution }`
  où `grid`/`solution` sont des chaînes de chiffres (0 = vide).

## Conventions

- Les identifiants de code sont en anglais (camelCase / kebab-case selon le
  contexte). Les fichiers de tâche sont en français.
- Les tests unitaires vivent dans `src/**/*.test.ts` et s'exécutent via
  `npm test` (Vitest).
- Un commit par tâche (ou plus).
- Le code doit être lisible et maintenable : fonctions pures, modules séparés,
  pas de logique métier dans les composants React.
