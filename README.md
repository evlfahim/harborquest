# HarborQuest

A browser roguelike/economy puzzle: manage a tiny harbor — dock ships, price cargo, solve puzzles — with money as the core mechanic.

## Develop

```sh
npm install
npm run dev
```

## Test

```sh
npm test
```

## Build

```sh
npm run build
```

## Architecture

- `src/game/` — pure TypeScript core engine (no DOM imports): `createGame(seed)`, `step(action)`, `getState()`
- `src/ui/` — DOM/canvas UI (added in later steps)
- `src/content/` — content packs (added in later steps)
