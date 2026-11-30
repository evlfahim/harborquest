/** Economy engine — pure TypeScript, no DOM. */

export type LedgerKind = 'income' | 'upkeep' | 'interest' | 'payment' | 'reward' | 'debt'

export interface LedgerEntry {
  id: number
  turn: number
  kind: LedgerKind
  amount: number // signed: positive = credit, negative = debit
  label: string
  balanceAfter: number
}

export interface EconomyConfig {
  startingBalance?: number
  incomePerShip?: number
  upkeepPerDistrict?: number
  interestRate?: number // e.g. 0.1 = 10% per turn on debt
}

export interface EconomyState {
  balance: number
  debt: number
  ledger: LedgerEntry[]
  nextId: number
}

export function createEconomy(config: EconomyConfig = {}): EconomyState {
  const starting = config.startingBalance ?? 0
  return { balance: starting, debt: 0, ledger: [], nextId: 1 }
}

function pushEntry(state: EconomyState, turn: number, kind: LedgerKind, amount: number, label: string): void {
  state.balance += amount
  state.debt = Math.max(0, -state.balance)
  state.ledger.push({ id: state.nextId++, turn, kind, amount, label, balanceAfter: state.balance })
}

export function recordTransaction(
  state: EconomyState,
  turn: number,
  kind: LedgerKind,
  amount: number,
  label: string,
): LedgerEntry {
  pushEntry(state, turn, kind, amount, label)
  return state.ledger[state.ledger.length - 1]
}

/** Income from docked ships. Returns the amount credited. */
export function collectIncome(
  state: EconomyState,
  turn: number,
  dockedShips: number,
  incomePerShip: number,
): number {
  const amount = Math.max(0, dockedShips) * incomePerShip
  if (amount > 0) {
    pushEntry(state, turn, 'income', amount, `${dockedShips} ship${dockedShips === 1 ? '' : 's'} docked`)
  }
  return amount
}

/** Upkeep per district. Returns the amount debited (positive number). */
export function payUpkeep(
  state: EconomyState,
  turn: number,
  districtCount: number,
  upkeepPerDistrict: number,
): number {
  const amount = Math.max(0, districtCount) * upkeepPerDistrict
  if (amount > 0) {
    pushEntry(state, turn, 'upkeep', -amount, `upkeep x${districtCount} district${districtCount === 1 ? '' : 's'}`)
  }
  return amount
}

/** Interest on debt. Returns the amount debited (positive number). */
export function applyInterest(state: EconomyState, turn: number, rate: number): number {
  const debt = Math.max(0, -state.balance)
  if (debt <= 0 || rate <= 0) return 0
  const interest = Math.ceil(debt * rate)
  if (interest > 0) {
    pushEntry(state, turn, 'interest', -interest, `interest on debt ${debt}`)
  }
  return interest
}

/** Settle debt by paying down from balance (or recording a payment). */
export function payDebt(state: EconomyState, turn: number, amount: number): number {
  const debt = Math.max(0, -state.balance)
  const paid = Math.min(debt, Math.max(0, amount))
  if (paid > 0) {
    pushEntry(state, turn, 'payment', paid, `debt repayment`)
  }
  return paid
}

/** Ledger snapshot (defensive copy). */
export function ledgerSnapshot(state: EconomyState): LedgerEntry[] {
  return state.ledger.map((e) => ({ ...e }))
}
