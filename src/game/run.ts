/** Run structure — districts, win/lose, best-run record, seed sharing. Pure TypeScript. */
import { createTurnGame, type TurnGame, type TurnState, type Action, type TurnConfig } from './turn'

export interface RunConfig extends TurnConfig {
  districts?: number          // number of districts to clear (default 3)
  targetBalance?: number      // balance target to clear district 1 (default 100); scales per district
  targetGrowth?: number       // multiplier per district (default 1.5)
  bankruptcyLimit?: number    // balance below this = lose (default -60)
  districtBonus?: number      // payout on district clear (default 25)
  maxTurns?: number           // turn limit (default 60)
}

export type RunStatus = 'active' | 'won' | 'lost'

export interface RunState {
  seed: number
  status: RunStatus
  district: number            // 1-based
  districtCount: number
  targetBalance: number       // target for current district
  turn: number
  balance: number
  bestBalance: number
  districtsCleared: number
  events: string[]
  turnState: TurnState
}

export interface RunResult {
  ok: boolean
  error?: string
  state: RunState
}

export interface RunGame {
  getState(): RunState
  step(action: Action): RunResult
}

export interface BestRun {
  seed: number
  balance: number
  districtsCleared: number
  turns: number
  status: RunStatus
}

/** Encode a seed for sharing (e.g. in a URL or chat message). */
export function encodeSeed(seed: number): string {
  const n = Math.floor(seed)
  return `hq-${n < 0 ? '-' : ''}${Math.abs(n).toString(36)}`
}

/** Decode a shared seed string. Throws on malformed input. */
export function decodeSeed(code: string): number {
  const m = /^hq-(-?[0-9a-z]+)$/.exec(code.trim().toLowerCase())
  if (!m) throw new Error('Invalid seed code')
  const n = parseInt(m[1], 36)
  if (!Number.isFinite(n)) throw new Error('Invalid seed code')
  return n
}

/** Keep the better of two runs (higher balance, then more districts, then fewer turns). */
export function recordBestRun(best: BestRun | null, run: BestRun): BestRun {
  if (!best) return { ...run }
  const better =
    run.balance > best.balance ||
    (run.balance === best.balance && run.districtsCleared > best.districtsCleared) ||
    (run.balance === best.balance && run.districtsCleared === best.districtsCleared && run.status === 'won' && best.status !== 'won') ||
    (run.balance === best.balance && run.districtsCleared === best.districtsCleared && run.status === best.status && run.turns < best.turns)
  return better ? { ...run } : { ...best }
}

export function createRun(seed: number, config: RunConfig = {}): RunGame {
  const districtCount = config.districts ?? 3
  const targetBase = config.targetBalance ?? 100
  const targetGrowth = config.targetGrowth ?? 1.5
  const bankruptcyLimit = config.bankruptcyLimit ?? -60
  const districtBonus = config.districtBonus ?? 25
  const maxTurns = config.maxTurns ?? 60

  const turnGame: TurnGame = createTurnGame(seed, config)
  let district = 1
  let districtsCleared = 0
  let status: RunStatus = 'active'
  let events: string[] = []
  let bestBalance = turnGame.getState().balance

  const targetFor = (d: number) => Math.round(targetBase * Math.pow(targetGrowth, d - 1))

  function pushEvent(msg: string): void {
    events.push(msg)
    if (events.length > 100) events.shift()
  }

  function snapshot(): RunState {
    const ts = turnGame.getState()
    return {
      seed,
      status,
      district,
      districtCount,
      targetBalance: targetFor(district),
      turn: ts.turn,
      balance: ts.balance,
      bestBalance,
      districtsCleared,
      events: [...events],
      turnState: ts,
    }
  }

  function fail(error: string): RunResult {
    return { ok: false, error, state: snapshot() }
  }

  function checkEnd(): void {
    const ts = turnGame.getState()
    if (status !== 'active') return
    if (ts.balance <= bankruptcyLimit) {
      status = 'lost'
      pushEvent(`Bankrupt at district ${district}`)
      return
    }
    if (ts.turn >= maxTurns) {
      status = 'lost'
      pushEvent('Out of turns')
      return
    }
    if (ts.balance >= targetFor(district)) {
      districtsCleared++
      pushEvent(`District ${district} cleared (+${districtBonus} bonus)`)
      turnGame.step({ type: 'districtBonus', amount: districtBonus })
      if (district >= districtCount) {
        status = 'won'
        pushEvent('Harbor secured — run won!')
      } else {
        district++
        pushEvent(`Entering district ${district} (target ${targetFor(district)})`)
      }
    }
  }

  function step(action: Action): RunResult {
    if (status !== 'active') return fail(`Run is over (${status})`)
    const res = turnGame.step(action)
    if (!res.ok) return fail(res.error ?? 'Action failed')
    const ts = res.state
    if (ts.balance > bestBalance) bestBalance = ts.balance
    checkEnd()
    return { ok: true, state: snapshot() }
  }

  return { getState: snapshot, step }
}
