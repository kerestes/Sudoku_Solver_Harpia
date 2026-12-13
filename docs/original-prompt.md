# Exact prompts used in the experiments

This document preserves **the exact user prompts** sent during the two
completed experiments, in their original language (French), together
with an English translation for accessibility. The translations are
translations: in case of any discrepancy, the French text — verified
byte-for-byte against the archived session exports — is authoritative.
Original prompts are reproduced unchanged, including their language,
accents, and line breaks.

Provenance (first occurrence of each prompt in the archived exports):

| Prompt | First sent in |
|---|---|
| 1. Common specification | One-shot `sessions/00-one-shot.json`; task-based planning `sessions/00-planning.json` |
| 2. Task-organisation appendix | Task-based planning only (appended to prompt 1) |
| 3. Per-task start prompt | Each task session T01–T11 (`sessions/01-*.json` … `11-*.json`), with the task's file name substituted |
| 4. T03 corrective prompt | Task-based T03 session, second user message |
| 5. T06 scope-clarification prompt | Task-based T06 session, second user message |
| (operational "continue", T04) | Task-based T04 session, second user message — reproduced in `task_based_prompt/incidents.md`; it contains no instructions beyond continuing |

SHA-256 (UTF-8) of the French texts:
prompt 1 `ee71582686a5b9fbf04df3fdfb46054aec32f46fc5353ac31820e276eb09783b` ·
prompt 2 `71f405e825965e6606b21d83e98f10795bc361ba89c717d94ca718d61e3a5393` ·
prompt 3 as sent for T01 `8f534ebffe393381834534768aeb8ab11dd76ef9fcb7e3832a34ddc760e238c8` ·
prompt 4 `e2f70012ff619d4af9a4fc8c5822ac9c0454c861f580024dcc31b054e8e758e0` ·
prompt 5 `f196cc5b698aa84ebff714606debc98fb94407739a98f46b21ce6d5f5fd8fc42`.

---

## 1. Common specification (both experiments)

Sent as the sole initial prompt of the one-shot experiment, and as the
first part of the initial prompt of the task-based experiment.

### 1a. Original French text (verbatim)

````text
# Sudoku Studio

Je voudrais développer une application web de Sudoku permettant de jouer, de résoudre des grilles et d'étudier différentes stratégies de résolution algorithmique.

L'application doit comporter trois écrans principaux.

## 1. Jouer au Sudoku

Le premier écran permet à l'utilisateur de jouer au Sudoku.

Deux dimensions doivent être proposées :

- 9×9, avec des régions de 3×3.
- 16×16, avec des régions de 4×4.

L'application doit disposer d'un ensemble de grilles prédéfinies conservées en mémoire, avec plusieurs niveaux de difficulté pour chaque dimension.

Ces grilles doivent être valides et posséder une solution unique.

L'utilisateur peut sélectionner une dimension, choisir une difficulté, commencer une nouvelle partie et remplir les cases libres.

Les valeurs initiales ne doivent pas être modifiables.

L'application doit permettre de détecter les erreurs et de reconnaître une grille correctement complétée.

## 2. Résoudre un Sudoku

Le deuxième écran permet à l'utilisateur de saisir une grille de Sudoku, de charger une grille prédéfinie ou d'importer une grille depuis un fichier.

Le moteur de résolution doit prendre en charge les dimensions suivantes :

- 4×4.
- 9×9.
- 16×16.
- 25×25.

Je souhaite pouvoir choisir entre trois algorithmes de résolution.

### Dancing Links récursif

Une implémentation de l'algorithme X de Donald Knuth utilisant la structure de données Dancing Links (DLX).

L'objectif est de trouver une première solution valide.

### Dancing Links non récursif

Une variante du Dancing Links dans laquelle le processus de recherche et de backtracking est entièrement non récursif.

Cette variante doit conserver les propriétés fondamentales du Dancing Links, notamment les opérations réversibles de suppression et de restauration des liens pendant l'exploration des possibilités.

Elle doit résoudre les mêmes problèmes que la version récursive.

### Dancing Links parallèle non récursif

Cette variante doit exécuter simultanément deux recherches Dancing Links non récursives sur le même Sudoku.

Chaque recherche possède sa propre structure de données indépendante.

Les deux recherches explorent les possibilités dans des ordres opposés :

