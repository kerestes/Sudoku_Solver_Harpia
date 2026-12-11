import { regionOf } from './sudoku'

/**
 * Structure de données Dancing Links (algorithme X de Donald Knuth) et
 * construction de la matrice Sudoku.
 *
 * Formulation standard du Sudoku en exact cover, avec **4N² colonnes** :
 *
 *   - colonnes [0, N²)                    : « cellule (r,c) est remplie »  (N² contraintes)
 *   - colonnes [N², 2N²)                  : « la ligne r contient la valeur v » (N × N contraintes)
 *   - colonnes [2N², 3N²)                 : « la colonne c contient la valeur v » (N × N contraintes)
 *   - colonnes [3N², 4N²)                 : « la région k contient la valeur v » (N × N contraintes)
 *
 * Une ligne de la matrice = un candidat (cellule vide (r,c), valeur v). Elle
 * contient 4 entrées, l'une dans chacune des colonnes :
 *
 *   - cellule  (r,c)
 *   - ligne    r, valeur v
 *   - colonne  c, valeur v
 *   - région   k, valeur v
 *
 * Le problème d'exact cover exige que chaque colonne soit couverte exactement
 * une fois : chaque cellule remplie une fois, et chaque ligne/colonne/région
 * contient chaque valeur une fois.
 *
 * Les valeurs données sont pré-appliquées à la construction : les 4 colonnes
 * associées à chaque valeur donnée sont couvertes, ce qui supprime de la
 * matrice tous les candidats incompatibles avec les valeurs données.
 *
 * Nota : une grille valide ne contient au plus une donnée par (ligne, valeur),
 * par (colonne, valeur) et par (région, valeur). Chaque colonne n'est donc
 * couverte au plus une fois : aucun double `cover` (qui corromprait la
 * structure).
 */

/** Ordre d'exploration des candidats d'une colonne. */
export type DLXOrder = 'forward' | 'reverse' | 'random'

/** Statistiques d'une exécution du solveur. */
export interface SolverStats {
  /** Temps réel de l'exécution, en millisecondes. */
  timeMs: number
  /** Nombre de candidats choisis et couverts (y compris ceux annulés par backtracking). */
  candidatesExplored: number
  /** Nombre de retours en arrière (uncover d'une ligne candidate couverte). */
  backtracks: number
}

/** Options du solveur Dancing Links. */
export interface DLXOptions {
  /** Ordre des candidats. Défaut : 'forward'. */
  order?: DLXOrder
  /** Nombre de solutions à chercher. Défaut : 1. */
  maxSolutions?: number
  /** Consultée à chaque point de décision ; si true, la recherche s'arrête en 'cancelled'. */
  cancel?: () => boolean
  /**
   * Générateur aléatoire pour l'ordre 'random' (défaut : Math.random).
   * Utile pour des tests déterministes.
   */
  rng?: () => number
}

/** Résultat d'une exécution du solveur. */
export interface DLXResult {
  /** 'solved' si au moins une solution a été trouvée, 'no-solution' sinon, 'cancelled' si annulée. */
  status: 'solved' | 'no-solution' | 'cancelled'
  /**
   * 1 à maxSolutions solutions, ou null si aucune.
   *
   * Représentation : tableau de tableaux. Chaque solution est un tableau plat
   * `number[]` de longueur N² (0 = vide, sinon 1..N), cohérent avec le modèle
   * de la tâche T02. (Choix documenté : grille plate, pas de tableau de
   * tableaux N×N — les écrans convertiront.)
   */
  solutions: number[][] | null
  stats: SolverStats
}

/**
 * Nœud d'une liste circulaire double de la structure Dancing Links.
 *
 * - `L` / `R` : liste des entrées d'une ligne (ou liste des en-têtes de colonnes).
 * - `U` / `D` : liste des lignes d'une colonne.
 */
export class DLXNode {
  /** Pointeur vers l'élément précédent dans la liste L-R. */
  L: DLXNode
  /** Pointeur vers l'élément suivant dans la liste L-R. */
  R: DLXNode
  /** Pointeur vers la ligne précédente dans la liste U-D. */
  U: DLXNode
  /** Pointeur vers la ligne suivante dans la liste U-D. */
  D: DLXNode
  /** En-tête de la colonne à laquelle ce nœud appartient. */
  col: DLXNode
  /**
   * Pour un en-tête de colonne : index de la colonne (0..4N²-1).
   * Pour un nœud de ligne : valeur du Sudoku associée (1..N).
   */
  val: number
  /**
   * Pour un nœud de ligne : index de la cellule (0..N²-1).
   * Pour un en-tête de colonne : -1.
   */
  cell: number
  /** Pour un en-tête de colonne : nombre de lignes restantes dans la colonne. */
  size: number
  /** Pour un en-tête de colonne : marque la colonne comme couverte. */
  covered?: boolean

