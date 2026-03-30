/** Lightweight canvas wrapper that replaces the external Stage library. */

export type StageEventType = 'pointerstart' | 'pointerend' | 'pointermove' | 'ticker';

export interface StagePointerEvent {
  x: number;
  y: number;
  onCanvas: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StageHandler = (...args: any[]) => void;

export class Stage {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width = 0;
  height = 0;
  dpr = 1;

  private listeners: Record<string, StageHandler[]> = {};
  private animId = 0;
  private lastTimestamp = 0;
  private running = false;
  private boundHandlers: Array<{ type: string; handler: EventListener; options?: AddEventListenerOptions }> = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get 2D canvas context');
    }
    this.ctx = ctx;
    this.dpr = window.devicePixelRatio || 1;
    this.bindPointerEvents();
  }

  private addDOMListener(
    type: string,
    handler: EventListener,
    options?: AddEventListenerOptions,
  ) {
    this.canvas.addEventListener(type, handler, options);
    this.boundHandlers.push({ type, handler, options });
  }

  private bindPointerEvents() {
    const getPos = (e: MouseEvent | Touch): StagePointerEvent => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        onCanvas: true,
      };
    };

    // Mouse
    this.addDOMListener('mousedown', (e) => {
      this.emit('pointerstart', getPos(e as MouseEvent));
    });
    this.addDOMListener('mouseup', (e) => {
      this.emit('pointerend', getPos(e as MouseEvent));
    });
    this.addDOMListener('mousemove', (e) => {
      this.emit('pointermove', getPos(e as MouseEvent));
    });

    // Touch
    this.addDOMListener(
      'touchstart',
      (e) => {
        (e as TouchEvent).preventDefault();
        const touches = (e as TouchEvent).changedTouches;
        for (let i = 0; i < touches.length; i++) {
          this.emit('pointerstart', getPos(touches[i]));
        }
      },
      { passive: false },
    );
    this.addDOMListener(
      'touchend',
      (e) => {
        (e as TouchEvent).preventDefault();
        const touches = (e as TouchEvent).changedTouches;
        for (let i = 0; i < touches.length; i++) {
          this.emit('pointerend', getPos(touches[i]));
        }
      },
      { passive: false },
    );
    this.addDOMListener(
      'touchmove',
      (e) => {
        (e as TouchEvent).preventDefault();
        const touches = (e as TouchEvent).changedTouches;
        for (let i = 0; i < touches.length; i++) {
          this.emit('pointermove', getPos(touches[i]));
        }
      },
      { passive: false },
    );
  }

  addEventListener(type: string, handler: StageHandler) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(handler);
  }

  removeEventListener(type: string, handler: StageHandler) {
    const list = this.listeners[type];
    if (list) {
      this.listeners[type] = list.filter((h) => h !== handler);
    }
  }

  private emit(type: string, ...args: unknown[]) {
    const list = this.listeners[type];
    if (list) {
      for (let i = 0; i < list.length; i++) {
        list[i](...args);
      }
    }
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.canvas.width = width * this.dpr;
    this.canvas.height = height * this.dpr;
    this.canvas.style.width = width + 'px';
    this.canvas.style.height = height + 'px';
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    this.tick();
  }

  stop() {
    this.running = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = 0;
    }
  }

  dispose() {
    this.stop();
    for (let i = 0; i < this.boundHandlers.length; i++) {
      const { type, handler, options } = this.boundHandlers[i];
      this.canvas.removeEventListener(type, handler, options);
    }
    this.boundHandlers = [];
    this.listeners = {};
  }

  private tick = () => {
    if (!this.running) return;
    const now = performance.now();
    const elapsed = now - this.lastTimestamp;
    this.lastTimestamp = now;
    // Cap the frame time to 100ms to avoid huge jumps after tab suspension
    const frameTime = Math.min(elapsed, 100);
    // "lag" is a normalised time factor (1 = 16.67ms)
    const lag = frameTime / 16.667;
    this.emit('ticker', frameTime, lag);
    this.animId = requestAnimationFrame(this.tick);
  };
}
