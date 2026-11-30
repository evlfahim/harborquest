import { describe, it, expect } from 'vitest'
import {
  createEconomy,
  collectIncome,
  payUpkeep,
  applyInterest,
  payDebt,
  recordTransaction,
  ledgerSnapshot,
} from './economy'

describe('economy engine', () => {
  it('starts with zero balance and empty ledger', () => {
    const e = createEconomy()
    expect(e.balance).toBe(0)
    expect(e.ledger).toEqual([])
  })

  it('collectIncome credits balance and logs entry', () => {
    const e = createEconomy()
    const amt = collectIncome(e, 1, 3, 10)
    expect(amt).toBe(30)
    expect(e.balance).toBe(30)
    expect(e.ledger).toHaveLength(1)
    expect(e.ledger[0].kind).toBe('income')
    expect(e.ledger[0].balanceAfter).toBe(30)
  })

  it('collectIncome with zero ships logs nothing', () => {
    const e = createEconomy()
    expect(collectIncome(e, 1, 0, 10)).toBe(0)
    expect(e.ledger).toHaveLength(0)
  })

  it('payUpkeep debits balance', () => {
    const e = createEconomy({ startingBalance: 100 })
    const amt = payUpkeep(e, 1, 2, 15)
    expect(amt).toBe(30)
    expect(e.balance).toBe(70)
    expect(e.ledger[0].kind).toBe('upkeep')
    expect(e.ledger[0].amount).toBe(-30)
  })

  it('applyInterest charges on negative balance', () => {
    const e = createEconomy({ startingBalance: -100 })
    const amt = applyInterest(e, 1, 0.1)
    expect(amt).toBe(10)
    expect(e.balance).toBe(-110)
    expect(e.ledger[0].kind).toBe('interest')
  })

  it('applyInterest is zero when no debt', () => {
    const e = createEconomy({ startingBalance: 50 })
    expect(applyInterest(e, 1, 0.1)).toBe(0)
    expect(e.ledger).toHaveLength(0)
  })

  it('payDebt pays down debt', () => {
    const e = createEconomy({ startingBalance: -50 })
    const paid = payDebt(e, 1, 30)
    expect(paid).toBe(30)
    expect(e.balance).toBe(-20)
    expect(e.ledger[0].kind).toBe('payment')
  })

  it('payDebt caps at debt amount', () => {
    const e = createEconomy({ startingBalance: -20 })
    expect(payDebt(e, 1, 100)).toBe(20)
    expect(e.balance).toBe(0)
  })

  it('recordTransaction applies signed amount', () => {
    const e = createEconomy()
    recordTransaction(e, 1, 'reward', 25, 'puzzle payout')
    recordTransaction(e, 1, 'payment', -10, 'repair')
    expect(e.balance).toBe(15)
    expect(e.ledger.map((l) => l.kind)).toEqual(['reward', 'payment'])
  })

  it('ledgerSnapshot returns defensive copy', () => {
    const e = createEconomy()
    collectIncome(e, 1, 1, 5)
    const snap = ledgerSnapshot(e)
    snap[0].amount = -999
    expect(e.ledger[0].amount).toBe(5)
  })
})