  constructor(col: DLXNode, val: number, cell: number) {
    this.col = col
    this.val = val
    this.cell = cell
    this.L = col
    this.R = col
    this.U = col
    this.D = col
    this.size = 0
  }
}

/**
 * Structure Dancing Links : en-tête racine, liste circulaire des en-têtes de
 * colonnes, et opérations cover/uncover réversibles (implémentation de Knuth).
 */
export class DLX {
  /** En-tête racine : liste circulaire des en-têtes de colonnes. */
  readonly root: DLXNode
  /** En-têtes de colonnes, dans l'ordre d'indexation. */
  readonly columns: DLXNode[]
  /** Taille du Sudoku N (utilisée pour calculer les indices de colonnes). */
  readonly size: number

  constructor(numColumns: number, size: number) {
    const root = new DLXNode(undefined as unknown as DLXNode, 0, -1)
    root.L = root
    root.R = root
    root.U = root
    root.D = root
    root.col = root
    this.root = root
    this.columns = []
    this.size = size
    for (let i = 0; i < numColumns; i++) {
      const header = new DLXNode(root, i, -1)
      // En-tête de colonne : U/D auto-référents (colonne vide → la liste
      // verticale pointe sur elle-même). L/R s'insèrent dans la liste circulaire
      // des colonnes portée par root.
      header.U = header
      header.D = header
      header.L = root.L
      header.R = root
      root.L.R = header
      root.L = header
      this.columns.push(header)
    }
  }

  /** Index de la colonne « cellule (r,c) ». */
  static cellCol(r: number, c: number, size: number): number {
    return r * size + c
  }

  /** Index de la colonne « la ligne r contient la valeur v » (v en 1..N). */
  static rowValCol(r: number, v: number, size: number): number {
    return size * size + r * size + (v - 1)
  }

  /** Index de la colonne « la colonne c contient la valeur v » (v en 1..N). */
  static colValCol(c: number, v: number, size: number): number {
    return 2 * size * size + c * size + (v - 1)
  }

  /** Index de la colonne « la région k contient la valeur v » (v en 1..N). */
  static regionValCol(k: number, v: number, size: number): number {
    return 3 * size * size + k * size + (v - 1)
  }

  /**
   * Ajoute une ligne (candidat) pour la cellule (r, c) et la valeur `value` :
   * un nœud dans chacune des 4 colonnes associées à ce candidat.
   *
   * @returns Le premier nœud de la ligne (pour itérer la ligne via L/R).
   */
  addRow(r: number, c: number, value: number, size: number): DLXNode {
    const region = regionOf(r, c, size)
    const cols = [
      this.columns[DLX.cellCol(r, c, size)],
      this.columns[DLX.rowValCol(r, value, size)],
      this.columns[DLX.colValCol(c, value, size)],
      this.columns[DLX.regionValCol(region, value, size)],
    ]
    const nodes = cols.map((col) => {
      const node = new DLXNode(col, value, r * size + c)
      // Insère le nœud en tête de la liste U-D de la colonne.
      node.U = col.U
      node.D = col
      col.U.D = node
      col.U = node
      col.size++
      return node
    })
    // Relie les nœuds en cycle L/R (ordre : cellule, ligne, colonne, région).
    for (let i = 0; i < nodes.length; i++) {
      nodes[i].L = nodes[(i + nodes.length - 1) % nodes.length]
      nodes[i].R = nodes[(i + 1) % nodes.length]
    }
    return nodes[0]
  }

