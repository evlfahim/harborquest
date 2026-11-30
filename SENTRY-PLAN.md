# HarborQuest

> HarborQuest: a browser roguelike/economy puzzle where every run is a tiny harbor you manage—docking ships, pricing cargo, and solving puzzles—with money as the core mechanic that drives every decision.

Task: HarborQuest: browser roguelike/economy puzzle where you manage a tiny harbor and solve puzzles; better than generic roguelikes by making money the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic roguelikes that treat money as a cosmetic score: HarborQuest makes every action (dock, repair, trade, gamble) a transaction with a visible balance
- Boilerplate-style roguelikes that ship a demo but no economy: HarborQuest ships a real economy loop (income, costs, debt, interest) from day one
- Deckbuilders/poker roguelikes with abstract currency: HarborQuest ties currency to physical harbor assets (docks, warehouses, buoys) so spending feels consequential
- Static-map roguelikes: HarborQuest generates harbor layouts procedurally each run so no two harbors are alike

## Features
- Procedurally generated harbor map (docks, piers, warehouses, buoys) with rooms/tiles
- Turn-based economy loop: each turn you earn from docked ships, pay upkeep, and face events
- Puzzle rooms: docking puzzles, cargo-sorting puzzles, and tide-timing puzzles that pay out on solve
- Shop/market between runs: buy permanent upgrades (bigger warehouse, faster ferry, sturdier docks) with banked coins
- Run-based roguelike structure: descend/advance through harbor districts, lose money on failure, keep best-run record
- Seeded procedural generation so runs are reproducible and shareable via seed
- Pixel-styled UI with animated coin counter, balance ledger, and event log
- Mobile-friendly touch controls and keyboard controls
- Sound effects and juicy CSS animations
- Content-pack separation: all names, flavor text, and terms come from a content pack so the game can be reskinned
- Plugin-ready core: engine logic (economy, map gen, puzzle solving) is pure TypeScript with no DOM dependencies

## Stack
TypeScript + Vite + vanilla DOM/canvas UI (no paid services); core engine in src/game/ with zero DOM imports, UI in src/ui/, content packs in src/content/, tests with Vitest; static SPA deployable to any static host

## Becoming a plugin
Core engine is a pure TypeScript module (src/game/) with no DOM or browser globals; it can be wrapped as a plugin by importing the engine and rendering it in any host (e.g., a web page, a Discord bot, or a desktop shell). Expose a small API: createGame(seed), step(action), getState(), and a content-pack interface so hosts can supply their own terms/art.

## Steps
- [x] 1. Set up Vite + TypeScript project with Vitest; add npm scripts (dev, build, test) and a src/game/ core folder with a smoke test
- [x] 2. Implement seeded RNG and procedural harbor map generator (docks, piers, warehouses, buoys) with a test that the same seed yields the same map
- [x] 3. Implement the economy engine: balance, income per docked ship, upkeep per district, debt/interest, and a ledger; add unit tests for each transaction
- [x] 4. Implement the turn loop: player actions (dock ship, repair, sort cargo, buy upgrade, end turn) with validation and tests
- [x] 5. Implement puzzle rooms: docking, cargo-sorting, and tide-timing puzzles with seeded solutions and payouts; add tests for solve/fail paths
- [x] 6. Implement the market/shop between runs: permanent upgrades with costs and effects; add tests for purchase and effect application
- [x] 7. Implement run structure: districts, win/lose conditions, best-run record, and seed sharing; add integration tests
- [x] 8. Build the UI: pixel-styled harbor view, animated coin counter, balance ledger, event log, and touch/keyboard controls
- [x] 9. Add sound effects and CSS animations; verify mobile layout
- [x] 10. Separate content packs: move all names/flavor/terms into src/content/default/ with a procedural fallback for missing art
- [x] 11. Write README with how to run locally, how to test, and how to turn the core into a plugin
- [x] 12. Surface puzzle rooms and the between-run market in HarborUI (puzzle prompt, market panel, purchase path)
- [ ] 13. Fix encodeSeed/decodeSeed for negative seeds and the recordBestRun tiebreak so a won run beats a short lost run
- [ ] 14. Fix finalizeRun best-run timing so the footer and play-again button render fresh state
- [ ] 15. Add per-upgrade keyboard keys, remove the keyboard listener on teardown, and add a UI smoke test
