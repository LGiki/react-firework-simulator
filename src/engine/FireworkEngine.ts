import { Stage } from './Stage';
import {
  GRAVITY,
  COLOR_CODES,
  COLOR_CODES_W_INVIS,
  COLOR_TUPLES,
  INVISIBLE,
  MAX_WIDTH,
  MAX_HEIGHT,
  IS_DESKTOP,
  IS_HEADER,
  IS_HIGH_END_DEVICE,
  PI_HALF,
  QUALITY_HIGH,
  QUALITY_LOW,
  QUALITY_NORMAL,
  SKY_LIGHT_NONE,
  SKY_LIGHT_NORMAL,
  getDefaultScaleFactor,
} from './constants';
import { Star, Spark, BurstFlash } from './particles';
import { Shell, shellTypes, shellNames, randomFastShell, crysanthemumShell, ringShell, setQuality, type ShellConfig } from './shells';
import { soundManager } from './sound';
import { COLOR } from './constants';

export type QualityLevel = '1' | '2' | '3';
export type SkyLightingLevel = '0' | '1' | '2';
export type ShellName = typeof shellNames[number];

export interface LaunchEntry {
  /** Shell type to launch. */
  shell: ShellName;
  /** Shell size (same scale as EngineConfig.size). If omitted, uses config.size. */
  size?: number;
  /** Normalized horizontal position (0–1). If omitted, random. */
  x?: number;
  /** Normalized launch height (0–1). If omitted, random. */
  y?: number;
  /** Delay in ms before the next launch. If omitted, uses a default based on shell star life. */
  delay?: number;
}

export interface EngineConfig {
  quality: QualityLevel;
  shell: ShellName;
  size: string;
  autoLaunch: boolean;
  finale: boolean;
  skyLighting: SkyLightingLevel;
  longExposure: boolean;
  scaleFactor: number;
  /** Background color in hex format (e.g. '#000000', '#1a1a2e'). Default: '#000000'. Works best with dark colors. */
  backgroundColor: string;
}

export class FireworkEngine {
  private trailsStage: Stage | null = null;
  private mainStage: Stage | null = null;
  private stageW = 0;
  private stageH = 0;
  private quality = QUALITY_NORMAL;
  private simSpeed = 1;
  private currentFrame = 0;
  private speedBarOpacity = 0;
  private autoLaunchTime = 0;
  private isFirstSeq = true;
  private currentFinaleCount = 0;
  private finaleCount = 32;
  private isUpdatingSpeed = false;
  private paused = true;
  private config: EngineConfig;
  private canvasContainerEl: HTMLDivElement | null = null;
  private stageContainerEl: HTMLDivElement | null = null;
  private seqSmallBarrageLastCalled = Date.now();
  private seqSmallBarrageCooldown = 15000;
  private pendingTimeouts: Set<ReturnType<typeof setTimeout>> = new Set();
  private launchSequence: LaunchEntry[] = [];
  private launchSequenceIndex = 0;

  // Sky color state
  private currentSkyColor = { r: 0, g: 0, b: 0 };
  private targetSkyColor = { r: 0, g: 0, b: 0 };
  private parsedBgColor = { r: 0, g: 0, b: 0 };

