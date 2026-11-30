/** Procedural harbor map generator — pure TypeScript, no DOM. */
import { createRng, rngInt, rngShuffle } from './rng'

export type TileType = 'water' | 'land' | 'dock' | 'pier' | 'warehouse' | 'buoy'

export interface Tile {
  x: number
  y: number
  type: TileType
}

export interface HarborMap {
  width: number
  height: number
  tiles: Tile[][]
  docks: Tile[]
  piers: Tile[]
  warehouses: Tile[]
  buoys: Tile[]
}

export interface MapOptions {
  width?: number
  height?: number
  dockCount?: number
  pierCount?: number
  warehouseCount?: number
  buoyCount?: number
}

function idx(x: number, y: number, w: number): number {
  return y * w + x
}

export function generateMap(seed: number, opts: MapOptions = {}): HarborMap {
  const width = opts.width ?? 14
  const height = opts.height ?? 9
  const dockCount = opts.dockCount ?? 4
  const pierCount = opts.pierCount ?? 2
  const warehouseCount = opts.warehouseCount ?? 2
  const buoyCount = opts.buoyCount ?? 5
  const rng = createRng(seed)

  // Base: water everywhere, land strip along the bottom (shore).
  const tiles: Tile[][] = []
  for (let y = 0; y < height; y++) {
    const row: Tile[] = []
    for (let x = 0; x < width; x++) {
      const isLand = y >= height - 2
      row.push({ x, y, type: isLand ? 'land' : 'water' })
    }
    tiles.push(row)
  }

  const docks: Tile[] = []
  const piers: Tile[] = []
  const warehouses: Tile[] = []
  const buoys: Tile[] = []

  // Warehouses on the land strip (bottom two rows).
  const landCells: Tile[] = []
  for (let y = height - 2; y < height; y++) {
    for (let x = 0; x < width; x++) landCells.push(tiles[y][x])
  }
  const chosenWarehouses = rngShuffle(rng, landCells).slice(0, warehouseCount)
  for (const t of chosenWarehouses) {
    t.type = 'warehouse'
    warehouses.push(t)
  }

  // Docks: vertical extensions from the shore into the water.
  const dockXs = rngShuffle(rng, Array.from({ length: width }, (_, x) => x)).slice(0, dockCount).sort((a, b) => a - b)
  for (const x of dockXs) {
    const len = rngInt(rng, 1, 2)
    for (let i = 0; i < len; i++) {
      const y = height - 3 - i
      if (y < 0) break
      const t = tiles[y][x]
      if (t.type === 'water') {
        t.type = 'dock'
        docks.push(t)
      }
    }
  }

  // Piers: horizontal extensions from the shore, one row above docks.
  const pierRow = height - 3
  const pierXs = rngShuffle(rng, Array.from({ length: width }, (_, x) => x)).slice(0, pierCount)
  for (const x of pierXs) {
    const y = pierRow
    if (y < 0) continue
    const t = tiles[y][x]
    if (t.type === 'water') {
      t.type = 'pier'
      piers.push(t)
      // extend pier horizontally one cell if free
      const dir = rng() < 0.5 ? 1 : -1
      const nx = x + dir
      if (nx >= 0 && nx < width && tiles[y][nx].type === 'water') {
        tiles[y][nx].type = 'pier'
        piers.push(tiles[y][nx])
      }
    }
  }

  // Buoys: scattered in open water (not on docks/piers/land).
  const waterCells: Tile[] = []
  for (let y = 0; y < height - 2; y++) {
    for (let x = 0; x < width; x++) {
      if (tiles[y][x].type === 'water') waterCells.push(tiles[y][x])
    }
  }
  const chosenBuoys = rngShuffle(rng, waterCells).slice(0, buoyCount)
  for (const t of chosenBuoys) {
    t.type = 'buoy'
    buoys.push(t)
  }

  return { width, height, tiles, docks, piers, warehouses, buoys }
}

export function mapKey(map: HarborMap): string {
  // Stable serialization for equality checks / seed sharing.
  const rows = map.tiles.map((row) => row.map((t) => t.type[0]).join(''))
  return `${map.width}x${map.height}|${rows.join('/')}`
}

export function tileAt(map: HarborMap, x: number, y: number): Tile | undefined {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return undefined
  return map.tiles[y][x]
}

export { idx }
