import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/main.css'
import App from './App'
import { SolverRunner } from './workers/runSolver'

// La couche web worker (T07) doit faire partie du graphe de build afin que le
// chunk worker soit émis à la compilation et que son URL soit résolue — ce qui
// est un critère d'acceptation de la T07. Les écrans « Résoudre » / « Vérifier »
// (T09/T10) n'ont pas encore d'import nommé de `SolverRunner`, donc on y attache
// ici une instance (le constructeur est sans effet de bord : il ne crée aucun
// worker) et on la référence (`void`) pour empêcher le tree-shaking du module.
const solverRunner = new SolverRunner()
void solverRunner

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
