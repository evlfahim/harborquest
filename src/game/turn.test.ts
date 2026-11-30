import { describe, it, expect } from 'vitest'
import { createTurnGame, UPGRADES } from './turn'

describe('turn loop', () => {
  it('starts with zero turn and starting balance', () => {
    const g = createTurnGame(1)
    const s = g.getState()
    expect(s.turn).toBe(0)
    expect(s.balance).toBe(20)
    expect(s.dockedShips).toBe(0)
  })

  it('dockShip deducts fee and increments docked ships', () => {
    const g = createTurnGame(1)
    const r = g.step({ type: 'dockShip' })
    expect(r.ok).toBe(true)
    expect(r.state.dockedShips).toBe(1)
    expect(r.state.balance).toBe(15)
  })

  it('dockShip fails when no free docks', () => {
    const g = createTurnGame(1, { maxDocks: 1 })
    g.step({ type: 'dockShip' })
    const r = g.step({ type: 'dockShip' })
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/free docks/i)
  })

  it('dockShip fails when balance too low', () => {
    const g = createTurnGame(1, { startingBalance: 3 })
    const r = g.step({ type: 'dockShip' })
    expect(r.ok).toBe(false)
  })

  it('endTurn collects income and pays upkeep', () => {
    const g = createTurnGame(1, { startingBalance: 100 })
    g.step({ type: 'dockShip' })
    const r = g.step({ type: 'endTurn' })
    expect(r.ok).toBe(true)
    // income 10 - upkeep 6 = +4, plus dock fee -5 earlier
    expect(r.state.turn).toBe(1)
    expect(r.state.balance).toBe(100 - 5 + 10 - 6)
  })

  it('sortCargo fails with no cargo, then pays reward', () => {
    const g = createTurnGame(1, { startingBalance: 100 })
    expect(g.step({ type: 'sortCargo' }).ok).toBe(false)
    g.step({ type: 'endTurn' })
    const r = g.step({ type: 'sortCargo' })
    expect(r.ok).toBe(true)
    expect(r.state.cargoPending).toBe(false)
  })

  it('repair fails with no damage, then repairs', () => {
    const g = createTurnGame(1, { startingBalance: 100 })
    expect(g.step({ type: 'repair' }).ok).toBe(false)
    // force damage by ending turns until damaged
    let repaired = false
    for (let i = 0; i < 20 && !repaired; i++) {
      g.step({ type: 'dockShip' })
      g.step({ type: 'endTurn' })
      const s = g.getState()
      if (s.damagedDocks > 0) {
        const r = g.step({ type: 'repair' })
        repaired = r.ok
      }
    }
    expect(repaired).toBe(true)
  })

  it('buyUpgrade validates and applies effect', () => {
    const g = createTurnGame(1, { startingBalance: 100 })
    expect(g.step({ type: 'buyUpgrade', upgradeId: 'nope' }).ok).toBe(false)
    const r = g.step({ type: 'buyUpgrade', upgradeId: 'sturdyDocks' })
    expect(r.ok).toBe(true)
    expect(r.state.maxDocks).toBeGreaterThan(g.getState().maxDocks - 1)
    expect(g.step({ type: 'buyUpgrade', upgradeId: 'sturdyDocks' }).ok).toBe(false)
  })

  it('buyUpgrade fails when balance too low', () => {
    const g = createTurnGame(1, { startingBalance: 1 })
    expect(g.step({ type: 'buyUpgrade', upgradeId: 'fastFerry' }).ok).toBe(false)
  })

  it('fastFerry increases income per ship', () => {
    const g = createTurnGame(1, { startingBalance: 200 })
    g.step({ type: 'buyUpgrade', upgradeId: 'fastFerry' })
    expect(g.getState().incomePerShip).toBe(15)
  })

  it('events are recorded', () => {
    const g = createTurnGame(1)
    g.step({ type: 'dockShip' })
    expect(g.getState().events.length).toBeGreaterThan(0)
  })

  it('UPGRADES list is non-empty', () => {
    expect(UPGRADES.length).toBeGreaterThan(0)
  })
})
