/** Puzzle rooms — pure TypeScript, no DOM. Seeded solutions, payouts. */
import { createRng, rngInt, rngPick, rngShuffle, type Rng } from './rng'

export type PuzzleType = 'docking' | 'cargo' | 'tide'

export interface Puzzle {
  type: PuzzleType
  prompt: string
  answer: number
  choices: number[]
  payout: number
}

export interface PuzzleConfig {
  basePayout?: number
}

export interface PuzzleState {
  seed: number
  turn: number
  current: Puzzle | null
  solved: number
  failed: number
  balance: number
  history: { type: PuzzleType; correct: boolean; payout: number }[]
}

export interface PuzzleStepResult {
  ok: boolean
  correct?: boolean
  payout?: number
  error?: string
  state: PuzzleState
}

export interface PuzzleGame {
  getState(): PuzzleState
  step(action: { type: 'answer'; answer: number }): PuzzleStepResult
}

const CARGO_TYPES = ['crate', 'barrel', 'sack', 'cask'] as const

function puzzleRng(seed: number, turn: number, type: PuzzleType): Rng {
  const salt = type === 'docking' ? 0x1111 : type === 'cargo' ? 0x2222 : 0x3333
  return createRng((seed ^ salt ^ (turn * 0x9e3779b9)) >>> 0)
}

export function generatePuzzle(seed: number, turn: number, type?: PuzzleType): Puzzle {
  const types: PuzzleType[] = ['docking', 'cargo', 'tide']
  const t = type ?? types[Math.floor(createRng((seed ^ (turn * 7919)) >>> 0)() * types.length)]
  const rng = puzzleRng(seed, turn, t)
  const payout = 15 + rngInt(rng, 0, 10)

  if (t === 'docking') {
    const maxDocks = rngInt(rng, 3, 6)
    const docked = rngInt(rng, 0, maxDocks - 1)
    const answer = maxDocks - docked
    const choices = rngShuffle(rng, [answer - 1, answer, answer + 1, answer + 2].filter((n) => n >= 1))
    return {
      type: t,
      prompt: `Docking bay: ${docked} of ${maxDocks} docks occupied. How many docks are free?`,
      answer,
      choices: [...new Set(choices)],
      payout,
    }
  }

  if (t === 'cargo') {
    const count = rngInt(rng, 5, 8)
    const items: string[] = []
    for (let i = 0; i < count; i++) items.push(rngPick(rng, CARGO_TYPES))
    const target = rngPick(rng, CARGO_TYPES)
    const answer = items.filter((i) => i === target).length
    const choices = rngShuffle(rng, [answer - 1, answer, answer + 1, answer + 2].filter((n) => n >= 0))
    return {
      type: t,
      prompt: `Sort the cargo: count the ${target}s. (${items.join(', ')})`,
      answer,
      choices: [...new Set(choices)],
      payout,
    }
  }

  // tide
  const hours = rngInt(rng, 4, 6)
  const levels: number[] = []
  for (let i = 0; i < hours; i++) levels.push(rngInt(rng, 0, 10))
  const max = Math.max(...levels)
  const answer = levels.indexOf(max)
  const choices = rngShuffle(rng, Array.from({ length: hours }, (_, i) => i))
  return {
    type: t,
    prompt: `Tide chart: ${levels.map((l, i) => `H${i}:${l}`).join(' ')}. Which hour has the highest tide?`,
    answer,
    choices,
    payout,
  }
}

export function checkAnswer(puzzle: Puzzle, answer: number): boolean {
  return Number.isFinite(answer) && answer === puzzle.answer
}

export function createPuzzleGame(seed: number, config: PuzzleConfig = {}): PuzzleGame {
  const basePayout = config.basePayout ?? 0
  let turn = 0
  let balance = 0
  let solved = 0
  let failed = 0
  const history: PuzzleState['history'] = []
  let current = generatePuzzle(seed, turn)

  function snapshot(): PuzzleState {
    return {
      seed,
      turn,
      current: current ? { ...current, choices: [...current.choices] } : null,
      solved,
      failed,
      balance,
      history: history.map((h) => ({ ...h })),
    }
  }

  function step(action: { type: 'answer'; answer: number }): PuzzleStepResult {
    if (action.type !== 'answer') return { ok: false, error: 'Unknown action', state: snapshot() }
    if (!current) return { ok: false, error: 'No puzzle active', state: snapshot() }
    const correct = checkAnswer(current, action.answer)
    const payout = correct ? current.payout + basePayout : 0
    if (correct) {
      balance += payout
      solved++
    } else {
      failed++
    }
    history.push({ type: current.type, correct, payout })
    turn++
    current = generatePuzzle(seed, turn)
    return { ok: true, correct, payout, state: snapshot() }
  }

  return { getState: snapshot, step }
}