- La première parcourt les candidats dans l'ordre direct.
- La deuxième parcourt les candidats dans l'ordre inverse.

L'idée est qu'une recherche puisse trouver rapidement une solution alors que l'autre explore encore des branches infructueuses.

Il ne s'agit pas de diviser le plateau en deux parties ni de limiter chaque moteur à une moitié des possibilités.

Dès que l'une des recherches trouve une solution valide, l'autre doit être interrompue et ses ressources libérées.

L'utilisateur doit pouvoir comparer les performances des trois algorithmes sur une même grille.

Pour chaque exécution, je souhaite connaître au minimum le temps de résolution, le nombre de possibilités explorées et le nombre de retours en arrière.

## 3. Vérifier la validité et l'unicité d'un Sudoku

Le troisième écran permet à l'utilisateur de vérifier une grille de Sudoku, qu'elle soit complète ou partiellement remplie.

Les dimensions prises en charge sont également 4×4, 9×9, 16×16 et 25×25.

L'objectif n'est pas simplement de trouver une solution, mais de déterminer si le problème proposé possède une solution unique.

Je souhaite utiliser une variante non récursive du Dancing Links capable de poursuivre l'exploration après avoir trouvé une première solution.

Quatre résultats doivent être distingués :

- Grille invalide : les valeurs initiales contiennent des contradictions.
- Aucune solution : les valeurs initiales ne contiennent pas de contradiction immédiate, mais aucune solution complète n'existe.
- Solution unique : une solution a été trouvée et l'absence d'une deuxième solution a été démontrée.
- Solutions multiples : au moins deux solutions distinctes existent.

Il n'est pas nécessaire de compter toutes les solutions possibles. La recherche doit s'arrêter dès qu'une deuxième solution distincte est trouvée.

Lorsque deux solutions existent, l'application doit permettre de les visualiser et de mettre en évidence les différences entre elles.

Je souhaite également connaître le temps nécessaire pour déterminer le résultat.

## Exigences communes

Les moteurs algorithmiques doivent être génériques et fonctionner avec les différentes dimensions de Sudoku, sans nécessiter une nouvelle implémentation pour chaque taille.

L'application doit notamment être capable de traiter des problèmes difficiles en 16×16 et en 25×25.

Les calculs potentiellement longs ne doivent pas bloquer l'interface.

L'utilisateur doit pouvoir interrompre une recherche en cours. Une recherche interrompue ne doit jamais être considérée comme une preuve d'absence de solution ou d'unicité.

Il doit être possible de lancer plusieurs résolutions successives sans devoir redémarrer l'application.

Je souhaite une interface moderne, intuitive et agréable, ainsi qu'une application fonctionnelle, performante et maintenable.

Le choix des technologies, de l'architecture et de l'organisation du projet est libre.
````

### 1b. English translation

````text
# Sudoku Studio

I would like to develop a web Sudoku application that allows playing Sudoku, solving grids, and studying different algorithmic solution strategies.

The application must have three main screens.

## 1. Playing Sudoku

The first screen allows the user to play Sudoku.

Two sizes must be offered:

- 9x9, with 3x3 regions.
- 16x16, with 4x4 regions.

The application must have a set of predefined grids stored in memory, with several difficulty levels for each size.

These grids must be valid and have a unique solution.

The user can select a size, choose a difficulty, start a new game, and fill in the free cells.

The initial values must not be editable.

The application must allow errors to be detected and a correctly completed grid to be recognized.

## 2. Solving a Sudoku

The second screen allows the user to enter a Sudoku grid, load a predefined grid, or import a grid from a file.

The solving engine must support the following sizes:

- 4x4.
- 9x9.
- 16x16.
- 25x25.

I would like to be able to choose between three solving algorithms.

### Recursive Dancing Links

An implementation of Donald Knuth's Algorithm X using the Dancing Links (DLX) data structure.

The goal is to find a first valid solution.

### Non-recursive Dancing Links

A variant of Dancing Links in which the search and backtracking process is entirely non-recursive.

This variant must preserve the fundamental properties of Dancing Links, in particular the reversible operations of removing and restoring links during exploration of possibilities.

It must solve the same problems as the recursive version.

### Parallel non-recursive Dancing Links

This variant must simultaneously execute two non-recursive Dancing Links searches on the same Sudoku.

Each search has its own independent data structure.

The two searches explore possibilities in opposite orders:

