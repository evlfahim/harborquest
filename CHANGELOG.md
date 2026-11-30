# Changelog

All notable changes to HarborQuest are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-11-30

First playable release.

### Added

- Seeded RNG (mulberry32-style) with `rngInt`, `rngPick`, `rngShuffle`
- Procedural harbor map generator (docks, piers, warehouses, buoys) — same seed yields the same map
- Economy engine: balance, income per docked ship, upkeep per district, debt/interest, and a ledger
- Turn loop with validated actions: dock ship, repair, sort cargo, buy upgrade, end turn, district bonus, puzzle bonus
- Puzzle rooms: docking, cargo-sorting, and tide-timing puzzles with seeded solutions and payouts
- Between-run market: permanent upgrades (bigger warehouse, faster ferry, sturdier docks) with costs and effects
- Run structure: districts, win/lose conditions, best-run record, seed sharing (`hq-<base36>` codes, `?seed=` URL param)
- Pixel-styled UI: animated coin counter, balance ledger, event log, puzzle panel, market panel
- Sound effects and CSS animations; mobile-friendly touch controls and keyboard controls
- Content-pack separation: all names, flavor text and terms in `src/content/` with a procedural art fallback
- Plugin-ready pure TypeScript core (`src/game/`) with zero DOM dependencies and a small host API
- Vitest suite covering RNG, map, economy, turn, puzzles, market, run, content packs, and UI smoke tests
