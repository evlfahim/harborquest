/** Market / shop between runs — pure TypeScript, no DOM. */
import { createRng, type Rng } from './rng'

export interface MarketUpgradeEffect {
  incomePerShip?: number
  maxDocks?: number
  cargoReward?: number
  upkeepReduction?: number
}

export interface MarketUpgrade {
  id: string
  name: string
  description: string
  cost: number
  effect: MarketUpgradeEffect
}

export const MARKET_UPGRADES: MarketUpgrade[] = [
  { id: 'bigWarehouse', name: 'Big Warehouse', description: '+15 cargo sort reward', cost: 60, effect: { cargoReward: 15 } },
  { id: 'fastFerry', name: 'Fast Ferry', description: '+5 income per ship', cost: 50, effect: { incomePerShip: 5 } },
  { id: 'sturdyDocks', name: 'Sturdy Docks', description: '+1 docking bay', cost: 40, effect: { maxDocks: 1 } },
  { id: 'efficientHarbor', name: 'Efficient Harbor', description: '-2 upkeep per district', cost: 75, effect: { upkeepReduction: 2 } },
]

export interface MarketConfig {
  startingBank?: number
  upgrades?: MarketUpgrade[]
}

export interface MarketState {
  seed: number
  banked: number
  owned: string[]
  purchases: { id: string; cost: number }[]
  effects: Required<MarketUpgradeEffect>
  events: string[]
}

export interface MarketStepResult {
  ok: boolean
  error?: string
  state: MarketState
}

export interface MarketGame {
  getState(): MarketState
  step(action: { type: 'buy'; upgradeId: string } | { type: 'deposit'; amount: number }): MarketStepResult
  getEffects(): Required<MarketUpgradeEffect>
}

function computeEffects(owned: string[], upgrades: MarketUpgrade[]): Required<MarketUpgradeEffect> {
  const out: Required<MarketUpgradeEffect> = { incomePerShip: 0, maxDocks: 0, cargoReward: 0, upkeepReduction: 0 }
  for (const id of owned) {
    const def = upgrades.find((u) => u.id === id)
    if (!def) continue
    out.incomePerShip += def.effect.incomePerShip ?? 0
    out.maxDocks += def.effect.maxDocks ?? 0
    out.cargoReward += def.effect.cargoReward ?? 0
    out.upkeepReduction += def.effect.upkeepReduction ?? 0
  }
  return out
}

export function createMarket(seed: number, config: MarketConfig = {}): MarketGame {
  const upgrades = config.upgrades ?? MARKET_UPGRADES
  const rng: Rng = createRng((seed ^ 0x51ab) >>> 0)
  void rng
  let banked = config.startingBank ?? 0
  const owned: string[] = []
  const purchases: { id: string; cost: number }[] = []
  const events: string[] = []

  function snapshot(): MarketState {
    return {
      seed,
      banked,
      owned: [...owned],
      purchases: purchases.map((p) => ({ ...p })),
      effects: computeEffects(owned, upgrades),
      events: [...events],
    }
  }

  function fail(error: string): MarketStepResult {
    return { ok: false, error, state: snapshot() }
  }

  function step(action: { type: 'buy'; upgradeId: string } | { type: 'deposit'; amount: number }): MarketStepResult {
    if (action.type === 'deposit') {
      if (!Number.isFinite(action.amount) || action.amount <= 0) return fail('Deposit must be positive')
      banked += Math.floor(action.amount)
      events.push(`Deposited ${Math.floor(action.amount)}`)
      return { ok: true, state: snapshot() }
    }
    if (action.type !== 'buy') return fail('Unknown action')
    const def = upgrades.find((u) => u.id === action.upgradeId)
    if (!def) return fail('Unknown upgrade')
    if (owned.includes(def.id)) return fail('Upgrade already owned')
    if (banked < def.cost) return fail('Not enough banked coins (need ' + def.cost + ')')
    banked -= def.cost
    owned.push(def.id)
    purchases.push({ id: def.id, cost: def.cost })
    events.push(`Bought ${def.name} (-${def.cost})`)
    return { ok: true, state: snapshot() }
  }

  return {
    getState: snapshot,
    step,
    getEffects: () => computeEffects(owned, upgrades),
  }
}
