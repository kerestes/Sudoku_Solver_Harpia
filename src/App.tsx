import { useState } from 'react'
import PlayScreen from './screens/PlayScreen'
import SolveScreen from './screens/SolveScreen'
import VerifyScreen from './screens/VerifyScreen'

type ScreenId = 'play' | 'solve' | 'verify'

const screens: ReadonlyArray<{ id: ScreenId; label: string }> = [
  { id: 'play', label: 'Jouer' },
  { id: 'solve', label: 'Résoudre' },
  { id: 'verify', label: 'Vérifier' },
]

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('play')

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">Sudoku Studio</h1>
        <nav className="app-nav" aria-label="Écrans">
          {screens.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={`app-tab${screen === id ? ' app-tab--active' : ''}`}
              aria-current={screen === id ? 'page' : undefined}
              onClick={() => setScreen(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="app-main">
        {screen === 'play' && <PlayScreen />}
        {screen === 'solve' && <SolveScreen />}
        {screen === 'verify' && <VerifyScreen />}
      </main>
    </div>
  )
}
