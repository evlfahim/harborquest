import { describe, it, expect } from 'vitest'
import { createGame } from './index'

describe('createGame', () => {
  it('creates a game with the given seed', () => {
    const game = createGame(42)
    const state = game.getState()
    expect(state.seed).toBe(42)
    expect(state.turn).toBe(0)
    expect(state.balance).toBe(0)
  })

  it('returns a defensive copy of state', () => {
    const game = createGame(1)
    const a = game.getState()
    a.balance = 999
    expect(game.getState().balance).toBe(0)
  })
})
