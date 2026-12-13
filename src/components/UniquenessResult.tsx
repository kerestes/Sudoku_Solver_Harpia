import type { UniquenessResult, UniquenessStats } from '../engine/uniqueness'
import { formatDuration } from './PerformanceTable'

/**
 * Affichage du résultat d'une vérification d'unicité pour l'écran « Vérifier » (T10).
 *
 * Quatre résultats sont distingués par un message clair et une couleur :
 * - `invalid` (erreur) : les valeurs initiales contiennent des contradictions ;
 * - `no-solution` (erreur) : aucune solution complète n'existe ;
 * - `unique` (succès) : une solution a été trouvée et l'absence d'une deuxième
 *   a été démontrée ;
 * - `multiple` (avertissement) : au moins deux solutions distinctes existent.
 *
 * L'annulation (`cancelled`) est un résultat non concluant : le message
 * rappelle explicitement qu'elle ne prouve ni l'absence de solution ni
 * l'unicité.
 *
 * Le temps de la recherche est affiché de façon lisible (`formatDuration`).
 */

const RESULT_MESSAGES: Record<UniquenessResult, string> = {
  invalid: 'Grille invalide — les valeurs initiales contiennent des contradictions.',
  'no-solution': 'Aucune solution — le problème n’admet aucune solution complète.',
  unique: 'Solution unique — le problème admet exactement une solution.',
  multiple: 'Solutions multiples — au moins deux solutions distinctes existent.',
  cancelled: 'Recherche interrompue — aucun résultat concluant',
}

export interface UniquenessResultProps {
  /** Résultat de la vérification d'unicité. */
  result: UniquenessResult
  /** Statistiques de la recherche (temps, etc.), si disponibles. */
  stats?: UniquenessStats
}

export default function UniquenessResult({ result, stats }: UniquenessResultProps) {
  return (
    <div className={`verify-status verify-status--${result}`} role="status">
      <span className="verify-status__message">{RESULT_MESSAGES[result]}</span>
      {result === 'cancelled' && (
        <span className="verify-status__note">
          Un résultat interrompu ne prouve pas l’absence de solution ni l’unicité.
        </span>
      )}
      {stats && (
        <span className="verify-status__time">
          {result === 'cancelled'
            ? `Recherche interrompue après ${formatDuration(stats.timeMs)}`
            : `Vérification en ${formatDuration(stats.timeMs)}`}
        </span>
      )}
    </div>
  )
}
