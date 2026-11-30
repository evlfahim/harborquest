/** Content pack interface — all names, flavor text and terms live here. */

export interface ContentPack {
  id: string
  name: string
  gameTitle: string
  terms: {
    coin: string
    ship: string
    dock: string
    pier: string
    warehouse: string
    buoy: string
    district: string
    cargo: string
    tide: string
    ledger: string
    eventLog: string
    bestRun: string
    seed: string
    upgrade: string
    market: string
  }
  ui: {
    dockShip: string
    repair: string
    sortCargo: string
    endTurn: string
    newRun: string
    playAgain: string
    copySeed: string
    copied: string
    soundOn: string
    soundOff: string
    noTransactions: string
    noEvents: string
    noBestRun: string
    bestRunTemplate: string // {balance} {districts} {turns}
    turnTargetTemplate: string // {turn} {target}
    shipsTemplate: string // {docked} {max} {damaged}
    debtTemplate: string // {debt} {best}
    districtStatusTemplate: string // {district} {count}
    wonStatus: string
    lostStatus: string
    ledgerTitle: string
    logTitle: string
    puzzleTitle: string
    marketTitle: string
    marketDeposit: string
    marketDepositAmount: string
    puzzleSolved: string
    puzzleFailed: string
    marketEmpty: string
    marketOwned: string
    marketBuy: string
    marketBanked: string
    marketDepositLabel: string
  }
  upgrades: Record<string, { name: string; description: string }>
  art: {
    coinIcon: string
    shipIcon: string
    buoyIcon: string
    warehouseIcon: string
    tileIcons: Record<string, string> // tile type -> icon ('' = none)
  }
}

/** Procedural fallback art: deterministic glyph from a seed + key. */
export function fallbackArt(seed: number, key: string): string {
  const glyphs = ['⚓', '⛵', '🛳️', '📦', '🛢️', '⛽', '🧭', '🪝', '🧰', '🪞']
  let h = seed >>> 0
  for (let i = 0; i < key.length; i++) h = (Math.imul(h ^ key.charCodeAt(i), 0x01000193) >>> 0)
  return glyphs[h % glyphs.length]
}

/** Fill missing art entries with deterministic procedural fallbacks. */
export function withArtFallback(pack: ContentPack, seed = 0): ContentPack {
  const art = pack.art
  const tileIcons: Record<string, string> = {}
  for (const [k, v] of Object.entries(art.tileIcons ?? {})) tileIcons[k] = v || fallbackArt(seed, `tile:${k}`)
  return {
    ...pack,
    art: {
      coinIcon: art.coinIcon || fallbackArt(seed, 'coin'),
      shipIcon: art.shipIcon || fallbackArt(seed, 'ship'),
      buoyIcon: art.buoyIcon || fallbackArt(seed, 'buoy'),
      warehouseIcon: art.warehouseIcon || fallbackArt(seed, 'warehouse'),
      tileIcons,
    },
  }
}