  /**
   * Construit la matrice d'un Sudoku de taille N à partir d'une grille
   * (tableau plat N², 0 = vide).
   *
   * - Une ligne par candidat (cellule vide, valeur).
   * - Les valeurs données sont pré-appliquées : les 4 colonnes associées à
   *   chaque valeur donnée sont couvertes, supprimant les candidats
   *   incompatibles.
   *
   * @throws {TypeError} si `size` n'est pas une taille de Sudoku valide.
   */
  static buildSudoku(grid: number[], size: number): DLX {
    const dlx = new DLX(4 * size * size, size)
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r * size + c] !== 0) {
          continue
        }
        for (let value = 1; value <= size; value++) {
          dlx.addRow(r, c, value, size)
        }
      }
    }
    // Pré-application des valeurs données : on couvre les 4 colonnes de
    // chacune. Les candidats incompatibles sont alors supprimés de la matrice.
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const value = grid[r * size + c]
        if (value === 0) {
          continue
        }
        const region = regionOf(r, c, size)
        dlx.cover(dlx.columns[DLX.cellCol(r, c, size)]) // cellule
        dlx.cover(dlx.columns[DLX.rowValCol(r, value, size)]) // ligne, valeur
        dlx.cover(dlx.columns[DLX.colValCol(c, value, size)]) // colonne, valeur
        dlx.cover(dlx.columns[DLX.regionValCol(region, value, size)]) // région, valeur
      }
    }
    return dlx
  }

  /**
   * Recouvre la colonne `col` (algorithme X) : retire la colonne de la liste
   * des colonnes et retire de leurs colonnes respectives toutes les lignes qui
   * s'y rattachent. L'opération est réversible par `uncover`.
   *
   * @throws {Error} si la colonne est déjà couverte (double cover).
   */
  cover(col: DLXNode): void {
    // Garde-fou : un double cover corromprait la structure et ferait boucler
    // indéfiniment la recherche ; on échoue rapidement à la place.
    if (col.covered) {
      throw new Error("cover : tentative de double cover d'une colonne")
    }
    col.covered = true
    col.R.L = col.L
    col.L.R = col.R
    let r = col.D
    while (r !== col) {
      let c = r.R
      while (c !== r) {
        c.U.D = c.D
        c.D.U = c.U
        c.col.size--
        c = c.R
      }
      r = r.D
    }
  }

  /**
   * Restore la colonne `col` : inverse exactement de `cover` (les lignes et
   * les entrées supprimées sont re-rattachées).
   */
  uncover(col: DLXNode): void {
    col.covered = false
    col.R.L = col
    col.L.R = col
    let r = col.U
    while (r !== col) {
      let c = r.L
      while (c !== r) {
        c.col.size++
        c.D.U = c
        c.U.D = c
        c = c.L
      }
      r = r.U
    }
  }

  /**
   * Choisit un candidat : recouvre les colonnes d'une ligne.
   *
   * La colonne d'où la ligne a été sélectionnée est déjà couverte par le
   * solveur ; `skipCol` permet de l'exclure pour éviter un double cover
   * (qui corromprait la structure et les compteurs de taille).
   */
  coverRow(row: DLXNode, skipCol?: DLXNode): void {
    let c = row.R
    while (c !== row) {
      if (c.col !== skipCol) {
        this.cover(c.col)
      }
      c = c.R
    }
  }

  /**
   * Restaure les colonnes d'une ligne (inverse de `coverRow`), avec la même
   * exclusion de `skipCol`.
   */
  uncoverRow(row: DLXNode, skipCol?: DLXNode): void {
    let c = row.L
    while (c !== row) {
      if (c.col !== skipCol) {
        this.uncover(c.col)
      }
      c = c.L
    }
  }

  /**
   * Sélectionne la colonne non couverte avec le plus petit nombre de lignes
   * restantes (heuristique minimum remaining values). En cas d'égalité, la
   * première de la liste des colonnes est retenue (deterministe).
   *
   * @throws {Error} si toutes les colonnes sont couvertes.
   */
  selectColumn(): DLXNode {
    let best: DLXNode | null = null
    let bestSize = Infinity
    for (let c = this.root.R; c !== this.root; c = c.R) {
      if (c.size < bestSize) {
        bestSize = c.size
        best = c
      }
    }
    if (best === null) {
      throw new Error('selectColumn : toutes les colonnes sont couvertes')
    }
    return best
  }

  /**
   * Retourne les lignes d'une colonne dans l'ordre demandé :
   *
   * - 'forward' : ordre naturel (ordre de construction)
   * - 'reverse' : ordre inverse
   * - 'random' : permutation aléatoire des lignes disponibles (via `rng`)
   */
  rowsInOrder(col: DLXNode, order: DLXOrder, rng: () => number): DLXNode[] {
    const rows: DLXNode[] = []
    if (order === 'reverse') {
      for (let r = col.U; r !== col; r = r.U) {
        rows.push(r)
      }
    } else {
      for (let r = col.D; r !== col; r = r.D) {
        rows.push(r)
      }
      if (order === 'random') {
        shuffle(rows, rng)
      }
    }
    return rows
  }
}

/** Permutation de Fisher-Yates avec un générateur aléatoire fourni. */
function shuffle<T>(arr: T[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
}
