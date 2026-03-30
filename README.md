# react-fireworks

A beautiful, interactive firework simulator React component. Features 12 shell types, canvas-based particle rendering, sound effects, dynamic sky lighting, and full customization -- all in a single drop-in component.

Ported from the original vanilla JS firework simulator by [Caleb Miller](https://cmiller.tech/).

## Installation

```bash
npm install react-fireworks
# or
yarn add react-fireworks
# or
pnpm add react-fireworks
# or
bun add react-fireworks
```

**Peer dependencies:** `react >= 18` and `react-dom >= 18`.

## Quick Start

```tsx
import { FireworkSimulator } from 'react-fireworks';
import 'react-fireworks/styles';

function App() {
  return <FireworkSimulator style={{ width: '100vw', height: '100vh' }} />;
}
```

That's it -- a full-screen firework show with auto-launching sequences, interactive controls, and a settings menu.

## Examples

### Minimal full-page background

```tsx
<FireworkSimulator style={{ position: 'fixed', inset: 0 }} />
```

### Custom initial settings

```tsx
<FireworkSimulator
  initialConfig={{
    shell: 'Willow',
    size: '4',
    quality: '3',         // QUALITY_HIGH
    skyLighting: '2',     // SKY_LIGHT_NORMAL
    autoLaunch: true,
    finale: false,
  }}
  style={{ width: '100%', height: 500 }}
/>
```

### Headless mode (no built-in UI)

```tsx
<FireworkSimulator hideUI autoPlay style={{ width: '100%', height: '100%' }} />
```

### Programmatic control via `onReady`

```tsx
import { FireworkSimulator, FireworkEngine } from 'react-fireworks';
import 'react-fireworks/styles';
import { useRef } from 'react';

function App() {
  const engineRef = useRef<FireworkEngine | null>(null);

  const launchOne = () => {
    engineRef.current?.launchShellFromConfig();
  };

  return (
    <>
      <FireworkSimulator
        autoPlay={false}
        hideUI
        onReady={(engine) => { engineRef.current = engine; }}
        style={{ width: '100%', height: 400 }}
      />
      <button onClick={launchOne}>Launch Firework</button>
    </>
  );
}
```

## Props

### `<FireworkSimulator />`

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `initialConfig` | `Partial<EngineConfig>` | Device-aware defaults | Initial engine configuration (merged with defaults). |
| `className` | `string` | `undefined` | CSS class name applied to the root container. |
| `style` | `React.CSSProperties` | `undefined` | Inline styles for the root container. **You must provide dimensions** (width/height) since the component fills its container. |
| `hideUI` | `boolean` | `false` | Hides the built-in controls, settings menu, and help modal. |
| `autoPlay` | `boolean` | `true` | Whether the simulation starts automatically on mount. |
| `onReady` | `(engine: FireworkEngine) => void` | `undefined` | Callback fired when the engine is initialized. Use this to store a reference for programmatic control. |
| `enableKeyboard` | `boolean` | `true` | Enable keyboard shortcuts (`P` = pause, `O` = settings, `Esc` = close). |
| `enableFullscreen` | `boolean` | `true` | Show the fullscreen toggle in the settings menu. |

## Engine Configuration

The `EngineConfig` interface controls the simulation behavior. Pass any subset as `initialConfig`:

```ts
interface EngineConfig {
  quality: string;       // '1' (Low), '2' (Normal), '3' (High)
  shell: string;         // Shell type name (see Shell Types below)
  size: string;          // Shell size: '0'-'5' (maps to 3"-16")
  autoLaunch: boolean;   // Auto-fire sequences
  finale: boolean;       // Intense rapid-fire mode (requires autoLaunch)
  skyLighting: string;   // '0' (None), '1' (Dim), '2' (Normal)
  hideControls: boolean; // Hide the top control bar
  longExposure: boolean; // Camera long-exposure effect
  scaleFactor: number;   // Zoom level: 0.5 - 2.0
}
```

### Shell Types

The following shell types are available (pass as `shell` in config):

| Shell | Description |
|-------|-------------|
| `Random` | Randomly selects from all types (default) |
| `Crysanthemum` | Classic spherical burst with optional pistil and streamers |
| `Crackle` | Sparkling crackle effect |
| `Crossette` | Stars that split into smaller bursts on death |
| `Falling Leaves` | Slow-drifting leaf-like particles |
| `Floral` | Flower-pattern burst |
| `Ghost` | Invisible launch trail, colored burst |
| `Horse Tail` | Heavy trailing sparks that fall like a horse's tail |
| `Palm` | Palm-tree shaped burst |
| `Ring` | Ring-shaped burst pattern |
| `Strobe` | Blinking strobe effect |
| `Willow` | Long-trailing willow effect |

Access the full list programmatically:

```ts
import { shellNames } from 'react-fireworks';
// ['Random', 'Crackle', 'Crossette', 'Crysanthemum', ...]
```

## Engine API

The `FireworkEngine` class provides programmatic control over the simulation. Obtain a reference via the `onReady` prop.

### Methods

| Method | Signature | Description |
|--------|-----------|-------------|
| `setConfig` | `(config: EngineConfig) => void` | Update the full engine configuration at runtime. |
| `setPaused` | `(paused: boolean) => void` | Pause or resume the simulation. |
| `setMenuOpen` | `(open: boolean) => void` | Open or close the settings overlay (blurs the canvas). |
| `setSoundEnabled` | `(enabled: boolean) => void` | Enable or disable sound effects. |
| `handleResize` | `() => void` | Recalculate canvas dimensions. Called automatically on window resize. |
| `launchShellFromConfig` | `(event?: { x: number; y: number }) => void` | Launch a single firework. Pass canvas-relative coordinates to target a position, or omit for a random location. |
| `destroy` | `() => void` | Clean up all resources (animation frames, event listeners, particle pools). Called automatically on component unmount. |

## Exported Constants

Convenience constants for building config objects:

```ts
import {
  // Quality levels
  QUALITY_LOW,        // 1
  QUALITY_NORMAL,     // 2
  QUALITY_HIGH,       // 3

  // Sky lighting levels
  SKY_LIGHT_NONE,     // 0
  SKY_LIGHT_DIM,      // 1
  SKY_LIGHT_NORMAL,   // 2

  // Device detection flags
  IS_MOBILE,
  IS_DESKTOP,
  IS_HIGH_END_DEVICE,

  // Helpers
  getDefaultScaleFactor,
  helpContent,
  shellNames,
} from 'react-fireworks';
```

## State Management Hook

For advanced integrations (e.g., building a custom UI), the `useFireworkStore` hook exposes the component's full internal state:

```ts
import { useFireworkStore } from 'react-fireworks';

const {
  state,             // Full AppState object
  togglePause,       // (toggle?: boolean) => void
  toggleSound,       // (toggle?: boolean) => void
  toggleMenu,        // (toggle?: boolean) => void
  updateConfig,      // (partial: Partial<EngineConfig>) => void
  setOpenHelpTopic,  // (topic: string | null) => void
  setFullscreen,     // (fs: boolean) => void
} = useFireworkStore();
```

### `AppState`

```ts
interface AppState {
  paused: boolean;          // Is the simulation paused?
  soundEnabled: boolean;    // Are sound effects on?
  menuOpen: boolean;        // Is the settings overlay visible?
  openHelpTopic: string | null; // Currently displayed help topic
  fullscreen: boolean;      // Is fullscreen active?
  config: EngineConfig;     // Current engine configuration
}
```

## Interaction

### Mouse / Touch

- **Click or tap** anywhere on the canvas to launch a firework at that position.
- **Drag along the bottom edge** of the canvas to adjust simulation speed (0% - 100%).

### Keyboard Shortcuts

When `enableKeyboard` is `true` (the default):

| Key | Action |
|-----|--------|
| `P` | Toggle pause/play |
| `O` | Toggle settings menu |
| `Esc` | Close settings menu |

### Settings Menu

Click any setting label in the menu to see a help tooltip explaining that setting.

## Styling

The component ships with its own scoped CSS. All internal class names are prefixed with `fw-` to avoid conflicts with your app's styles.

### Importing Styles

```ts
// Required -- import alongside the component
import 'react-fireworks/styles';
```

### Container Sizing

The component fills its container. You **must** provide dimensions via `style` or `className`:

```tsx
// Via inline style
<FireworkSimulator style={{ width: '100%', height: '100vh' }} />

// Via CSS class
<FireworkSimulator className="my-firework-wrapper" />
```

```css
.my-firework-wrapper {
  width: 100%;
  height: 500px;
}
```

### Overriding Internal Styles

All internal elements use the `fw-` prefix. Override them with higher-specificity selectors:

```css
/* Larger control buttons */
.my-app .fw-btn {
  width: 64px;
  height: 64px;
}

/* Darker settings overlay */
.my-app .fw-menu {
  background-color: rgba(0, 0, 0, 0.8);
}

/* Custom credits styling */
.my-app .fw-credits {
  display: none; /* hide credits */
}
```

### CSS Class Reference

| Class | Element |
|-------|---------|
| `fw-container` | Root wrapper |
| `fw-stage-container` | Canvas sizing wrapper |
| `fw-canvas-container` | Canvas element wrapper (blurs when menu open) |
| `fw-controls` | Top control bar |
| `fw-btn` | Individual control button |
| `fw-btn--bright` | Highlighted button variant |
| `fw-menu` | Settings overlay |
| `fw-menu__header` | Settings title |
| `fw-form-option` | Individual setting row |
| `fw-help-modal` | Help tooltip overlay |
| `fw-credits` | Credits text |

## Sound

Sound effects (launch whooshes, burst explosions, crackles) are loaded from a CDN on demand. They feature randomized pitch and volume for natural variation. Sound is **off by default** and can be toggled by the user via the sound button, or programmatically:

```ts
import { soundManager } from 'react-fireworks';

// The soundManager preloads audio automatically on component mount.
// Toggle via engine reference:
engine.setSoundEnabled(true);
```

## Persistence

The component persists a subset of user settings to `localStorage` (key: `cm_fireworks_data`):

- Quality
- Shell size
- Sky lighting
- Scale factor

This means user preferences survive page reloads automatically.

## Performance Tips

- **Object pooling**: All particles (stars, sparks, burst flashes) use object pools, eliminating garbage collection pressure during animation.
- **Dual-canvas rendering**: Trails render on a separate canvas from the foreground for efficient compositing with `mix-blend-mode: lighten`.
- **Device-aware defaults**: Quality and scale automatically adjust based on screen size and `navigator.hardwareConcurrency`.
- For constrained environments (low-end devices, small containers), set `quality: '1'` and a smaller `scaleFactor`.
- The `finale` mode launches fireworks rapidly and may cause lag on lower-end hardware.

## Browser Support

Works in all modern browsers supporting:

- `<canvas>` 2D rendering context
- `requestAnimationFrame`
- ES2023 syntax (or transpiled by your bundler)
- Web Audio API (optional -- for sound effects; degrades gracefully if unavailable)

## Development

```bash
# Install dependencies
bun install

# Start dev server (demo app at localhost:5173)
bun dev

# Build the library (outputs to dist/)
bun run build

# Type-check
bun run lint
```

The `src/main.tsx` and `src/App.tsx` files serve as a development playground and are excluded from the library build.

## Architecture

The library separates the imperative canvas engine from the React UI layer:

```
src/
  index.ts                    # Library entry point (public exports)
  firework.css                # Scoped component styles (fw- prefix)
  components/
    FireworkSimulator.tsx      # Main component: wires React state to engine
    Controls.tsx               # Pause / Sound / Settings button bar
    SettingsMenu.tsx           # Settings form overlay
    HelpModal.tsx              # Info modal
    SvgIcons.tsx               # Inline SVG icons
  engine/
    FireworkEngine.ts          # Main orchestrator: animation loop, physics, rendering
    Stage.ts                   # Canvas wrapper (sizing, DPR, pointer events, rAF)
    particles.ts               # Object-pooled particle systems (Star, Spark, BurstFlash)
    shells.ts                  # 12 shell type factories + Shell class
    sound.ts                   # SoundManager (preload, playback, throttling)
    constants.ts               # Colors, quality levels, device detection
    math.ts                    # Utility math functions
  hooks/
    useFireworkStore.ts        # State management with localStorage persistence
```

**Key design decisions:**

- The engine runs outside React's render cycle. React only manages the UI overlay.
- State flows one-way: React state -> `useEffect` -> engine setter methods. The engine never calls back into React.
- The controls layer uses `pointer-events: none` so clicks pass through to the canvas; individual buttons re-enable pointer events.

## License

MIT

## Credits

Original firework simulation by [Caleb Miller](https://cmiller.tech/).