  private static defaultConfig(): EngineConfig {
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

  constructor(config?: Partial<EngineConfig>) {
    this.config = { ...FireworkEngine.defaultConfig(), ...config };
    this.quality = +this.config.quality;
    setQuality(this.quality);
    this.parsedBgColor = FireworkEngine.parseHexColor(this.config.backgroundColor);
    this.currentSkyColor = { ...this.parsedBgColor };
  }

  private static parseHexColor(hex: string): { r: number; g: number; b: number } {
    const match6 = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (match6) {
      return { r: parseInt(match6[1], 16), g: parseInt(match6[2], 16), b: parseInt(match6[3], 16) };
    }
    const match3 = /^#?([a-f\d])([a-f\d])([a-f\d])$/i.exec(hex);
    if (match3) {
      return {
        r: parseInt(match3[1] + match3[1], 16),
        g: parseInt(match3[2] + match3[2], 16),
        b: parseInt(match3[3] + match3[3], 16),
      };
    }
    return { r: 0, g: 0, b: 0 };
  }

  init(
    trailsCanvas: HTMLCanvasElement,
    mainCanvas: HTMLCanvasElement,
    stageContainer: HTMLDivElement,
    canvasContainer: HTMLDivElement,
  ) {
    this.stageContainerEl = stageContainer;
    this.canvasContainerEl = canvasContainer;
    this.trailsStage = new Stage(trailsCanvas);
    this.mainStage = new Stage(mainCanvas);

    this.mainStage.addEventListener('pointerstart', this.handlePointerStart);
    this.mainStage.addEventListener('pointerend', this.handlePointerEnd);
    this.mainStage.addEventListener('pointermove', this.handlePointerMove);
    this.mainStage.addEventListener('ticker', this.update);

    this.handleResize();
    this.configDidUpdate();
    this.mainStage.start();
  }

  destroy() {
    this.mainStage?.dispose();
    this.trailsStage?.dispose();
    this.clearPendingTimeouts();
    Star.reset();
    Spark.reset();
    BurstFlash.reset();
  }

  private scheduleTimeout(fn: () => void, delay: number) {
    const id = setTimeout(() => {
      this.pendingTimeouts.delete(id);
      fn();
    }, delay);
    this.pendingTimeouts.add(id);
  }

  private clearPendingTimeouts() {
    for (const id of this.pendingTimeouts) {
      clearTimeout(id);
    }
    this.pendingTimeouts.clear();
  }

  setConfig(config: Partial<EngineConfig>) {
    this.config = { ...this.config, ...config };
    this.configDidUpdate();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  setLaunchSequence(sequence: LaunchEntry[]) {
    this.launchSequence = sequence;
    this.launchSequenceIndex = 0;
  }

  setSoundEnabled(enabled: boolean) {
    soundManager.canPlaySound = enabled && this.isRunning();
    if (enabled && this.isRunning()) {
      soundManager.resumeAll();
    } else {
      soundManager.pauseAll();
    }
  }

  private isRunning() {
    return !this.paused;
  }

  private configDidUpdate() {
    this.quality = +this.config.quality;
    setQuality(this.quality);

    this.parsedBgColor = FireworkEngine.parseHexColor(this.config.backgroundColor);

    if (+this.config.skyLighting === SKY_LIGHT_NONE && this.canvasContainerEl) {
      this.canvasContainerEl.style.backgroundColor = this.config.backgroundColor;
    }

    Spark.drawWidth = this.quality === QUALITY_HIGH ? 0.75 : 1;
  }

  handleResize = () => {
    if (!this.mainStage || !this.trailsStage || !this.stageContainerEl) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const containerW = Math.min(w, MAX_WIDTH);
    const containerH = w <= 420 ? h : Math.min(h, MAX_HEIGHT);
    this.stageContainerEl.style.width = containerW + 'px';
    this.stageContainerEl.style.height = containerH + 'px';
    this.trailsStage.resize(containerW, containerH);
    this.mainStage.resize(containerW, containerH);
    const scaleFactor = this.config.scaleFactor;
    this.stageW = containerW / scaleFactor;
    this.stageH = containerH / scaleFactor;
  };

  // Pointer handlers
  private handlePointerStart = (event: { x: number; y: number; onCanvas: boolean }) => {
    if (!this.isRunning()) return;

    if (this.updateSpeedFromEvent(event)) {
      this.isUpdatingSpeed = true;
    } else if (event.onCanvas) {
      this.launchShellFromConfig(event);
    }
  };

  private handlePointerEnd = () => {
    this.isUpdatingSpeed = false;
  };

  private handlePointerMove = (event: { x: number; y: number }) => {
    if (!this.isRunning()) return;
    if (this.isUpdatingSpeed) {
      this.updateSpeedFromEvent(event);
    }
  };

  private updateSpeedFromEvent(event: { x: number; y: number }): boolean {
    if (!this.mainStage) return false;
    if (this.isUpdatingSpeed || event.y >= this.mainStage.height - 44) {
      const edge = 16;
      const newSpeed = (event.x - edge) / (this.mainStage.width - edge * 2);
      this.simSpeed = Math.min(Math.max(newSpeed, 0), 1);
      this.speedBarOpacity = 1;
      return true;
    }
    return false;
  }

  // Shell launching
  private shellSizeSelector = () => +this.config.size;
  private shellNameSelector = () => this.config.shell;
  private skyLightingSelector = () => +this.config.skyLighting;
  private scaleFactorSelector = () => this.config.scaleFactor;

  private shellFromConfig(size: number): ShellConfig {
    return shellTypes[this.shellNameSelector()](size);
  }

  launchShellFromConfig(event?: { x: number; y: number }) {
    if (!this.mainStage) return;
    const shell = new Shell(this.shellFromConfig(this.shellSizeSelector()));
    const w = this.mainStage.width;
    const h = this.mainStage.height;
    shell.launch(
      event ? event.x / w : this.getRandomShellPositionH(),
      event ? 1 - event.y / h : this.getRandomShellPositionV(),
      this.stageW,
      this.stageH,
    );
  }

  private fitShellPositionInBoundsH(position: number) {
    const edge = 0.18;
    return (1 - edge * 2) * position + edge;
  }

  private fitShellPositionInBoundsV(position: number) {
    return position * 0.75;
  }

  private getRandomShellPositionH() {
    return this.fitShellPositionInBoundsH(Math.random());
  }

  private getRandomShellPositionV() {
    return this.fitShellPositionInBoundsV(Math.random());
  }

  private getRandomShellSize() {
    const baseSize = this.shellSizeSelector();
    const maxVariance = Math.min(2.5, baseSize);
    const variance = Math.random() * maxVariance;
    const size = baseSize - variance;
    const height = maxVariance === 0 ? Math.random() : 1 - variance / maxVariance;
    const centerOffset = Math.random() * (1 - height * 0.65) * 0.5;
    const x = Math.random() < 0.5 ? 0.5 - centerOffset : 0.5 + centerOffset;
    return {
      size,
      x: this.fitShellPositionInBoundsH(x),
      height: this.fitShellPositionInBoundsV(height),
    };
  }

  // Sequences
  private seqFromLaunchSequence(): number {
    const entry = this.launchSequence[this.launchSequenceIndex];
    this.launchSequenceIndex = (this.launchSequenceIndex + 1) % this.launchSequence.length;

    const size = entry.size ?? +this.config.size;
    const shellConfig = shellTypes[entry.shell]
      ? shellTypes[entry.shell](size)
      : shellTypes['Random'](size);
    const shell = new Shell(shellConfig);

    const x = entry.x != null
      ? this.fitShellPositionInBoundsH(entry.x)
      : this.getRandomShellPositionH();
    const y = entry.y != null
      ? this.fitShellPositionInBoundsV(entry.y)
      : this.getRandomShellPositionV();

    shell.launch(x, y, this.stageW, this.stageH);

    if (entry.delay != null) return entry.delay;
    let extraDelay = shell.starLife;
    if (shell.fallingLeaves) extraDelay = 4600;
    return 900 + Math.random() * 600 + extraDelay;
  }

  private seqRandomShell(): number {
    const size = this.getRandomShellSize();
    const shell = new Shell(this.shellFromConfig(size.size));
    shell.launch(size.x, size.height, this.stageW, this.stageH);
    let extraDelay = shell.starLife;
    if (shell.fallingLeaves) extraDelay = 4600;
    return 900 + Math.random() * 600 + extraDelay;
  }

  private seqRandomFastShell(): number {
    const shellType = randomFastShell(this.shellNameSelector());
    const size = this.getRandomShellSize();
    const shell = new Shell(shellType(size.size));
    shell.launch(size.x, size.height, this.stageW, this.stageH);
    return 900 + Math.random() * 600 + shell.starLife;
  }

  private seqTwoRandom(): number {
    const size1 = this.getRandomShellSize();
    const size2 = this.getRandomShellSize();
    const shell1 = new Shell(this.shellFromConfig(size1.size));
    const shell2 = new Shell(this.shellFromConfig(size2.size));
    const leftOffset = Math.random() * 0.2 - 0.1;
    const rightOffset = Math.random() * 0.2 - 0.1;
    shell1.launch(0.3 + leftOffset, size1.height, this.stageW, this.stageH);
    this.scheduleTimeout(() => {
      shell2.launch(0.7 + rightOffset, size2.height, this.stageW, this.stageH);
    }, 100);
    let extraDelay = Math.max(shell1.starLife, shell2.starLife);
    if (shell1.fallingLeaves || shell2.fallingLeaves) extraDelay = 4600;
    return 900 + Math.random() * 600 + extraDelay;
  }

  private seqTriple(): number {
    const shellType = randomFastShell(this.shellNameSelector());
    const baseSize = this.shellSizeSelector();
    const smallSize = Math.max(0, baseSize - 1.25);

    const offset = Math.random() * 0.08 - 0.04;
    const shell1 = new Shell(shellType(baseSize));
    shell1.launch(0.5 + offset, 0.7, this.stageW, this.stageH);

    const leftDelay = 1000 + Math.random() * 400;
    const rightDelay = 1000 + Math.random() * 400;

    this.scheduleTimeout(() => {
      const off = Math.random() * 0.08 - 0.04;
      const shell2 = new Shell(shellType(smallSize));
      shell2.launch(0.2 + off, 0.1, this.stageW, this.stageH);
    }, leftDelay);

    this.scheduleTimeout(() => {
      const off = Math.random() * 0.08 - 0.04;
      const shell3 = new Shell(shellType(smallSize));
      shell3.launch(0.8 + off, 0.1, this.stageW, this.stageH);
    }, rightDelay);

    return 4000;
  }

  private seqPyramid(): number {
    const barrageCountHalf = IS_DESKTOP ? 7 : 4;
    const largeSize = this.shellSizeSelector();
    const smallSize = Math.max(0, largeSize - 3);
    const randomMainShell = Math.random() < 0.78 ? crysanthemumShell : ringShell;

    const launchShell = (x: number, useSpecial: boolean) => {
      const isRandom = this.shellNameSelector() === 'Random';
      const sType = isRandom
        ? useSpecial
          ? (sz: number) => shellTypes['Random'](sz)
          : randomMainShell
        : shellTypes[this.shellNameSelector()];
      const shell = new Shell(sType(useSpecial ? largeSize : smallSize));
      const height = x <= 0.5 ? x / 0.5 : (1 - x) / 0.5;
      shell.launch(x, useSpecial ? 0.75 : height * 0.42, this.stageW, this.stageH);
    };

    let count = 0;
    let delay = 0;
    while (count <= barrageCountHalf) {
      if (count === barrageCountHalf) {
        const d = delay;
        this.scheduleTimeout(() => launchShell(0.5, true), d);
      } else {
        const offset = count / barrageCountHalf * 0.5;
        const delayOffset = Math.random() * 30 + 30;
        const d = delay;
        this.scheduleTimeout(() => launchShell(offset, false), d);
        this.scheduleTimeout(() => launchShell(1 - offset, false), d + delayOffset);
      }
      count++;
      delay += 200;
    }

    return 3400 + barrageCountHalf * 250;
  }

  private seqSmallBarrage(): number {
    this.seqSmallBarrageLastCalled = Date.now();
    const barrageCount = IS_DESKTOP ? 11 : 5;
    const specialIndex = IS_DESKTOP ? 3 : 1;
    const shellSize = Math.max(0, this.shellSizeSelector() - 2);
    const randomMainShell = Math.random() < 0.78 ? crysanthemumShell : ringShell;
    const randomSpecialShell = randomFastShell(this.shellNameSelector());

    const launchShell = (x: number, useSpecial: boolean) => {
      const isRandom = this.shellNameSelector() === 'Random';
      const sType = isRandom
        ? useSpecial ? randomSpecialShell : randomMainShell
        : shellTypes[this.shellNameSelector()];
      const shell = new Shell(sType(shellSize));
      const height = (Math.cos(x * 5 * Math.PI + PI_HALF) + 1) / 2;
      shell.launch(x, height * 0.75, this.stageW, this.stageH);
    };

    let count = 0;
    let delay = 0;
    while (count < barrageCount) {
      if (count === 0) {
        launchShell(0.5, false);
        count += 1;
      } else {
        const offset = (count + 1) / barrageCount / 2;
        const delayOffset = Math.random() * 30 + 30;
        const useSpecial = count === specialIndex;
        const d = delay;
        this.scheduleTimeout(() => launchShell(0.5 + offset, useSpecial), d);
        this.scheduleTimeout(() => launchShell(0.5 - offset, useSpecial), d + delayOffset);
        count += 2;
      }
      delay += 200;
    }

    return 3400 + barrageCount * 120;
  }

  private startSequence(): number {
    // Custom launch sequence takes priority
    if (this.launchSequence.length > 0) {
      return this.seqFromLaunchSequence();
    }

    if (this.isFirstSeq) {
      this.isFirstSeq = false;
      if (IS_HEADER) {
        return this.seqTwoRandom();
      } else {
        const shell = new Shell(crysanthemumShell(this.shellSizeSelector()));
        shell.launch(0.5, 0.5, this.stageW, this.stageH);
        return 2400;
      }
    }

    if (this.config.finale) {
      this.seqRandomFastShell();
      if (this.currentFinaleCount < this.finaleCount) {
        this.currentFinaleCount++;
        return 170;
      } else {
        this.currentFinaleCount = 0;
        return 6000;
      }
    }

    const rand = Math.random();

    if (rand < 0.08 && Date.now() - this.seqSmallBarrageLastCalled > this.seqSmallBarrageCooldown) {
      return this.seqSmallBarrage();
    }
    if (rand < 0.1) return this.seqPyramid();
    if (rand < 0.6 && !IS_HEADER) return this.seqRandomShell();
    else if (rand < 0.8) return this.seqTwoRandom();
    else return this.seqTriple();
  }

  // Main update loop
  private update = (frameTime: number, lag: number) => {
    if (!this.isRunning()) return;

    soundManager.canPlaySound = this.isRunning() && soundManager.canPlaySound;
    soundManager.simSpeed = this.simSpeed;

    const timeStep = frameTime * this.simSpeed;
    const speed = this.simSpeed * lag;

    this.updateGlobals(timeStep, lag);

    const starDrag = 1 - (1 - Star.airDrag) * speed;
    const starDragHeavy = 1 - (1 - Star.airDragHeavy) * speed;
    const sparkDrag = 1 - (1 - Spark.airDrag) * speed;
    const gAcc = (timeStep / 1000) * GRAVITY;

    for (let ci = 0; ci < COLOR_CODES_W_INVIS.length; ci++) {
      const color = COLOR_CODES_W_INVIS[ci];

      // Stars
      const stars = Star.active[color];
      for (let i = stars.length - 1; i >= 0; i--) {
        const star = stars[i];
        if (star.updateFrame === this.currentFrame) continue;
        star.updateFrame = this.currentFrame;

        star.life -= timeStep;
        if (star.life <= 0) {
          // Swap-and-pop: move last element into this slot
          stars[i] = stars[stars.length - 1];
          stars.pop();
          Star.returnInstance(star);
        } else {
          const burnRate = Math.pow(star.life / star.fullLife, 0.5);
          const burnRateInverse = 1 - burnRate;

          star.prevX = star.x;
          star.prevY = star.y;
          star.x += star.speedX * speed;
          star.y += star.speedY * speed;
          if (!star.heavy) {
            star.speedX *= starDrag;
            star.speedY *= starDrag;
          } else {
            star.speedX *= starDragHeavy;
            star.speedY *= starDragHeavy;
          }
          star.speedY += gAcc;

          if (star.spinRadius) {
            star.spinAngle += star.spinSpeed * speed;
            star.x += Math.sin(star.spinAngle) * star.spinRadius * speed;
            star.y += Math.cos(star.spinAngle) * star.spinRadius * speed;
          }

          if (star.sparkFreq) {
            star.sparkTimer -= timeStep;
            while (star.sparkTimer < 0) {
              star.sparkTimer += star.sparkFreq * 0.75 + star.sparkFreq * burnRateInverse * 4;
              Spark.add(
                star.x,
                star.y,
                star.sparkColor,
                Math.random() * Math.PI * 2,
                Math.random() * star.sparkSpeed * burnRate,
                star.sparkLife * 0.8 + Math.random() * star.sparkLifeVariation * star.sparkLife,
              );
            }
          }

          if (star.life < star.transitionTime) {
            if (star.secondColor && !star.colorChanged) {
              star.colorChanged = true;
              star.color = star.secondColor;
              // Swap-and-pop to remove from current color array
              stars[i] = stars[stars.length - 1];
              stars.pop();
              Star.active[star.secondColor].push(star);
              if (star.secondColor === INVISIBLE) {
                star.sparkFreq = 0;
              }
            }

            if (star.strobe) {
              star.visible = Math.floor(star.life / star.strobeFreq) % 3 === 0;
            }
          }
        }
      }

      // Sparks
      const sparks = Spark.active[color];
      for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i];
        spark.life -= timeStep;
        if (spark.life <= 0) {
          // Swap-and-pop
          sparks[i] = sparks[sparks.length - 1];
          sparks.pop();
          Spark.returnInstance(spark);
        } else {
          spark.prevX = spark.x;
          spark.prevY = spark.y;
          spark.x += spark.speedX * speed;
          spark.y += spark.speedY * speed;
          spark.speedX *= sparkDrag;
          spark.speedY *= sparkDrag;
          spark.speedY += gAcc;
        }
      }
    }

    this.render(speed);
  };