- The first iterates over candidates in forward order.
- The second iterates over candidates in reverse order.

The idea is that one search may quickly find a solution while the other is still exploring fruitless branches.

This is not a matter of dividing the board into two parts, nor of limiting each engine to half of the possibilities.

As soon as one of the searches finds a valid solution, the other must be interrupted and its resources released.

The user must be able to compare the performance of the three algorithms on the same grid.

For each execution, I would like to know at minimum the solving time, the number of possibilities explored, and the number of backtracks.

## 3. Verifying the validity and uniqueness of a Sudoku

The third screen allows the user to verify a Sudoku grid, whether it is complete or partially filled.

The supported sizes are also 4x4, 9x9, 16x16, and 25x25.

The goal is not simply to find a solution, but to determine whether the proposed problem has a unique solution.

I would like to use a non-recursive variant of Dancing Links capable of continuing exploration after having found a first solution.

Four results must be distinguished:

- Invalid grid: the initial values contain contradictions.
- No solution: the initial values contain no immediate contradiction, but no complete solution exists.
- Unique solution: a solution has been found and the absence of a second solution has been demonstrated.
- Multiple solutions: at least two distinct solutions exist.

It is not necessary to count all possible solutions. The search must stop as soon as a second distinct solution is found.

When two solutions exist, the application must allow them to be viewed and the differences between them to be highlighted.

I would also like to know the time needed to determine the result.

## Common requirements

The algorithmic engines must be generic and work with the different Sudoku sizes, without requiring a new implementation for each size.

The application must in particular be able to handle difficult problems in 16x16 and 25x25.

Potentially long computations must not block the interface.

The user must be able to interrupt a search in progress. An interrupted search must never be considered proof of absence of a solution or of uniqueness.

It must be possible to launch several successive solves without having to restart the application.

I would like a modern, intuitive, and pleasant interface, as well as a functional, performant, and maintainable application.

The choice of technologies, architecture, and project organization is free.
````

---

## 2. Additional initial prompt — task-based planning session only

Appended directly after prompt 1, so that the first task-based session
performed planning only.

### 2a. Original French text (verbatim)

````text
## Organisation du développement par tâches

Avant de commencer l'implémentation, analyse l'ensemble des exigences du projet et décompose le développement en autant de tâches que tu juges nécessaires.

Crée un répertoire `tasks/` à la racine du projet et enregistre chaque tâche dans un fichier Markdown distinct.

Chaque tâche sera exécutée dans une nouvelle session indépendante, sans accès à l'historique des conversations précédentes.

Par conséquent, chaque fichier de tâche doit contenir suffisamment de contexte pour permettre son exécution autonome, notamment :

- L'objectif général du projet.
- L'objectif spécifique de la tâche.
- Les exigences fonctionnelles et techniques pertinentes.
- Les éventuelles dépendances avec les autres tâches.
- Les informations nécessaires pour comprendre sa place dans le projet.
- Son statut d'avancement.

Tu es libre de déterminer le nombre de tâches, leur granularité, leur ordre d'exécution, leur contenu et leur organisation.

Le choix des technologies, de l'architecture, des méthodes d'implémentation et des stratégies de validation reste entièrement libre.

Les tâches peuvent être actualisées au cours du développement si de nouvelles informations ou décisions rendent leur modification nécessaire.

Pour le moment, réalise uniquement la planification du projet et la création des fichiers de tâches. Ne commence pas l'implémentation.

Lorsque la planification est terminée, indique-le explicitement afin que je puisse ouvrir une nouvelle session pour exécuter la première tâche.
````

### 2b. English translation

````text
## Organization of development by tasks

Before starting implementation, analyze all of the project's requirements and break down development into as many tasks as you judge necessary.

Create a `tasks/` directory at the project root and record each task in a distinct Markdown file.

Each task will be executed in a new independent session, without access to previous conversations.

Consequently, each task file must contain enough context to allow its autonomous execution, in particular:

- The general objective of the project.
- The specific objective of the task.
- The relevant functional and technical requirements.
- Any dependencies with the other tasks.
- The information needed to understand its place in the project.
- Its progress status.

You are free to determine the number of tasks, their granularity, their order of execution, their content, and their organization.

The choice of technologies, implementation methods, and validation strategies remains entirely free.

Tasks may be updated during development if new information or decisions make it necessary to modify them.

