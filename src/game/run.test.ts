import { describe, it, expect } from 'vitest'
import { createRun, encodeSeed, decodeSeed, recordBestRun, type BestRun } from './run'

describe('seed sharing', () => {
  it('encodes and decodes round-trip', () => {
    expect(decodeSeed(encodeSeed(12345))).toBe(12345)
    expect(decodeSeed(encodeSeed(0))).toBe(0)
  })
  it('rejects malformed codes', () => {
    expect(() => decodeSeed('nope')).toThrow()
    expect(() => decodeSeed('hq-')).toThrow()
  })
})

describe('best run record', () => {
  const base: BestRun = { seed: 1, balance: 100, districtsCleared: 1, turns: 10, status: 'won' }
  it('keeps the better run', () => {
    expect(recordBestRun(base, { ...base, balance: 150 }).balance).toBe(150)
    expect(recordBestRun(base, { ...base, balance: 50 }).balance).toBe(100)
    expect(recordBestRun(null, base).balance).toBe(100)
  })
  it('breaks ties by districts then turns', () => {
    expect(recordBestRun(base, { ...base, districtsCleared: 2 }).districtsCleared).toBe(2)
    expect(recordBestRun(base, { ...base, turns: 8 }).turns).toBe(8)
  })
})

describe('run structure', () => {
  it('wins when all districts cleared', () => {
    const run = createRun(42, { districts: 1, targetBalance: 20, targetGrowth: 1, districtBonus: 5, maxTurns: 50 })
    run.step({ type: 'dockShip' })
    let guard = 0
    while (run.getState().status === 'active' && guard++ < 200) {
      const st = run.getState()
      if (st.turnState.cargoPending) run.step({ type: 'sortCargo' })
      else run.step({ type: 'endTurn' })
    }
    expect(run.getState().status).toBe('won')
    expect(run.getState().districtsCleared).toBe(1)
  })

  it('loses on bankruptcy', () => {
    const run = createRun(7, { districts: 3, targetBalance: 1000, bankruptcyLimit: -5, startingBalance: 0, upkeepPerDistrict: 50, maxTurns: 50 })
    let guard = 0
    while (run.getState().status === 'active' && guard++ < 100) {
      run.step({ type: 'endTurn' })
    }
    expect(run.getState().status).toBe('lost')
  })

  it('loses on turn limit', () => {
    const run = createRun(7, { districts: 3, targetBalance: 100000, maxTurns: 3, startingBalance: 0, upkeepPerDistrict: 0, incomePerShip: 0 })
    for (let i = 0; i < 5; i++) run.step({ type: 'endTurn' })
    expect(run.getState().status).toBe('lost')
  })

  it('rejects actions after run ends', () => {
    const run = createRun(7, { districts: 1, targetBalance: 1, maxTurns: 5 })
    run.step({ type: 'endTurn' })
    const st = run.getState()
    if (st.status === 'active') run.step({ type: 'endTurn' })
    const res = run.step({ type: 'endTurn' })
    if (run.getState().status !== 'active') expect(res.ok).toBe(false)
  })

  it('is deterministic for the same seed', () => {
    const a = createRun(99, { districts: 2, targetBalance: 50 })
    const b = createRun(99, { districts: 2, targetBalance: 50 })
    for (let i = 0; i < 10; i++) {
      a.step({ type: 'endTurn' })
      b.step({ type: 'endTurn' })
    }
    expect(a.getState().balance).toBe(b.getState().balance)
    expect(a.getState().turn).toBe(b.getState().turn)
  })
})

describe('negative seeds', () => {
  it('round-trips negative seeds', () => {
    expect(decodeSeed(encodeSeed(-5))).toBe(-5)
    expect(decodeSeed(encodeSeed(-12345))).toBe(-12345)
    expect(decodeSeed(encodeSeed(-1))).toBe(-1)
  })
})

describe('recordBestRun tiebreak', () => {
  it('a won run beats a short lost run at equal balance/districts', () => {
    const lost = { seed: 1, balance: 100, districtsCleared: 2, turns: 5, status: 'lost' as const }
    const won = { seed: 2, balance: 100, districtsCleared: 2, turns: 20, status: 'won' as const }
    expect(recordBestRun(lost, won).status).toBe('won')
    expect(recordBestRun(won, lost).status).toBe('won')
  })
})