  private updateGlobals(timeStep: number, lag: number) {
    this.currentFrame++;

    if (!this.isUpdatingSpeed) {
      this.speedBarOpacity -= lag / 30;
      if (this.speedBarOpacity < 0) this.speedBarOpacity = 0;
    }

    if (this.config.autoLaunch) {
      this.autoLaunchTime -= timeStep;
      if (this.autoLaunchTime <= 0) {
        this.autoLaunchTime = this.startSequence() * 1.25;
      }
    }
  }

  private render(speed: number) {
    if (!this.trailsStage || !this.mainStage) return;

    const { dpr } = this.mainStage;
    const width = this.stageW;
    const height = this.stageH;
    const trailsCtx = this.trailsStage.ctx;
    const mainCtx = this.mainStage.ctx;

    if (this.skyLightingSelector() !== SKY_LIGHT_NONE) {
      this.colorSky(speed);
    }

    const scaleFactor = this.scaleFactorSelector();
    const sx = dpr * scaleFactor;
    const sy = dpr * scaleFactor;
    trailsCtx.setTransform(sx, 0, 0, sy, 0, 0);
    mainCtx.setTransform(sx, 0, 0, sy, 0, 0);

    trailsCtx.globalCompositeOperation = 'source-over';
    trailsCtx.fillStyle = `rgba(0, 0, 0, ${this.config.longExposure ? 0.0025 : 0.175 * speed})`;
    trailsCtx.fillRect(0, 0, width, height);

    mainCtx.clearRect(0, 0, width, height);

    // Burst flashes
    while (BurstFlash.active.length) {
      const bf = BurstFlash.active.pop()!;
      const burstGradient = trailsCtx.createRadialGradient(bf.x, bf.y, 0, bf.x, bf.y, bf.radius);
      burstGradient.addColorStop(0.024, 'rgba(255, 255, 255, 1)');
      burstGradient.addColorStop(0.125, 'rgba(255, 160, 20, 0.2)');
      burstGradient.addColorStop(0.32, 'rgba(255, 140, 20, 0.11)');
      burstGradient.addColorStop(1, 'rgba(255, 120, 20, 0)');
      trailsCtx.fillStyle = burstGradient;
      trailsCtx.fillRect(bf.x - bf.radius, bf.y - bf.radius, bf.radius * 2, bf.radius * 2);
      BurstFlash.returnInstance(bf);
    }

    trailsCtx.globalCompositeOperation = 'lighten';

    // Draw stars
    trailsCtx.lineWidth = Star.drawWidth;
    trailsCtx.lineCap = this.quality === QUALITY_LOW ? 'square' : 'round';
    mainCtx.strokeStyle = '#fff';
    mainCtx.lineWidth = 1;
    mainCtx.beginPath();
    for (let ci = 0; ci < COLOR_CODES.length; ci++) {
      const color = COLOR_CODES[ci];
      const stars = Star.active[color];
      trailsCtx.strokeStyle = color;
      trailsCtx.beginPath();
      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        if (star.visible) {
          trailsCtx.moveTo(star.x, star.y);
          trailsCtx.lineTo(star.prevX, star.prevY);
          mainCtx.moveTo(star.x, star.y);
          mainCtx.lineTo(star.x - star.speedX * 1.6, star.y - star.speedY * 1.6);
        }
      }
      trailsCtx.stroke();
    }
    mainCtx.stroke();