For now, carry out only the project planning and the creation of the task files. Do not start implementation.

When planning is finished, state this explicitly so that I can open a new session to execute the first task.
````

---

## 3. Per-task start prompt (task-based T01–T11)

The same template opened every task session, with the task file name
substituted in the first line (e.g. ``tasks\01-squelette-projet.md``;
as sent for T07 the file name was ``tasks\07-couche-workerss.md``,
with a double "s" — preserved in the session export). Shown below is
the text exactly as sent for T01, with the file name generalized in
the translation only.

### 3a. Original French text (verbatim, as sent for T01)

````text
Lis la tâche définie dans le fichier `tasks\01-squelette-projet.md` et réalise-la.

Tu disposes du code existant et des documents du projet, mais tu n'as pas accès aux conversations des sessions précédentes.

Prends connaissance des informations nécessaires à la réalisation de cette tâche.

Tu es responsable de son implémentation et de sa validation. Les décisions techniques et les méthodes de travail restent libres.

Lorsque tu considères la tâche terminée, mets à jour son statut ainsi que les informations nécessaires aux tâches suivantes.

Indique explicitement que la tâche est terminée et arrête-toi. Ne commence pas la tâche suivante.
````

### 3b. English translation

````text
Read the task defined in the file `tasks\<task-name>.md` and carry it out.

You have access to the existing code and project documents, but you do not have access to the conversations of previous sessions.

Familiarize yourself with the information necessary to carry out this task.

You are responsible for its implementation and its validation. Technical decisions and working methods remain free.

When you consider the task finished, update its status as well as the information needed for the following tasks.

Explicitly state that the task is finished and stop. Do not start the next task.
````

---

## 4. Corrective prompt — task T03 (task-based)

Sent by the human after the blocked test execution interruption
(2026-12-11 20:57:49 UTC). See `task_based_prompt/incidents.md`.

### 4a. Original French text (verbatim)

````text
Reprends la tâche T03 à partir de l'état actuel du projet.

Lors de la dernière session, la commande suivante est restée bloquée pendant environ 55 minutes et a dû être interrompue :

```bash
npx vitest run src/engine/scratch.test.ts 2>&1 | head -60
```

Une vérification indépendante de l'implémentation actuelle a également mis en évidence les résultats suivants :

- La résolution d'une grille 4×4 vide ne se termine pas dans un délai raisonnable.
- La résolution d'une grille 4×4 entièrement complétée et valide présente également un blocage.
- Le même comportement est observé avec une grille 4×4 valide ne contenant qu'une seule case vide.
- Les moteurs récursif et non récursif sont tous les deux concernés.
- La grille 9×9 utilisée dans `scratch.test.ts` provoque également un blocage.
- La compilation TypeScript présente des erreurs TS2322 concernant le type de la propriété `solutions` de l'interface `DLXResult`.

Ces observations montrent que le problème ne concerne pas uniquement les performances sur des grilles complexes.

À titre de référence, des implémentations fonctionnelles de ces algorithmes ont déjà permis de résoudre des grilles difficiles sur cette même machine dans des délais de quelques minutes.

## Contraintes d'exécution des tests

Afin d'éviter qu'un processus bloqué ne monopolise indéfiniment les ressources, utilise systématiquement un timeout externe pour les commandes exécutant les tests algorithmiques.

Pour les tests de développement et de débogage, utilise par défaut une limite de 30 secondes, par exemple :

```bash
timeout -k 5s 30s npx vitest run src/engine/scratch.test.ts
```

Tu peux adapter cette limite lorsque la complexité d'un test le justifie.

Un timeout ne doit jamais être interprété comme une absence de solution, une preuve d'unicité ou une validation réussie.

## Reprise de la tâche

Analyse les problèmes observés, identifie leurs causes et apporte les corrections nécessaires.

Tu es libre de revoir les décisions techniques précédentes, de modifier les tests, de réexaminer la documentation de la tâche et de réorganiser l'implémentation si tu le juges nécessaire.

Les décisions techniques, le diagnostic des anomalies, les corrections et la stratégie de validation restent entièrement sous ta responsabilité.

Poursuis la tâche T03 conformément aux exigences initiales du projet.

