/** HarborQuest UI — pixel-styled harbor view, animated coin counter, ledger, event log, controls. */
import { createRun, encodeSeed, decodeSeed, recordBestRun, type RunGame, type RunState, type BestRun } from '../game/run'
import type { Action } from '../game/turn'
import { UPGRADES } from '../game/turn'
import { createPuzzleGame, type PuzzleGame } from '../game/puzzles'
import { createMarket, MARKET_UPGRADES, type MarketGame } from '../game/market'
import { SoundManager, type SoundName } from './sound'
import { defaultPack, withArtFallback, type ContentPack } from '../content'

function tpl(t: string, vars: Record<string, string | number>): string {
  return t.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`))
}

const TILE_CLASS: Record<string, string> = {
  water: 'tile-water',
  land: 'tile-land',
  dock: 'tile-dock',
  pier: 'tile-pier',
  warehouse: 'tile-warehouse',
  buoy: 'tile-buoy',
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text !== undefined) e.textContent = text
  return e
}

export class HarborUI {
  private run: RunGame
  private seed: number
  private coinDisplay = 0
  private coinRaf = 0
  private best: BestRun | null = null
  private root: HTMLElement
  private sound = new SoundManager()
  private pack: ContentPack
  private puzzle: PuzzleGame
  private market: MarketGame
  private deposited = false

  constructor(root: HTMLElement, seed?: number, pack?: ContentPack) {
    this.root = root
    this.seed = seed ?? Math.floor(Math.random() * 1e9)
    this.pack = withArtFallback(pack ?? defaultPack, this.seed)
    this.run = createRun(this.seed)
    this.puzzle = createPuzzleGame(this.seed)
    this.market = createMarket(this.seed)
    this.best = this.loadBest()
    this.render()
    this.bindKeys()
  }

  private loadBest(): BestRun | null {
    try {
      const raw = localStorage.getItem('harborquest-best')
      return raw ? (JSON.parse(raw) as BestRun) : null
    } catch { return null }
  }

  private saveBest(b: BestRun) {
    try { localStorage.setItem('harborquest-best', JSON.stringify(b)) } catch { /* ignore */ }
  }

  private render() {
    const s = this.run.getState()
    this.root.innerHTML = ''
    this.root.appendChild(this.header(s))
    this.root.appendChild(this.coinBar(s))
    this.root.appendChild(this.harborView(s))
    this.root.appendChild(this.controls(s))
    if (s.status === 'active') {
      this.root.appendChild(this.puzzlePanel())
    } else {
      this.root.appendChild(this.marketPanel(s))
    }
    const panels = el('div', 'panels')
    panels.appendChild(this.ledgerPanel(s))
    panels.appendChild(this.logPanel(s))
    this.root.appendChild(panels)
    this.root.appendChild(this.footer(s))
    this.animateCoin(s.balance)
  }

  private header(s: RunState): HTMLElement {
    const h = el('header', 'header')
    const title = el('h1', 'title', this.pack.gameTitle)
    const seedRow = el('div', 'seed-row')
    const seedCode = encodeSeed(s.seed)
    const seedLabel = el('span', 'seed-code', seedCode)
    const copyBtn = el('button', 'btn btn-small', this.pack.ui.copySeed)
    copyBtn.addEventListener('click', () => {
      navigator.clipboard?.writeText(seedCode).catch(() => {})
      copyBtn.textContent = this.pack.ui.copied
      setTimeout(() => { copyBtn.textContent = this.pack.ui.copySeed }, 1200)
    })
    const muteBtn = el('button', 'btn btn-small', this.sound.isMuted ? this.pack.ui.soundOff : this.pack.ui.soundOn)
    muteBtn.addEventListener('click', () => {
      const m = this.sound.toggleMute()
      muteBtn.textContent = m ? this.pack.ui.soundOff : this.pack.ui.soundOn
      if (!m) this.sound.play('click')
    })
    const newBtn = el('button', 'btn btn-small', this.pack.ui.newRun)
    newBtn.addEventListener('click', () => this.newRun())
    seedRow.append(seedLabel, copyBtn, muteBtn, newBtn)
    const status = el('div', `status status-${s.status}`,
      s.status === 'active' ? tpl(this.pack.ui.districtStatusTemplate, { district: s.district, count: s.districtCount }) : s.status === 'won' ? this.pack.ui.wonStatus : this.pack.ui.lostStatus)
    h.append(title, seedRow, status)
    return h
  }

  private coinBar(s: RunState): HTMLElement {
    const bar = el('div', 'coin-bar')
    const coin = el('div', 'coin-counter')
    const coinIcon = el('span', 'coin-icon', this.pack.art.coinIcon)
    const coinNum = el('span', 'coin-num', String(this.coinDisplay))
    coin.append(coinIcon, coinNum)
    const meta = el('div', 'coin-meta')
    meta.appendChild(el('div', 'meta-line', tpl(this.pack.ui.turnTargetTemplate, { turn: s.turn, target: s.targetBalance })))
    meta.appendChild(el('div', 'meta-line', tpl(this.pack.ui.shipsTemplate, { docked: s.turnState.dockedShips, max: s.turnState.maxDocks, damaged: s.turnState.damagedDocks })))
    meta.appendChild(el('div', 'meta-line', tpl(this.pack.ui.debtTemplate, { debt: s.turnState.debt, best: s.bestBalance })))
    bar.append(coin, meta)
    bar.dataset.coinNum = 'coin-num'
    return bar
  }

  private harborView(s: RunState): HTMLElement {
    const wrap = el('div', 'harbor-wrap')
    const grid = el('div', 'harbor-grid')
    grid.style.gridTemplateColumns = `repeat(${s.turnState.map.width}, 1fr)`
    const docked = s.turnState.dockedShips
    let shipIdx = 0
    for (const row of s.turnState.map.tiles) {
      for (const tile of row) {
        const t = el('div', `tile ${TILE_CLASS[tile.type] ?? 'tile-water'}`)
        if (tile.type === 'dock' && shipIdx < docked) {
          t.appendChild(el('span', 'ship', this.pack.art.shipIcon))
          shipIdx++
        } else if (tile.type === 'buoy') {
          t.appendChild(el('span', 'buoy-icon', this.pack.art.buoyIcon))
        } else if (tile.type === 'warehouse') {
          t.appendChild(el('span', 'wh-icon', this.pack.art.warehouseIcon))
        }
        grid.appendChild(t)
      }
    }
    wrap.appendChild(grid)
    return wrap
  }

  private controls(s: RunState): HTMLElement {
    const c = el('div', 'controls')
    const ts = s.turnState
    const active = s.status === 'active'

    const mk = (label: string, cls: string, fn: () => void, disabled: boolean, key: string) => {
      const b = el('button', `btn ${cls}`)
      b.innerHTML = `${label} <kbd>${key}</kbd>`
      b.disabled = disabled
      b.addEventListener('click', fn)
      return b
    }

    c.appendChild(mk(this.pack.ui.dockShip, 'btn-dock', () => this.act({ type: 'dockShip' }), !active || ts.dockedShips >= ts.maxDocks || ts.balance < 5, 'D'))
    c.appendChild(mk(this.pack.ui.repair, 'btn-repair', () => this.act({ type: 'repair' }), !active || ts.damagedDocks <= 0 || ts.balance < 8, 'R'))
    c.appendChild(mk(this.pack.ui.sortCargo, 'btn-cargo', () => this.act({ type: 'sortCargo' }), !active || !ts.cargoPending, 'C'))
    UPGRADES.forEach((u, i) => {
      const owned = ts.upgrades.includes(u.id)
      const upName = this.pack.upgrades[u.id]?.name ?? u.name
      c.appendChild(mk(`${upName} (${u.cost})`, 'btn-upgrade', () => this.act({ type: 'buyUpgrade', upgradeId: u.id }), !active || owned || ts.balance < u.cost, owned ? '✓' : String(5 + i)))
    })
    c.appendChild(mk(this.pack.ui.endTurn, 'btn-end', () => this.act({ type: 'endTurn' }), !active, 'E'))
    return c
  }

  private puzzlePanel(): HTMLElement {
    const p = el('section', 'panel puzzle-panel')
    p.appendChild(el('h2', 'panel-title', this.pack.ui.puzzleTitle))
    const st = this.puzzle.getState()
    if (!st.current) {
      p.appendChild(el('p', 'empty', this.pack.ui.noEvents))
      return p
    }
    p.appendChild(el('p', 'puzzle-prompt', st.current.prompt))
    const row = el('div', 'puzzle-choices')
    st.current.choices.forEach((choice, i) => {
      const b = el('button', 'btn btn-puzzle', `${choice} <kbd>${i + 1}</kbd>`)
      b.addEventListener('click', () => this.answerPuzzle(choice))
      row.appendChild(b)
    })
    p.appendChild(row)
    p.appendChild(el('div', 'puzzle-meta', `Solved ${st.solved} · Failed ${st.failed} · Payout +${st.current.payout}`))
    return p
  }

  private marketPanel(s: RunState): HTMLElement {
    const p = el('section', 'panel market-panel')
    p.appendChild(el('h2', 'panel-title', this.pack.ui.marketTitle))
    const m = this.market.getState()
    p.appendChild(el('div', 'market-banked', tpl(this.pack.ui.marketBanked, { banked: m.banked })))

    const depositBtn = el('button', 'btn btn-cargo', this.pack.ui.marketDeposit)
    depositBtn.disabled = this.deposited || s.balance <= 0
    depositBtn.addEventListener('click', () => {
      const res = this.market.step({ type: 'deposit', amount: s.balance })
      if (res.ok) {
        this.deposited = true
        this.sound.play('coin')
        this.render()
      } else {
        this.flashError(res.error ?? 'Deposit failed')
      }
    })
    p.appendChild(depositBtn)

    const list = el('ul', 'market-list')
    for (const u of MARKET_UPGRADES) {
      const owned = m.owned.includes(u.id)
      const li = el('li', 'market-item')
      const info = el('div', 'market-info')
      const upName = this.pack.upgrades[u.id]?.name ?? u.name
      info.appendChild(el('div', 'market-name', upName))
      info.appendChild(el('div', 'market-desc', this.pack.upgrades[u.id]?.description ?? u.description))
      li.appendChild(info)
      const btn = el('button', 'btn btn-upgrade', owned ? this.pack.ui.marketOwned : `${this.pack.ui.marketBuy} (${u.cost})`)
      btn.disabled = owned || m.banked < u.cost
      btn.addEventListener('click', () => {
        const res = this.market.step({ type: 'buy', upgradeId: u.id })
        if (res.ok) {
          this.sound.play('upgrade')
          this.render()
        } else {
          this.sound.play('error')
          this.flashError(res.error ?? 'Purchase failed')
        }
      })
      li.appendChild(btn)
      list.appendChild(li)
    }
    p.appendChild(list)
    return p
  }

  private ledgerPanel(s: RunState): HTMLElement {
    const p = el('section', 'panel')
    p.appendChild(el('h2', 'panel-title', this.pack.ui.ledgerTitle))
    const list = el('ul', 'ledger-list')
    const entries = [...s.turnState.ledger].slice(-12).reverse()
    if (entries.length === 0) list.appendChild(el('li', 'empty', this.pack.ui.noTransactions))
    for (const e of entries) {
      const li = el('li', `ledger-entry ${e.amount >= 0 ? 'pos' : 'neg'}`)
      li.appendChild(el('span', 'ledger-amt', `${e.amount >= 0 ? '+' : ''}${e.amount}`))
      li.appendChild(el('span', 'ledger-desc', `${e.label} (T${e.turn})`))
      list.appendChild(li)
    }
    p.appendChild(list)
    return p
  }

  private logPanel(s: RunState): HTMLElement {
    const p = el('section', 'panel')
    p.appendChild(el('h2', 'panel-title', this.pack.ui.logTitle))
    const list = el('ul', 'log-list')
    const events = [...s.events, ...s.turnState.events].slice(-14).reverse()
    if (events.length === 0) list.appendChild(el('li', 'empty', this.pack.ui.noEvents))
    for (const e of events) list.appendChild(el('li', 'log-entry', e))
    p.appendChild(list)
    return p
  }

  private footer(s: RunState): HTMLElement {
    const f = el('footer', 'footer')
    const best = this.best
    f.appendChild(el('span', 'best-run', best ? tpl(this.pack.ui.bestRunTemplate, { balance: best.balance, districts: best.districtsCleared, turns: best.turns }) : this.pack.ui.noBestRun))
    if (s.status !== 'active') {
      const again = el('button', 'btn btn-end', this.pack.ui.playAgain)
      again.addEventListener('click', () => this.newRun())
      f.appendChild(again)
    }
    return f
  }

  private act(action: Action) {
    const res = this.run.step(action)
    if (!res.ok) {
      this.sound.play('error')
      this.flashError(res.error ?? this.pack.ui.lostStatus)
    } else {
      this.sound.play(this.soundFor(action.type))
      this.pulseCoin()
    }
    const st = this.run.getState().status
    if (st !== 'active') {
      this.sound.play(st === 'won' ? 'win' : 'lose')
      this.finalizeRun()
    }
    this.render()
  }

  private answerPuzzle(answer: number) {
    const res = this.puzzle.step({ type: 'answer', answer })
    if (!res.ok) {
      this.flashError(res.error ?? 'No puzzle')
      return
    }
    if (res.correct) {
      this.sound.play('coin')
      const runRes = this.run.step({ type: 'puzzleBonus', amount: res.payout ?? 0 })
      if (!runRes.ok) {
        // run over or invalid — still show puzzle result
      }
      this.pulseCoin()
    } else {
      this.sound.play('error')
    }
    const st = this.run.getState().status
    if (st !== 'active') {
      this.sound.play(st === 'won' ? 'win' : 'lose')
      this.finalizeRun()
    }
    this.render()
  }

  private soundFor(type: Action['type']): SoundName {
    switch (type) {
      case 'dockShip': return 'dock'
      case 'repair': return 'repair'
      case 'sortCargo': return 'cargo'
      case 'buyUpgrade': return 'upgrade'
      case 'endTurn': return 'end'
      case 'districtBonus': return 'coin'
      case 'puzzleBonus': return 'coin'
      default: return 'click'
    }
  }

  private pulseCoin() {
    const c = this.root.querySelector('.coin-counter')
    if (!c) return
    c.classList.remove('coin-pulse')
    void (c as HTMLElement).offsetWidth
    c.classList.add('coin-pulse')
  }

  private flashError(msg: string) {
    const toast = el('div', 'toast toast-error', msg)
    this.root.appendChild(toast)
    setTimeout(() => toast.remove(), 1800)
  }

  private finalizeRun() {
    const s = this.run.getState()
    const run: BestRun = { seed: s.seed, balance: s.balance, districtsCleared: s.districtsCleared, turns: s.turn, status: s.status }
    this.best = recordBestRun(this.best, run)
    this.saveBest(this.best)
  }

  private newRun(seed?: number) {
    this.seed = seed ?? Math.floor(Math.random() * 1e9)
    this.run = createRun(this.seed)
    this.puzzle = createPuzzleGame(this.seed)
    this.deposited = false
    this.coinDisplay = 0
    this.sound.play('click')
    this.render()
  }

  private keyHandler = (e: KeyboardEvent) => {
    const s = this.run.getState()
    if (s.status !== 'active') {
      if (e.key === 'Enter') this.newRun()
      return
    }
    const k = e.key.toLowerCase()
    if (k === 'd') this.act({ type: 'dockShip' })
    else if (k === 'r') this.act({ type: 'repair' })
    else if (k === 'c') this.act({ type: 'sortCargo' })
    else if (k === 'e') this.act({ type: 'endTurn' })
    else if (k === 'enter') this.act({ type: 'endTurn' })
    else if (/^[1-4]$/.test(k)) {
      const st = this.puzzle.getState()
      const idx = Number(k) - 1
      if (st.current && idx < st.current.choices.length) this.answerPuzzle(st.current.choices[idx])
    } else if (/^[5-9]$/.test(k)) {
      const idx = Number(k) - 5
      const u = UPGRADES[idx]
      if (u) this.act({ type: 'buyUpgrade', upgradeId: u.id })
    }
  }

  private bindKeys() {
    window.addEventListener('keydown', this.keyHandler)
  }

  destroy() {
    window.removeEventListener('keydown', this.keyHandler)
    cancelAnimationFrame(this.coinRaf)
  }

  private animateCoin(target: number) {
    cancelAnimationFrame(this.coinRaf)
    const start = this.coinDisplay
    const diff = target - start
    if (diff === 0) { this.setCoinText(target); return }
    const t0 = performance.now()
    const dur = 500
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur)
      const eased = 1 - Math.pow(1 - p, 3)
      const val = Math.round(start + diff * eased)
      this.setCoinText(val)
      if (p < 1) this.coinRaf = requestAnimationFrame(tick)
      else this.coinDisplay = target
    }
    this.coinRaf = requestAnimationFrame(tick)
    this.coinDisplay = target
  }

  private setCoinText(v: number) {
    const num = this.root.querySelector('.coin-num')
    if (num) num.textContent = String(v)
  }
}

export function mountApp(root: HTMLElement, seed?: number, pack?: ContentPack) {
  return new HarborUI(root, seed, pack)
}

export function seedFromUrl(): number | undefined {
  const m = /[?&]seed=([^&]+)/.exec(location.search)
  if (!m) return undefined
  const raw = m[1]
  if (raw.startsWith('hq-')) {
    try { return decodeSeed(raw) } catch { return undefined }
  }
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}
