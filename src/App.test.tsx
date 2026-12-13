import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, afterEach } from 'vitest'
import App from './App'

afterEach(() => {
  cleanup()
})

describe('App', () => {
  it('displaye les trois onglets', () => {
    render(<App />)

    expect(screen.getByRole('button', { name: 'Jouer' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Résoudre' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Vérifier' })).toBeTruthy()
  })

  it('affiche l’écran Jouer par défaut avec son message d’introduction', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Jouer' })).toBeTruthy()
    expect(
      screen.getByText(
        'Choisissez une dimension et une difficulté, puis cliquez sur « Nouvelle partie ».',
      ),
    ).toBeTruthy()
  })

  it("change d'écran au clic sur un onglet", async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Résoudre' }))

    expect(screen.getByRole('heading', { name: 'Résoudre' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Jouer' })).toBeNull()
  })
})