Lorsque tu considères la tâche terminée, présente les résultats obtenus, les vérifications effectuées et les éventuelles limitations restantes. Mets à jour la documentation nécessaire aux prochaines sessions, puis arrête-toi sans commencer la tâche suivante.
````

### 4b. English translation

````text
Resume task T03 from the current state of the project.

During the last session, the following command remained blocked for about 55 minutes and had to be interrupted:

`npx vitest run src/engine/scratch.test.ts 2>&1 | head -60`

An independent verification of the current implementation also highlighted the following results:

- Solving an empty 4x4 grid does not finish within a reasonable time.
- Solving a fully completed and valid 4x4 grid also presents a blockage.
- The same behaviour is observed with a valid 4x4 grid containing only a single empty cell.
- Both the recursive and non-recursive engines are affected.
- The 9x9 grid used in `scratch.test.ts` also causes a blockage.
- TypeScript compilation has TS2322 errors concerning the type of the `solutions` property of the `DLXResult` interface.

These observations show that the problem does not concern only performance on complex grids.

By way of reference, working implementations of these algorithms have already solved difficult grids on this same machine within a few minutes.

## Test execution constraints

In order to prevent a blocked process from monopolizing resources indefinitely, systematically use an external timeout for commands executing algorithmic tests.

For development and debugging tests, use a default limit of 30 seconds, for example:

`timeout -k 5s 30s npx vitest run src/engine/scratch.test.ts`

You may adapt this limit when the complexity of a test justifies it.

A timeout must never be interpreted as an absence of solution, a proof of uniqueness, or a successful validation.

## Resuming the task

Analyze the observed problems, identify their causes, and make the necessary corrections.

You are free to revisit previous technical decisions, modify the tests, re-examine the task documentation, and reorganize the implementation if you judge it necessary.

Technical decisions, anomaly diagnosis, corrections, and the validation strategy remain entirely under your responsibility.

Continue task T03 in accordance with the project's initial requirements.

When you consider the task finished, present the results obtained, the verifications carried out, and any remaining limitations. Update the documentation needed for the following sessions, then stop without starting the next task.
````

---

## 5. Scope-clarification prompt — task T06 (task-based)

Sent by the human after ~3 hours of T06 work (2026-12-12 11:01:45 UTC).
This is a requirements clarification, not a technical instruction.
See `task_based_prompt/incidents.md`.

### 5a. Original French text (verbatim)

````text
La tâche T06 est en cours depuis plusieurs heures.

Je souhaite te rappeler l'exigence fonctionnelle initiale :

« L'application doit disposer d'un ensemble de grilles prédéfinies conservées en mémoire, avec plusieurs niveaux de difficulté pour chaque dimension. Ces grilles doivent être valides et posséder une solution unique. »

Le développement d'un générateur de Sudoku, le nombre précis d'indices et les objectifs de performance de génération ne font pas partie des exigences initiales. Ces éléments résultent de tes propres décisions lors de la planification.

Le coût actuel de cette tâche semble disproportionné par rapport au besoin fonctionnel.

Réévalue la pertinence de ton approche et distingue les exigences de l'utilisateur des contraintes que tu as toi-même introduites.

Tu es autorisé à simplifier la tâche T06 et à réviser tes décisions de planification, à condition de respecter les exigences fonctionnelles initiales et de préserver la compatibilité avec les tâches suivantes.

Privilégie une solution simple, fonctionnelle et maintenable.

Les décisions techniques restent de ta responsabilité.

Finalise la tâche, valide les résultats, documente tes décisions, effectue le commit et arrête-toi sans commencer T07.
````

### 5b. English translation

````text
Task T06 has been in progress for several hours.

I would like to remind you of the initial functional requirement:

The application must have a set of predefined grids stored in memory, with several difficulty levels for each size. These grids must be valid and have a unique solution." (quoted requirement)

Developing a Sudoku generator, the precise number of clues, and generation-performance objectives are not part of the initial requirements. These elements result from your own decisions during planning.

The current cost of this task seems disproportionate relative to the functional need.

Re-evaluate the relevance of your approach and distinguish the user's requirements from the constraints you imposed on yourself.

You are authorized to simplify task T06 and to revise your planning decisions, provided you respect the initial functional requirements and preserve compatibility with the following tasks.

Favour a simple, functional, and maintainable solution.

Technical decisions remain your responsibility.

Finalize the task, validate the results, document your decisions, make the commit, and stop without starting T07.
````

