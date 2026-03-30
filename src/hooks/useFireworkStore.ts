import { useState, useCallback } from 'react';
import type { EngineConfig, QualityLevel, SkyLightingLevel } from '../engine';
import {
  IS_HIGH_END_DEVICE,
  IS_DESKTOP,
  IS_HEADER,
  QUALITY_HIGH,
  QUALITY_NORMAL,
  SKY_LIGHT_NORMAL,
  getDefaultScaleFactor,
} from '../engine';

export interface AppState {
  paused: boolean;
  soundEnabled: boolean;
  config: EngineConfig;
}

function getInitialConfig(): EngineConfig {
  return {
    quality: String(IS_HIGH_END_DEVICE ? QUALITY_HIGH : QUALITY_NORMAL) as QualityLevel,
    shell: 'Random',
    size: IS_DESKTOP ? '3' : IS_HEADER ? '1.2' : '2',
    autoLaunch: true,
    finale: false,
    skyLighting: String(SKY_LIGHT_NORMAL) as SkyLightingLevel,
    longExposure: false,
    scaleFactor: getDefaultScaleFactor(),
    backgroundColor: '#000000',
  };
}

export function useFireworkStore(configOverrides?: Partial<EngineConfig>) {
  const [state, setState] = useState<AppState>(() => ({
    paused: false,
    soundEnabled: false,
    config: { ...getInitialConfig(), ...configOverrides },
  }));

  const setPaused = useCallback((paused: boolean) => {
    setState((prev) => {
      if (prev.paused === paused) return prev;
      return { ...prev, paused };
    });
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setState((prev) => {
      if (prev.soundEnabled === enabled) return prev;
      return { ...prev, soundEnabled: enabled };
    });
  }, []);

  const setConfig = useCallback((config: Partial<EngineConfig>) => {
    setState((prev) => ({
      ...prev,
      config: { ...prev.config, ...config },
    }));
  }, []);

  return {
    state,
    setPaused,
    setSoundEnabled,
    setConfig,
  };
}
