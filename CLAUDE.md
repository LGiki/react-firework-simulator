# react-fireworks (Component Library)

A firework simulator React component library built with React, TypeScript, Vite, and Bun. Ported from the original vanilla HTML/JS version by Caleb Miller.

## Commands

- `bun dev` — Start dev server (demo app)
- `bun run build` — Type-check and build the **library** (outputs to `dist/`)
- `bun run build:app` — Build the demo app
- `bun run lint` — Run ESLint
- `bun run preview` — Preview production build

## Library Entry Point

`src/index.ts` — Exports `FireworkSimulator` component, `useFireworkStore` hook, `FireworkEngine` class, `soundManager`, `shellNames`, quality/sky-lighting constants, device detection flags, and associated types (`FireworkSimulatorProps`, `AppState`, `EngineConfig`, `LaunchEntry`, `QualityLevel`, `SkyLightingLevel`, `ShellName`).

## Architecture

The library separates the imperative canvas rendering engine from the React UI layer.

### `src/engine/` — Pure TypeScript simulation engine (no React dependency)

- **`FireworkEngine.ts`** — Main orchestrator: animation loop, physics updates, canvas rendering, shell sequencing, sky coloring. Exposes `init()`, `destroy()`, `setConfig()`, `setPaused()`, `setSoundEnabled()`, `setLaunchSequence()`. Supports configurable background color via `EngineConfig.backgroundColor` (hex string, default `'#000000'`), used as the base for sky lighting calculations.
- **`Stage.ts`** — Lightweight canvas wrapper. Handles canvas sizing (with DPR), pointer events (mouse + touch), and the `requestAnimationFrame` ticker loop.
- **`particles.ts`** — Object-pooled particle systems: `Star`, `Spark`, `BurstFlash`. Each uses color-keyed collections for batch rendering.
- **`shells.ts`** — All 12 shell type factories plus the `Shell` class with `launch()` and `burst()` methods.
- **`sound.ts`** — `SoundManager` handling audio preload, playback with randomized pitch/volume, and throttling.
- **`constants.ts`** — Colors, quality levels, device detection flags, help text content.
- **`math.ts`** — Utility functions: `clamp`, `random`, `randomChoice`, `pointDist`, `pointAngle`.
- **`index.ts`** — Engine barrel export.

### `src/components/` — React UI layer

- **`FireworkSimulator.tsx`** — Controlled component with `FireworkSimulatorProps` (config, className, style, paused, soundEnabled, launchSequence, onReady). Creates the engine in a `useEffect`, wires dual canvas refs (trails + main), syncs props to engine via effects. Applies `config.backgroundColor` to the root container style.

### `src/hooks/`

- **`useFireworkStore.ts`** — App state management with `localStorage` persistence. Accepts optional `Partial<EngineConfig>` overrides.

### `src/firework.css` — Scoped styles

All CSS class names use the `fw-` prefix to avoid conflicts with consumer apps. No global resets are included.

## Key Design Decisions

- **StrictMode is not used** in the demo `main.tsx` — double-mount destroys and recreates the canvas engine, causing visual glitches.
- The engine is imperative and runs outside React's render cycle. React manages only the canvas container; all UI (controls, settings) is left to the consumer.
- State flows one-way: React props -> `useEffect` -> engine setter methods. The engine never calls back into React.
- CSS is scoped with `fw-` prefix — no global styles leak from the library.

## Build Output

The library builds to `dist/`:
- `react-fireworks.mjs` — ES module
- `react-fireworks.cjs` — CommonJS module
- `react-fireworks.css` — Component styles
- `*.d.ts` — TypeScript declarations
