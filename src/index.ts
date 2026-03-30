// Component
export { FireworkSimulator } from './components/FireworkSimulator';
export type { FireworkSimulatorProps } from './components/FireworkSimulator';

// Hook
export { useFireworkStore } from './hooks/useFireworkStore';
export type { AppState } from './hooks/useFireworkStore';

// Engine
export { FireworkEngine } from './engine/FireworkEngine';
export type { EngineConfig, LaunchEntry, QualityLevel, SkyLightingLevel, ShellName } from './engine/FireworkEngine';
export { soundManager } from './engine/sound';
export { shellNames } from './engine/shells';

// Constants
export {
  QUALITY_LOW,
  QUALITY_NORMAL,
  QUALITY_HIGH,
  SKY_LIGHT_NONE,
  SKY_LIGHT_DIM,
  SKY_LIGHT_NORMAL,
  IS_HIGH_END_DEVICE,
  IS_DESKTOP,
  IS_HEADER,
  IS_MOBILE,
  getDefaultScaleFactor,
} from './engine/constants';
