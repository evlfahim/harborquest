/**
 * HarborQuest core engine — pure TypeScript, no DOM or browser globals.
 * Public API: createGame(seed), step(action), getState().
 */
export interface GameState {
  seed: number
  turn: number
  balance: number
}

export interface Game {
  getState(): GameState
}

export function createGame(seed: number): Game {
  const state: GameState = { seed, turn: 0, balance: 0 }
  return {
    getState: () => ({ ...state }),
  }
}
