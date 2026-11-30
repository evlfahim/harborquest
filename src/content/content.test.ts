import { describe, it, expect } from 'vitest'
import { defaultPack, withArtFallback, fallbackArt } from './index'

describe('content packs', () => {
  it('default pack has all required terms and ui strings', () => {
    expect(defaultPack.id).toBe('default')
    for (const v of Object.values(defaultPack.terms)) expect(v.length).toBeGreaterThan(0)
    for (const v of Object.values(defaultPack.ui)) expect(v.length).toBeGreaterThan(0)
    expect(Object.keys(defaultPack.upgrades).length).toBeGreaterThan(0)
  })

  it('fallbackArt is deterministic and returns a glyph', () => {
    expect(fallbackArt(42, 'coin')).toBe(fallbackArt(42, 'coin'))
    expect(fallbackArt(42, 'coin').length).toBeGreaterThan(0)
  })

  it('withArtFallback fills missing art deterministically', () => {
    const sparse = { ...defaultPack, art: { coinIcon: '', shipIcon: '', buoyIcon: '', warehouseIcon: '', tileIcons: { water: '' } } }
    const a = withArtFallback(sparse, 7)
    const b = withArtFallback(sparse, 7)
    expect(a.art.coinIcon).toBe(b.art.coinIcon)
    expect(a.art.coinIcon.length).toBeGreaterThan(0)
    expect(a.art.tileIcons.water.length).toBeGreaterThan(0)
  })

  it('withArtFallback keeps provided art', () => {
    const p = withArtFallback(defaultPack, 1)
    expect(p.art.coinIcon).toBe('🪙')
  })
})
