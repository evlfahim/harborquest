import { describe, it, expect } from 'vitest'
import { generateMap, mapKey, tileAt } from './map'
import { createRng, rngInt, rngShuffle } from './rng'

describe('seeded RNG', () => {
  it('produces deterministic sequence for same seed', () => {
    const a = createRng(123)
    const b = createRng(123)
    for (let i = 0; i < 100; i++) expect(a()).toBe(b())
  })
  it('differs across seeds', () => {
    const a = createRng(1)
    const b = createRng(2)
    const seqA = Array.from({ length: 10 }, () => a())
    const seqB = Array.from({ length: 10 }, () => b())
    expect(seqA).not.toEqual(seqB)
  })
  it('rngInt stays in range', () => {
    const rng = createRng(7)
    for (let i = 0; i < 200; i++) {
      const v = rngInt(rng, 3, 6)
      expect(v).toBeGreaterThanOrEqual(3)
      expect(v).toBeLessThanOrEqual(6)
    }
  })
  it('rngShuffle preserves elements', () => {
    const rng = createRng(9)
    const src = [1, 2, 3, 4, 5, 6, 7, 8]
    const out = rngShuffle(rng, src)
    expect(out.slice().sort()).toEqual(src.slice().sort())
  })
})

describe('generateMap', () => {
  it('same seed yields identical map', () => {
    const a = generateMap(42)
    const b = generateMap(42)
    expect(mapKey(a)).toBe(mapKey(b))
    expect(a.docks.map((t) => [t.x, t.y])).toEqual(b.docks.map((t) => [t.x, t.y]))
    expect(a.buoys.map((t) => [t.x, t.y])).toEqual(b.buoys.map((t) => [t.x, t.y]))
  })
  it('different seeds yield different maps', () => {
    expect(mapKey(generateMap(1))).not.toBe(mapKey(generateMap(2)))
  })
  it('places warehouses on land, buoys in water', () => {
    const m = generateMap(99)
    for (const w of m.warehouses) expect(w.y).toBeGreaterThanOrEqual(m.height - 2)
    for (const b of m.buoys) expect(b.y).toBeLessThan(m.height - 2)
  })
  it('docks are adjacent to shore', () => {
    const m = generateMap(5)
    for (const d of m.docks) expect(d.y).toBeGreaterThanOrEqual(m.height - 4)
  })
  it('tileAt bounds-checks', () => {
    const m = generateMap(3)
    expect(tileAt(m, 0, 0)).toBeDefined()
    expect(tileAt(m, -1, 0)).toBeUndefined()
    expect(tileAt(m, 0, m.height)).toBeUndefined()
  })
})
