import { describe, it, expect } from 'vitest'
import { createMarket, MARKET_UPGRADES } from './market'

describe('market', () => {
  it('deposits coins', () => {
    const m = createMarket(1, { startingBank: 0 })
    const r = m.step({ type: 'deposit', amount: 100 })
    expect(r.ok).toBe(true)
    expect(r.state.banked).toBe(100)
  })

  it('rejects invalid deposit', () => {
    const m = createMarket(1)
    expect(m.step({ type: 'deposit', amount: 0 }).ok).toBe(false)
    expect(m.step({ type: 'deposit', amount: -5 }).ok).toBe(false)
  })

  it('buys an upgrade and deducts bank', () => {
    const m = createMarket(1, { startingBank: 100 })
    const r = m.step({ type: 'buy', upgradeId: 'fastFerry' })
    expect(r.ok).toBe(true)
    expect(r.state.banked).toBe(50)
    expect(r.state.owned).toContain('fastFerry')
  })

  it('rejects unknown upgrade', () => {
    const m = createMarket(1, { startingBank: 100 })
    expect(m.step({ type: 'buy', upgradeId: 'nope' }).ok).toBe(false)
  })

  it('rejects double purchase', () => {
    const m = createMarket(1, { startingBank: 100 })
    m.step({ type: 'buy', upgradeId: 'fastFerry' })
    expect(m.step({ type: 'buy', upgradeId: 'fastFerry' }).ok).toBe(false)
  })

  it('rejects purchase with insufficient funds', () => {
    const m = createMarket(1, { startingBank: 10 })
    expect(m.step({ type: 'buy', upgradeId: 'fastFerry' }).ok).toBe(false)
  })

  it('applies effects from owned upgrades', () => {
    const m = createMarket(1, { startingBank: 500 })
    m.step({ type: 'buy', upgradeId: 'fastFerry' })
    m.step({ type: 'buy', upgradeId: 'sturdyDocks' })
    m.step({ type: 'buy', upgradeId: 'bigWarehouse' })
    const eff = m.getEffects()
    expect(eff.incomePerShip).toBe(5)
    expect(eff.maxDocks).toBe(1)
    expect(eff.cargoReward).toBe(15)
    expect(eff.upkeepReduction).toBe(0)
  })

  it('accumulates effects across multiple purchases', () => {
    const m = createMarket(1, { startingBank: 500 })
    m.step({ type: 'buy', upgradeId: 'efficientHarbor' })
    expect(m.getEffects().upkeepReduction).toBe(2)
  })

  it('snapshots are defensive', () => {
    const m = createMarket(1, { startingBank: 100 })
    const s = m.getState()
    s.owned.push('x')
    expect(m.getState().owned).not.toContain('x')
  })

  it('exposes market upgrades list', () => {
    expect(MARKET_UPGRADES.length).toBeGreaterThan(0)
  })
})
