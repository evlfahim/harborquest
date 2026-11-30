# HarborQuest

A browser roguelike/economy puzzle where every run is a tiny harbor you manage — dock ships, price cargo, and solve puzzles — with money as the core mechanic that drives every decision.

![HarborQuest desktop](docs/screenshots/desktop.png)

![HarborQuest mobile](docs/screenshots/mobile.png)

## Why HarborQuest is different

| Alternative | What it does | HarborQuest |
| --- | --- | --- |
| Generic roguelikes (money as cosmetic score) | Track coins but never make them drive decisions | Every action — dock, repair, trade, gamble — is a transaction with a visible balance |
| Boilerplate roguelikes (demo, no economy) | Ship a playable demo but no real economy loop | Real economy from day one: income, costs, debt, interest |
| Deckbuilders / poker roguelikes (abstract currency) | Abstract tokens with no physical meaning | Currency tied to physical harbor assets (docks, warehouses, buoys) so spending feels consequential |
| Static-map roguelikes | One fixed map | Procedurally generated harbor layouts every run — no two harbors alike |

## Features

- Procedurally generated harbor map (docks, piers, warehouses, buoys)
- Turn-based economy loop: income from docked ships, upkeep per district, debt interest, events
- Puzzle rooms: docking, cargo-sorting, and tide-timing puzzles that pay out on solve
- Between-run market: permanent upgrades (bigger warehouse, faster ferry, sturdier docks) with banked coins
- Run-based structure: descend through harbor districts, lose money on failure, keep a best-run record
- Seeded generation: runs are reproducible and shareable via seed (`hq-<base36>`)
- Pixel-styled UI with animated coin counter, balance ledger, and event log
- Mobile-friendly touch controls and keyboard controls
- Sound effects and juicy CSS animations
- Content-pack separation: all names, flavor text, and terms come from a content pack
- Plugin-ready core: pure TypeScript engine with zero DOM dependencies

## Install and run

```sh
npm install
npm run dev      # start the dev server (Vite)
```

Open the printed local URL. The game is a static SPA — `npm run build` produces a deployable `dist/` folder.

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm test` | Run the Vitest suite (unit + integration tests) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run build` | Type-check (`tsc`) and build the static bundle |
| `npm run preview` | Serve the production build locally |

## How to play

- Each turn: dock ships, repair docks, sort cargo, buy upgrades, then end the turn.
- Docked ships generate income; districts charge upkeep; debt accrues interest.
- Solve puzzle rooms for payouts.
- Clear all districts to win; go bankrupt or hit the turn limit to lose.
- Runs are seeded: share your seed via the copy-seed button or `?seed=` URL param to replay the same harbor.
- Best-run record is stored in `localStorage`.

Controls: buttons, or keyboard (`D` dock, `R` repair, `C` cargo, `5`/`6`/`7` buy upgrades 1–3, `E`/`Enter` end turn, `1`–`4` answer puzzle, `Enter` start a new run when finished).

## Architecture

```
src/game/      Pure TypeScript core engine — no DOM or browser globals.
src/ui/        DOM/canvas UI (HarborUI, sound synth).
src/content/   Content packs — all names, flavor text and terms.
```

- `src/game/rng.ts` — seeded RNG (mulberry32-style), `rngInt`, `rngPick`, `rngShuffle`
- `src/game/map.ts` — procedural harbor map generator (docks, piers, warehouses, buoys)
- `src/game/economy.ts` — balance, income, upkeep, debt/interest, ledger
- `src/game/turn.ts` — turn loop: actions (dockShip, repair, sortCargo, buyUpgrade, endTurn, districtBonus, puzzleBonus) with validation
- `src/game/puzzles.ts` — docking / cargo / tide puzzles with seeded solutions and payouts
- `src/game/market.ts` — between-run market: permanent upgrades with costs and effects
- `src/game/run.ts` — districts, win/lose, best-run record, seed sharing
- `src/content/` — `ContentPack` interface + `defaultPack` + procedural art fallback

## Tests

```sh
npm test
```

Tests live next to the code (`*.test.ts`) and cover RNG determinism, map generation, economy transactions, turn validation, puzzles, market, run structure, and content packs.

## Turning the core into a plugin

The engine in `src/game/` is a pure TypeScript module with zero DOM imports, so it can be embedded in any host (web page, Discord bot, desktop shell, another game).

```ts
import { createRun, encodeSeed, decodeSeed } from 'harborquest/game' // or src/game/index.ts

const run = createRun(12345)          // seeded, reproducible
run.getState()                        // snapshot of the run (balance, district, turn, events)
run.step({ type: 'dockShip' })        // apply an action; returns { ok, error?, state }
run.step({ type: 'endTurn' })
```

Small API surface:

- `createGame(seed)` — minimal smoke-test game (`getState()`)
- `createTurnGame(seed, config?)` — turn loop with actions and validation
- `createRun(seed, config?)` — full run structure (districts, win/lose, best-run)
- `createMarket(seed, config?)` — between-run market
- `createPuzzleGame(seed, config?)` / `generatePuzzle(seed, turn, type?)` / `checkAnswer(puzzle, answer)`
- `encodeSeed(seed)` / `decodeSeed(code)` — `hq-<base36>` sharing codes
- `recordBestRun(best, run)` — best-run comparison (won run → balance → districts → turns)

### Content packs

All names, flavor text and terms come from a `ContentPack` (`src/content/types.ts`). A host can supply its own pack:

```ts
import { defaultPack, withArtFallback } from 'harborquest/content'

const pack = withArtFallback({ ...defaultPack, gameTitle: 'My Harbor', terms: { ...defaultPack.terms, coin: 'shells' } })
```

`withArtFallback(pack, seed)` fills in any missing art with procedural placeholders, so a partial pack still renders.

### Host integration notes

- The engine never touches `window`, `document`, `localStorage` or `Math.random` — all randomness flows from the seed.
- `getState()` returns defensive snapshots; mutate nothing you receive.
- Persistence (best-run record, settings) is the host's job — the engine only computes `BestRun` values.
- The UI (`src/ui/app.ts`) is a thin shell over the engine; a plugin host can render `RunState` however it likes.

## License

Private / unlicensed — all rights reserved by the project owner.