    // Draw sparks
    trailsCtx.lineWidth = Spark.drawWidth;
    trailsCtx.lineCap = 'butt';
    for (let ci = 0; ci < COLOR_CODES.length; ci++) {
      const color = COLOR_CODES[ci];
      const sparks = Spark.active[color];
      trailsCtx.strokeStyle = color;
      trailsCtx.beginPath();
      for (let i = 0; i < sparks.length; i++) {
        const spark = sparks[i];
        trailsCtx.moveTo(spark.x, spark.y);
        trailsCtx.lineTo(spark.prevX, spark.prevY);
      }
      trailsCtx.stroke();
    }

    // Speed bar
    if (this.speedBarOpacity) {
      const speedBarHeight = 6;
      mainCtx.globalAlpha = this.speedBarOpacity;
      mainCtx.fillStyle = COLOR.Blue;
      mainCtx.fillRect(0, height - speedBarHeight, width * this.simSpeed, speedBarHeight);
      mainCtx.globalAlpha = 1;
    }

    trailsCtx.setTransform(1, 0, 0, 1, 0, 0);
    mainCtx.setTransform(1, 0, 0, 1, 0, 0);
  }

  private colorSky(speed: number) {
    const maxSkySaturation = this.skyLightingSelector() * 15;
    const maxStarCount = 500;
    let totalStarCount = 0;
    let starR = 0;
    let starG = 0;
    let starB = 0;

    for (let ci = 0; ci < COLOR_CODES.length; ci++) {
      const color = COLOR_CODES[ci];
      const tuple = COLOR_TUPLES[color];
      const count = Star.active[color].length;
      totalStarCount += count;
      starR += tuple.r * count;
      starG += tuple.g * count;
      starB += tuple.b * count;
    }

    const intensity = Math.pow(Math.min(1, totalStarCount / maxStarCount), 0.3);
    const maxColorComponent = Math.max(1, starR, starG, starB);
    this.targetSkyColor.r = this.parsedBgColor.r + (starR / maxColorComponent) * maxSkySaturation * intensity;
    this.targetSkyColor.g = this.parsedBgColor.g + (starG / maxColorComponent) * maxSkySaturation * intensity;
    this.targetSkyColor.b = this.parsedBgColor.b + (starB / maxColorComponent) * maxSkySaturation * intensity;

    const colorChange = 10;
    this.currentSkyColor.r += ((this.targetSkyColor.r - this.currentSkyColor.r) / colorChange) * speed;
    this.currentSkyColor.g += ((this.targetSkyColor.g - this.currentSkyColor.g) / colorChange) * speed;
    this.currentSkyColor.b += ((this.targetSkyColor.b - this.currentSkyColor.b) / colorChange) * speed;

    if (this.canvasContainerEl) {
      this.canvasContainerEl.style.backgroundColor = `rgb(${this.currentSkyColor.r | 0}, ${this.currentSkyColor.g | 0}, ${this.currentSkyColor.b | 0})`;
    }
  }
}
