/** HarborQuest UI — pixel-styled harbor view, animated coin counter, ledger, event log, controls. */
import { createRun, encodeSeed, decodeSeed, recordBestRun, type RunGame, type RunState, type BestRun } from '../game/run'
import type { Action } from '../game/turn'
import { UPGRADES } from '../game/turn'
import { SoundManager, type SoundName } from './sound'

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

  constructor(root: HTMLElement, seed?: number) {
    this.root = root
    this.seed = seed ?? Math.floor(Math.random() * 1e9)
    this.run = createRun(this.seed)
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
    const panels = el('div', 'panels')
    panels.appendChild(this.ledgerPanel(s))
    panels.appendChild(this.logPanel(s))
    this.root.appendChild(panels)
    this.root.appendChild(this.footer(s))
    this.animateCoin(s.balance)
  }

  private header(s: RunState): HTMLElement {
    const h = el('header', 'header')
    const title = el('h1', 'title', '⚓ HarborQuest')
    const seedRow = el('div', 'seed-row')
    const seedCode = encodeSeed(s.seed)
    const seedLabel = el('span', 'seed-code', seedCode)
    const copyBtn = el('button', 'btn btn-small', 'Copy seed')
    copyBtn.addEventListener('click', () => {
      navigator.clipboard?.writeText(seedCode).catch(() => {})
      copyBtn.textContent = 'Copied!'
      setTimeout(() => { copyBtn.textContent = 'Copy seed' }, 1200)
    })
    const muteBtn = el('button', 'btn btn-small', this.sound.isMuted ? '🔇 Sound' : '🔊 Sound')
    muteBtn.addEventListener('click', () => {
      const m = this.sound.toggleMute()
      muteBtn.textContent = m ? '🔇 Sound' : '🔊 Sound'
      if (!m) this.sound.play('click')
    })
    const newBtn = el('button', 'btn btn-small', 'New run')
    newBtn.addEventListener('click', () => this.newRun())
    seedRow.append(seedLabel, copyBtn, muteBtn, newBtn)
    const status = el('div', `status status-${s.status}`,
      s.status === 'active' ? `District ${s.district}/${s.districtCount}` : s.status === 'won' ? '🏆 Harbor secured!' : '💀 Run over')
    h.append(title, seedRow, status)
    return h
  }

  private coinBar(s: RunState): HTMLElement {
    const bar = el('div', 'coin-bar')
    const coin = el('div', 'coin-counter')
    const coinIcon = el('span', 'coin-icon', '🪙')
    const coinNum = el('span', 'coin-num', String(this.coinDisplay))
    coin.append(coinIcon, coinNum)
    const meta = el('div', 'coin-meta')
    meta.appendChild(el('div', 'meta-line', `Turn ${s.turn} · Target ${s.targetBalance}`))
    meta.appendChild(el('div', 'meta-line', `Ships ${s.turnState.dockedShips}/${s.turnState.maxDocks} · Damaged ${s.turnState.damagedDocks}`))
    meta.appendChild(el('div', 'meta-line', `Debt ${s.turnState.debt} · Best balance ${s.bestBalance}`))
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
          t.appendChild(el('span', 'ship', '⛵'))
          shipIdx++
        } else if (tile.type === 'buoy') {
          t.appendChild(el('span', 'buoy-icon', '🔴'))
        } else if (tile.type === 'warehouse') {
          t.appendChild(el('span', 'wh-icon', '🏚️'))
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
      const b = el('button', `btn ${cls}`, `${label} <kbd>${key}</kbd>`)
      b.innerHTML = `${label} <kbd>${key}</kbd>`
      b.disabled = disabled
      b.addEventListener('click', fn)
      return b
    }

    c.appendChild(mk('Dock ship', 'btn-dock', () => this.act({ type: 'dockShip' }), !active || ts.dockedShips >= ts.maxDocks || ts.balance < 5, 'D'))
    c.appendChild(mk('Repair', 'btn-repair', () => this.act({ type: 'repair' }), !active || ts.damagedDocks <= 0 || ts.balance < 8, 'R'))
    c.appendChild(mk('Sort cargo', 'btn-cargo', () => this.act({ type: 'sortCargo' }), !active || !ts.cargoPending, 'C'))
    for (const u of UPGRADES) {
      const owned = ts.upgrades.includes(u.id)
      c.appendChild(mk(`${u.name} (${u.cost})`, 'btn-upgrade', () => this.act({ type: 'buyUpgrade', upgradeId: u.id }), !active || owned || ts.balance < u.cost, owned ? '✓' : 'U'))
    }
    c.appendChild(mk('End turn', 'btn-end', () => this.act({ type: 'endTurn' }), !active, 'E'))
    return c
  }

  private ledgerPanel(s: RunState): HTMLElement {
    const p = el('section', 'panel')
    p.appendChild(el('h2', 'panel-title', 'Ledger'))
    const list = el('ul', 'ledger-list')
    const entries = [...s.turnState.ledger].slice(-12).reverse()
    if (entries.length === 0) list.appendChild(el('li', 'empty', 'No transactions yet'))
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
    p.appendChild(el('h2', 'panel-title', 'Event log'))
    const list = el('ul', 'log-list')
    const events = [...s.events, ...s.turnState.events].slice(-14).reverse()
    if (events.length === 0) list.appendChild(el('li', 'empty', 'No events yet'))
    for (const e of events) list.appendChild(el('li', 'log-entry', e))
    p.appendChild(list)
    return p
  }

  private footer(s: RunState): HTMLElement {
    const f = el('footer', 'footer')
    const best = this.best
    f.appendChild(el('span', 'best-run', best ? `Best run: ${best.balance}c · ${best.districtsCleared} districts · ${best.turns} turns` : 'No best run yet'))
    if (s.status !== 'active') {
      const again = el('button', 'btn btn-end', 'Play again')
      again.addEventListener('click', () => this.newRun())
      f.appendChild(again)
    }
    return f
  }

  private act(action: Action) {
    const res = this.run.step(action)
    if (!res.ok) {
      this.sound.play('error')
      this.flashError(res.error ?? 'Action failed')
    } else {
      this.sound.play(this.soundFor(action.type))
      this.pulseCoin()
    }
    this.render()
    const st = this.run.getState().status
    if (st !== 'active') {
      this.sound.play(st === 'won' ? 'win' : 'lose')
      this.finalizeRun()
    }
  }

  private soundFor(type: Action['type']): SoundName {
    switch (type) {
      case 'dockShip': return 'dock'
      case 'repair': return 'repair'
      case 'sortCargo': return 'cargo'
      case 'buyUpgrade': return 'upgrade'
      case 'endTurn': return 'end'
      case 'districtBonus': return 'coin'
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
    this.coinDisplay = 0
    this.sound.play('click')
    this.render()
  }

  private bindKeys() {
    window.addEventListener('keydown', (e) => {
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
      else if (k === 'u') this.act({ type: 'buyUpgrade', upgradeId: UPGRADES[0].id })
      else if (k === 'enter') this.act({ type: 'endTurn' })
    })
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

export function mountApp(root: HTMLElement, seed?: number) {
  return new HarborUI(root, seed)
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
