# Sudoku Studio

Application web de Sudoku avec trois écrans :

- **Jouer** — Sudoku 9×9 et 16×16 avec grilles prédéfinies valides (solution
  unique) et niveaux de difficulté.
- **Résoudre** — Sudoku 4×4, 9×9, 16×16, 25×25 avec trois algorithmes Dancing
  Links et comparaison de performances.
- **Vérifier** — validité et unicité, quatre résultats possibles (invalide,
  aucune solution, solution unique, solutions multiples).

Les moteurs algorithmiques sont génériques pour toutes les tailles, s'exécutent
dans des web workers pour ne pas bloquer l'interface, et sont interrompables.

## Commandes

| Commande               | Description                             |
| ---------------------- | --------------------------------------- |
| `npm install`          | Installe les dépendances                |
| `npm run dev`          | Serveur de développement (Vite)         |
| `npm run build`        | Build de production (type-check + Vite) |
| `npm run preview`      | Prévisualise le build de production     |
| `npm test`             | Exécute les tests (Vitest)              |
| `npm run test:watch`   | Exécute les tests en mode watch         |
| `npm run lint`         | Analyse statique (ESLint)               |
| `npm run format`       | Formate le code (Prettier)              |
| `npm run format:check` | Vérifie le formatage (Prettier)         |

## Structure

```
src/
  main.tsx
  App.tsx           # navigation entre les trois écrans
  styles/           # feuilles de style (thème de base)
  screens/          # écrans : PlayScreen, SolveScreen, VerifyScreen
  components/       # composants UI réutilisables
  engine/           # moteurs algorithmiques (TypeScript pur, sans DOM)
  workers/          # web workers
  data/             # grilles prédéfinies (JSON)
scripts/            # scripts hors ligne (générateur de grilles)
tasks/              # plan de développement
```

## Plan de développement

Voir [tasks/README.md](tasks/README.md) pour l'index complet des tâches,
l'ordre de réalisation et les décisions d'architecture.
