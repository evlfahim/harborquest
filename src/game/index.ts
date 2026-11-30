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

export { createRng, rngInt, rngPick, rngShuffle } from './rng'
export type { Rng } from './rng'
export { generateMap, mapKey, tileAt } from './map'
export { createEconomy, collectIncome, payUpkeep, applyInterest, payDebt, recordTransaction, ledgerSnapshot } from './economy'
export type { EconomyConfig, EconomyState, LedgerEntry, LedgerKind } from './economy'
export type { HarborMap, Tile, TileType, MapOptions } from './map'
export { createTurnGame, UPGRADES } from './turn'
export { createMarket, MARKET_UPGRADES } from './market'
export type { MarketUpgrade, MarketUpgradeEffect, MarketConfig, MarketState, MarketStepResult, MarketGame } from './market'
export { generatePuzzle, checkAnswer, createPuzzleGame } from './puzzles'
export type { Puzzle, PuzzleType, PuzzleConfig, PuzzleState, PuzzleStepResult, PuzzleGame } from './puzzles'
export type { Action, ActionType, TurnConfig, TurnState, StepResult, TurnGame, UpgradeDef } from './turn'
export { createRun, encodeSeed, decodeSeed, recordBestRun } from './run'
export type { RunConfig, RunState, RunResult, RunGame, RunStatus, BestRun } from './run'

export { defaultPack, withArtFallback, fallbackArt } from '../content'
export type { ContentPack } from '../content'
