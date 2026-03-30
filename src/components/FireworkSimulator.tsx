import { useRef, useEffect } from 'react';
import { FireworkEngine, soundManager } from '../engine';
import type { EngineConfig } from '../engine';
import '../firework.css';

export interface FireworkSimulatorProps {
  /** Partial engine configuration to override defaults. */
  config?: Partial<EngineConfig>;
  /** CSS class name applied to the root container element. */
  className?: string;
  /** Inline styles applied to the root container element. */
  style?: React.CSSProperties;
  /** Whether the simulation is paused. Default: false. */
  paused?: boolean;
  /** Whether sound is enabled. Default: false. */
  soundEnabled?: boolean;
  /** Called once the engine is initialized, providing the engine instance for programmatic control. */
  onReady?: (engine: FireworkEngine) => void;
}

export function FireworkSimulator({
  config,
  className,
  style,
  paused = false,
  soundEnabled = false,
  onReady,
}: FireworkSimulatorProps = {}) {
  const trailsCanvasRef = useRef<HTMLCanvasElement>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<FireworkEngine | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  // Initialize engine
  useEffect(() => {
    if (
      !trailsCanvasRef.current ||
      !mainCanvasRef.current ||
      !stageContainerRef.current ||
      !canvasContainerRef.current
    )
      return;

    const engine = new FireworkEngine(config);
    engineRef.current = engine;

    // Preload sounds, then start
    soundManager.preload().catch(() => {
      // Audio loading may fail in some environments, continue anyway
    });

    engine.init(
      trailsCanvasRef.current,
      mainCanvasRef.current,
      stageContainerRef.current,
      canvasContainerRef.current,
    );

    onReadyRef.current?.(engine);

    const handleResize = () => engine.handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      engine.destroy();
      engineRef.current = null;
      window.removeEventListener('resize', handleResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync config changes to engine
  useEffect(() => {
    if (config) {
      engineRef.current?.setConfig(config);
      engineRef.current?.handleResize();
    }
  }, [config]);

  // Sync paused state to engine
  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  // Sync sound state to engine
  useEffect(() => {
    engineRef.current?.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  const rootClassName = ['fw-container', className].filter(Boolean).join(' ');

  return (
    <div className={rootClassName} style={style}>
      <div className="fw-stage-container" ref={stageContainerRef}>
        <div className="fw-canvas-container" ref={canvasContainerRef}>
          <canvas ref={trailsCanvasRef} />
          <canvas ref={mainCanvasRef} />
        </div>
      </div>
    </div>
  );
}
