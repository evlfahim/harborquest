/** Turn loop — pure TypeScript, no DOM. */
import { createRng, rngInt, type Rng } from './rng'
import { generateMap, type HarborMap } from './map'
import {
  createEconomy,
  collectIncome,
  payUpkeep,
  applyInterest,
  recordTransaction,
  ledgerSnapshot,
  type EconomyState,
  type LedgerEntry,
} from './economy'

export type ActionType = 'dockShip' | 'repair' | 'sortCargo' | 'buyUpgrade' | 'endTurn' | 'districtBonus' | 'puzzleBonus'

export interface Action {
  type: ActionType
  upgradeId?: string
  amount?: number
}

export interface UpgradeDef {
  id: string
  name: string
  description: string
  cost: number
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'sturdyDocks', name: 'Sturdy Docks', description: '+1 docking bay', cost: 40 },
  { id: 'fastFerry', name: 'Fast Ferry', description: '+5 income per ship', cost: 50 },
  { id: 'bigWarehouse', name: 'Big Warehouse', description: '+15 cargo sort reward', cost: 60 },
]

export interface TurnConfig {
  incomePerShip?: number
  upkeepPerDistrict?: number
  interestRate?: number
  startingBalance?: number
  dockFee?: number
  repairCost?: number
  cargoReward?: number
  districtCount?: number
  maxDocks?: number
}

export interface TurnState {
  seed: number
  turn: number
  balance: number
  debt: number
  dockedShips: number
  maxDocks: number
  damagedDocks: number
  cargoPending: boolean
  upgrades: string[]
  incomePerShip: number
  upkeepPerDistrict: number
  cargoReward: number
  ledger: LedgerEntry[]
  events: string[]
  map: HarborMap
}

export interface StepResult {
  ok: boolean
  error?: string
  state: TurnState
}

export interface TurnGame {
  getState(): TurnState
  step(action: Action): StepResult
}

export function createTurnGame(seed: number, config: TurnConfig = {}): TurnGame {
  const rng: Rng = createRng(seed ^ 0x9e3779b9)
  const map = generateMap(seed)
  const economy: EconomyState = createEconomy({ startingBalance: config.startingBalance ?? 20 })
  const incomePerShipBase = config.incomePerShip ?? 10
  const upkeepPerDistrict = config.upkeepPerDistrict ?? 6
  const interestRate = config.interestRate ?? 0.1
  const dockFee = config.dockFee ?? 5
  const repairCost = config.repairCost ?? 8
  const cargoRewardBase = config.cargoReward ?? 20
  const districtCount = config.districtCount ?? 1
  let maxDocks = config.maxDocks ?? map.docks.length

  let turn = 0
  let dockedShips = 0
  let damagedDocks = 0
  let cargoPending = false
  const upgrades: string[] = []
  const events: string[] = []

  const incomePerShip = () => incomePerShipBase + (upgrades.includes('fastFerry') ? 5 : 0)
  const cargoReward = () => cargoRewardBase + (upgrades.includes('bigWarehouse') ? 15 : 0)

  function pushEvent(msg: string): void {
    events.push(`T${turn}: ${msg}`)
    if (events.length > 100) events.shift()
  }

  function snapshot(): TurnState {
    return {
      seed,
      turn,
      balance: economy.balance,
      debt: economy.debt,
      dockedShips,
      maxDocks,
      damagedDocks,
      cargoPending,
      upgrades: [...upgrades],
      incomePerShip: incomePerShip(),
      upkeepPerDistrict,
      cargoReward: cargoReward(),
      ledger: ledgerSnapshot(economy),
      events: [...events],
      map,
    }
  }

  function fail(error: string): StepResult {
    return { ok: false, error, state: snapshot() }
  }

  function step(action: Action): StepResult {
    switch (action.type) {
      case 'dockShip': {
        if (dockedShips >= maxDocks) return fail('No free docks')
        if (economy.balance < dockFee) return fail('Not enough balance to dock (fee ' + dockFee + ')')
        recordTransaction(economy, turn, 'payment', -dockFee, 'docking fee')
        dockedShips++
        pushEvent(`Ship docked (${dockedShips}/${maxDocks})`)
        return { ok: true, state: snapshot() }
      }
      case 'repair': {
        if (damagedDocks <= 0) return fail('No damaged docks')
        if (economy.balance < repairCost) return fail('Not enough balance to repair (cost ' + repairCost + ')')
        recordTransaction(economy, turn, 'payment', -repairCost, 'dock repair')
        damagedDocks--
        pushEvent('Dock repaired')
        return { ok: true, state: snapshot() }
      }
      case 'sortCargo': {
        if (!cargoPending) return fail('No cargo to sort')
        const reward = cargoReward()
        recordTransaction(economy, turn, 'reward', reward, 'cargo sorted')
        cargoPending = false
        pushEvent(`Cargo sorted (+${reward})`)
        return { ok: true, state: snapshot() }
      }
      case 'buyUpgrade': {
        const def = UPGRADES.find((u) => u.id === action.upgradeId)
        if (!def) return fail('Unknown upgrade')
        if (upgrades.includes(def.id)) return fail('Upgrade already owned')
        if (economy.balance < def.cost) return fail('Not enough balance for ' + def.name)
        recordTransaction(economy, turn, 'payment', -def.cost, `bought ${def.name}`)
        upgrades.push(def.id)
        if (def.id === 'sturdyDocks') maxDocks++
        pushEvent(`Bought ${def.name}`)
        return { ok: true, state: snapshot() }
      }
      case 'endTurn': {
        const income = collectIncome(economy, turn, dockedShips, incomePerShip())
        const upkeep = payUpkeep(economy, turn, districtCount, upkeepPerDistrict)
        const interest = applyInterest(economy, turn, interestRate)
        // random dock damage
        if (dockedShips > 0 && rng() < 0.35) {
          damagedDocks++
          pushEvent('A dock was damaged')
        }
        // new cargo arrives
        cargoPending = true
        turn++
        pushEvent(`Turn ${turn}: +${income} income, -${upkeep} upkeep, -${interest} interest`)
        return { ok: true, state: snapshot() }
      }
      case 'puzzleBonus': {
        const amount = Math.max(0, Math.floor(action.amount ?? 0))
        if (amount <= 0) return fail('Invalid bonus amount')
        recordTransaction(economy, turn, 'reward', amount, 'puzzle solved')
        pushEvent(`Puzzle solved +${amount}`)
        return { ok: true, state: snapshot() }
      }
      case 'districtBonus': {
        const amount = Math.max(0, Math.floor(action.amount ?? 0))
        if (amount <= 0) return fail('Invalid bonus amount')
        recordTransaction(economy, turn, 'reward', amount, 'district bonus')
        pushEvent(`District bonus +${amount}`)
        return { ok: true, state: snapshot() }
      }
      default:
        return fail('Unknown action')
    }
  }

  return { getState: snapshot, step }
}

export { rngInt }
