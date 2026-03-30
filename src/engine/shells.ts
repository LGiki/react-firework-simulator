import { COLOR, INVISIBLE, PI_2, PI_HALF, COLOR_CODES } from './constants';
import * as MyMath from './math';
import { Star, Spark, BurstFlash } from './particles';
import { soundManager } from './sound';

export interface ShellConfig {
  shellSize: number;
  spreadSize: number;
  starLife: number;
  starLifeVariation?: number;
  starDensity?: number;
  starCount?: number;
  color: string | string[];
  secondColor?: string | null;
  glitter?: string;
  glitterColor?: string;
  pistil?: boolean;
  pistilColor?: string | false;
  streamers?: boolean;
  crossette?: boolean;
  floral?: boolean;
  fallingLeaves?: boolean;
  crackle?: boolean;
  ring?: boolean;
  horsetail?: boolean;
  strobe?: boolean;
  strobeColor?: string | null;
}

// Module-level quality state — updated from outside
let quality = 2;
let isLowQuality = false;
let isHighQuality = false;

export function setQuality(q: number) {
  quality = q;
  isLowQuality = q === 1;
  isHighQuality = q === 3;
}

// Color utilities
function randomColorSimple() {
  return COLOR_CODES[Math.random() * COLOR_CODES.length | 0];
}

let lastColor: string;
function randomColor(options?: { notSame?: boolean; notColor?: string; limitWhite?: boolean }) {
  const notSame = options?.notSame;
  const notColor = options?.notColor;
  const limitWhite = options?.limitWhite;
  let color = randomColorSimple();

  if (limitWhite && color === COLOR.White && Math.random() < 0.6) {
    color = randomColorSimple();
  }

  if (notSame) {
    while (color === lastColor) {
      color = randomColorSimple();
    }
  } else if (notColor) {
    while (color === notColor) {
      color = randomColorSimple();
    }
  }

  lastColor = color;
  return color;
}

function whiteOrGold() {
  return Math.random() < 0.5 ? COLOR.Gold : COLOR.White;
}

function makePistilColor(shellColor: string) {
  return (shellColor === COLOR.White || shellColor === COLOR.Gold)
    ? randomColor({ notColor: shellColor })
    : whiteOrGold();
}

// Shell type factories
export const crysanthemumShell = (size = 1): ShellConfig => {
  const glitter = Math.random() < 0.25;
  const singleColor = Math.random() < 0.72;
  const color = singleColor ? randomColor({ limitWhite: true }) : [randomColor(), randomColor({ notSame: true })];
  const pistil = singleColor && Math.random() < 0.42;
  const pistilColor = pistil && makePistilColor(color as string);
  const secondColor = singleColor && (Math.random() < 0.2 || color === COLOR.White)
    ? pistilColor || randomColor({ notColor: color as string, limitWhite: true })
    : null;
  const streamers = !pistil && color !== COLOR.White && Math.random() < 0.42;
  let starDensity = glitter ? 1.1 : 1.25;
  if (isLowQuality) starDensity *= 0.8;
  if (isHighQuality) starDensity = 1.2;
  return {
    shellSize: size,
    spreadSize: 300 + size * 100,
    starLife: 900 + size * 200,
    starDensity,
    color,
    secondColor,
    glitter: glitter ? 'light' : '',
    glitterColor: whiteOrGold(),
    pistil,
    pistilColor,
    streamers,
  };
};

export const ghostShell = (size = 1): ShellConfig => {
  const shell = crysanthemumShell(size);
  shell.starLife *= 1.5;
  const ghostColor = randomColor({ notColor: COLOR.White });
  shell.streamers = true;
  shell.pistil = Math.random() < 0.42;
  if (shell.pistil) shell.pistilColor = makePistilColor(ghostColor);
  shell.color = INVISIBLE;
  shell.secondColor = ghostColor;
  shell.glitter = '';
  return shell;
};

export const strobeShell = (size = 1): ShellConfig => {
  const color = randomColor({ limitWhite: true });
  return {
    shellSize: size,
    spreadSize: 280 + size * 92,
    starLife: 1100 + size * 200,
    starLifeVariation: 0.40,
    starDensity: 1.1,
    color,
    glitter: 'light',
    glitterColor: COLOR.White,
    strobe: true,
    strobeColor: Math.random() < 0.5 ? COLOR.White : null,
    pistil: Math.random() < 0.5,
    pistilColor: makePistilColor(color),
  };
};

export const palmShell = (size = 1): ShellConfig => {
  const color = randomColor();
  const thick = Math.random() < 0.5;
  return {
    shellSize: size,
    color,
    spreadSize: 250 + size * 75,
    starDensity: thick ? 0.15 : 0.4,
    starLife: 1800 + size * 200,
    glitter: thick ? 'thick' : 'heavy',
  };
};

export const ringShell = (size = 1): ShellConfig => {
  const color = randomColor();
  const pistil = Math.random() < 0.75;
  return {
    shellSize: size,
    ring: true,
    color,
    spreadSize: 300 + size * 100,
    starLife: 900 + size * 200,
    starCount: 2.2 * PI_2 * (size + 1),
    pistil,
    pistilColor: makePistilColor(color),
    glitter: !pistil ? 'light' : '',
    glitterColor: color === COLOR.Gold ? COLOR.Gold : COLOR.White,
    streamers: Math.random() < 0.3,
  };
};

export const crossetteShell = (size = 1): ShellConfig => {
  const color = randomColor({ limitWhite: true });
  return {
    shellSize: size,
    spreadSize: 300 + size * 100,
    starLife: 750 + size * 160,
    starLifeVariation: 0.4,
    starDensity: 0.85,
    color,
    crossette: true,
    pistil: Math.random() < 0.5,
    pistilColor: makePistilColor(color),
  };
};

export const floralShell = (size = 1): ShellConfig => ({
  shellSize: size,
  spreadSize: 300 + size * 120,
  starDensity: 0.12,
  starLife: 500 + size * 50,
  starLifeVariation: 0.5,
  color: Math.random() < 0.65 ? 'random' : (Math.random() < 0.15 ? randomColor() : [randomColor(), randomColor({ notSame: true })]),
  floral: true,
});

export const fallingLeavesShell = (size = 1): ShellConfig => ({
  shellSize: size,
  color: INVISIBLE,
  spreadSize: 300 + size * 120,
  starDensity: 0.12,
  starLife: 500 + size * 50,
  starLifeVariation: 0.5,
  glitter: 'medium',
  glitterColor: COLOR.Gold,
  fallingLeaves: true,
});

export const willowShell = (size = 1): ShellConfig => ({
  shellSize: size,
  spreadSize: 300 + size * 100,
  starDensity: 0.6,
  starLife: 3000 + size * 300,
  glitter: 'willow',
  glitterColor: COLOR.Gold,
  color: INVISIBLE,
});

export const crackleShell = (size = 1): ShellConfig => {
  const color = Math.random() < 0.75 ? COLOR.Gold : randomColor();
  return {
    shellSize: size,
    spreadSize: 380 + size * 75,
    starDensity: isLowQuality ? 0.65 : 1,
    starLife: 600 + size * 100,
    starLifeVariation: 0.32,
    glitter: 'light',
    glitterColor: COLOR.Gold,
    color,
    crackle: true,
    pistil: Math.random() < 0.65,
    pistilColor: makePistilColor(color),
  };
};

export const horsetailShell = (size = 1): ShellConfig => {
  const color = randomColor();
  return {
    shellSize: size,
    horsetail: true,
    color,
    spreadSize: 250 + size * 38,
    starDensity: 0.9,
    starLife: 2500 + size * 300,
    glitter: 'medium',
    glitterColor: Math.random() < 0.5 ? whiteOrGold() : color,
    strobe: color === COLOR.White,
  };
};

export const shellTypes: Record<string, (size: number) => ShellConfig> = {
  'Random': (size) => randomShell(size),
  'Crackle': crackleShell,
  'Crossette': crossetteShell,
  'Crysanthemum': crysanthemumShell,
  'Falling Leaves': fallingLeavesShell,
  'Floral': floralShell,
  'Ghost': ghostShell,
  'Horse Tail': horsetailShell,
  'Palm': palmShell,
  'Ring': ringShell,
  'Strobe': strobeShell,
  'Willow': willowShell,
};

export const shellNames = Object.keys(shellTypes);

function randomShellName() {
  return Math.random() < 0.5 ? 'Crysanthemum' : shellNames[(Math.random() * (shellNames.length - 1) + 1) | 0];
}

function randomShell(size: number): ShellConfig {
  return shellTypes[randomShellName()](size);
}

const fastShellBlacklist = ['Falling Leaves', 'Floral', 'Willow'];
export function randomFastShell(selectedShell: string): (size: number) => ShellConfig {
  const isRandom = selectedShell === 'Random';
  let shellName = isRandom ? randomShellName() : selectedShell;
  if (isRandom) {
    while (fastShellBlacklist.includes(shellName)) {
      shellName = randomShellName();
    }
  }
  return shellTypes[shellName];
}

// Particle arc / burst helpers
function createParticleArc(
  start: number,
  arcLength: number,
  count: number,
  randomness: number,
  particleFactory: (angle: number) => void,
) {
  const angleDelta = arcLength / count;
  const end = start + arcLength - angleDelta * 0.5;

  if (end > start) {
    for (let angle = start; angle < end; angle = angle + angleDelta) {
      particleFactory(angle + Math.random() * angleDelta * randomness);
    }
  } else {
    for (let angle = start; angle > end; angle = angle + angleDelta) {
      particleFactory(angle + Math.random() * angleDelta * randomness);
    }
  }
}

function createBurst(
  count: number,
  particleFactory: (angle: number, speedMult: number) => void,
  startAngle = 0,
  arcLength = PI_2,
) {
  const R = 0.5 * Math.sqrt(count / Math.PI);
  const C = 2 * R * Math.PI;
  const C_HALF = C / 2;

  for (let i = 0; i <= C_HALF; i++) {
    const ringAngle = (i / C_HALF) * PI_HALF;
    const ringSize = Math.cos(ringAngle);
    const partsPerFullRing = C * ringSize;
    const partsPerArc = partsPerFullRing * (arcLength / PI_2);

    const angleInc = PI_2 / partsPerFullRing;
    const angleOffset = Math.random() * angleInc + startAngle;
    const maxRandomAngleOffset = angleInc * 0.33;

    for (let j = 0; j < partsPerArc; j++) {
      const randomAngleOffset = Math.random() * maxRandomAngleOffset;
      const angle = angleInc * j + angleOffset + randomAngleOffset;
      particleFactory(angle, ringSize);
    }
  }
}

// Star death effects
function crossetteEffect(star: { x: number; y: number; color: string }) {
  const startAngle = Math.random() * PI_HALF;
  createParticleArc(startAngle, PI_2, 4, 0.5, (angle) => {
    Star.add(star.x, star.y, star.color, angle, Math.random() * 0.6 + 0.75, 600);
  });
}

function floralEffect(star: { x: number; y: number; color: string; speedX: number; speedY: number }) {
  const count = 12 + 6 * quality;
  createBurst(count, (angle, speedMult) => {
    Star.add(star.x, star.y, star.color, angle, speedMult * 2.4, 1000 + Math.random() * 300, star.speedX, star.speedY);
  });
  BurstFlash.add(star.x, star.y, 46);
  soundManager.playSound('burstSmall');
}

function fallingLeavesEffect(star: { x: number; y: number; speedX: number; speedY: number }) {
  createBurst(7, (angle, speedMult) => {
    const newStar = Star.add(star.x, star.y, INVISIBLE, angle, speedMult * 2.4, 2400 + Math.random() * 600, star.speedX, star.speedY);
    newStar.sparkColor = COLOR.Gold;
    newStar.sparkFreq = 144 / quality;
    newStar.sparkSpeed = 0.28;
    newStar.sparkLife = 750;
    newStar.sparkLifeVariation = 3.2;
  });
  BurstFlash.add(star.x, star.y, 46);
  soundManager.playSound('burstSmall');
}

function crackleEffect(star: { x: number; y: number }) {
  const count = isHighQuality ? 32 : 16;
  createParticleArc(0, PI_2, count, 1.8, (angle) => {
    Spark.add(star.x, star.y, COLOR.Gold, angle, Math.pow(Math.random(), 0.45) * 2.4, 300 + Math.random() * 200);
  });
}

// Shell class
export class Shell {
  spreadSize: number;
  starLife: number;
  starLifeVariation: number;
  starCount: number;
  color: string | string[];
  secondColor?: string | null;
  glitter?: string;
  glitterColor: string;
  pistil?: boolean;
  pistilColor?: string | false;
  streamers?: boolean;
  crossette?: boolean;
  floral?: boolean;
  fallingLeaves?: boolean;
  crackle?: boolean;
  ring?: boolean;
  horsetail?: boolean;
  strobe?: boolean;
  strobeColor?: string | null;
  shellSize: number;
  comet: ReturnType<typeof Star.add> | null = null;

  constructor(options: ShellConfig) {
    this.shellSize = options.shellSize;
    this.spreadSize = options.spreadSize;
    this.starLife = options.starLife;
    this.starLifeVariation = options.starLifeVariation || 0.125;
    this.color = options.color || randomColor();
    this.secondColor = options.secondColor;
    this.glitter = options.glitter;
    this.glitterColor = options.glitterColor || (typeof this.color === 'string' ? this.color : COLOR.White);
    this.pistil = options.pistil;
    this.pistilColor = options.pistilColor;
    this.streamers = options.streamers;
    this.crossette = options.crossette;
    this.floral = options.floral;
    this.fallingLeaves = options.fallingLeaves;
    this.crackle = options.crackle;
    this.ring = options.ring;
    this.horsetail = options.horsetail;
    this.strobe = options.strobe;
    this.strobeColor = options.strobeColor;

    if (!options.starCount) {
      const density = options.starDensity || 1;
      const scaledSize = this.spreadSize / 54;
      this.starCount = Math.max(6, scaledSize * scaledSize * density);
    } else {
      this.starCount = options.starCount;
    }
  }

  launch(position: number, launchHeight: number, stageW: number, stageH: number) {
    const width = stageW;
    const height = stageH;
    const hpad = 60;
    const vpad = 50;
    const minHeightPercent = 0.45;
    const minHeight = height - height * minHeightPercent;

    const launchX = position * (width - hpad * 2) + hpad;
    const launchY = height;
    const burstY = minHeight - launchHeight * (minHeight - vpad);

    const launchDistance = launchY - burstY;
    const launchVelocity = Math.pow(launchDistance * 0.04, 0.64);

    const comet = (this.comet = Star.add(
      launchX,
      launchY,
      typeof this.color === 'string' && this.color !== 'random' ? this.color : COLOR.White,
      Math.PI,
      launchVelocity * (this.horsetail ? 1.2 : 1),
      launchVelocity * (this.horsetail ? 100 : 400),
    ));

    comet.heavy = true;
    comet.spinRadius = MyMath.random(0.32, 0.85);
    comet.sparkFreq = 32 / quality;
    if (isHighQuality) comet.sparkFreq = 8;
    comet.sparkLife = 320;
    comet.sparkLifeVariation = 3;
    if (this.glitter === 'willow' || this.fallingLeaves) {
      comet.sparkFreq = 20 / quality;
      comet.sparkSpeed = 0.5;
      comet.sparkLife = 500;
    }
    if (this.color === INVISIBLE) {
      comet.sparkColor = COLOR.Gold;
    }

    if (Math.random() > 0.4 && !this.horsetail) {
      comet.secondColor = INVISIBLE;
      comet.transitionTime = Math.pow(Math.random(), 1.5) * 700 + 500;
    }

    comet.onDeath = (c) => this.burst(c.x, c.y);

    soundManager.playSound('lift');
  }

  burst(x: number, y: number) {
    const speed = this.spreadSize / 96;
    let color: string | null;
    let onDeath: ((star: { x: number; y: number; color: string; speedX: number; speedY: number }) => void) | null = null;
    let sparkFreq = 0;
    let sparkSpeed = 0;
    let sparkLife = 0;
    let sparkLifeVariation = 0.25;
    let playedDeathSound = false;

    if (this.crossette)
      onDeath = (star) => {
        if (!playedDeathSound) {
          soundManager.playSound('crackleSmall');
          playedDeathSound = true;
        }
        crossetteEffect(star);
      };
    if (this.crackle)
      onDeath = (star) => {
        if (!playedDeathSound) {
          soundManager.playSound('crackle');
          playedDeathSound = true;
        }
        crackleEffect(star);
      };
    if (this.floral) onDeath = floralEffect;
    if (this.fallingLeaves) onDeath = fallingLeavesEffect;

    if (this.glitter === 'light') { sparkFreq = 400; sparkSpeed = 0.3; sparkLife = 300; sparkLifeVariation = 2; }
    else if (this.glitter === 'medium') { sparkFreq = 200; sparkSpeed = 0.44; sparkLife = 700; sparkLifeVariation = 2; }
    else if (this.glitter === 'heavy') { sparkFreq = 80; sparkSpeed = 0.8; sparkLife = 1400; sparkLifeVariation = 2; }
    else if (this.glitter === 'thick') { sparkFreq = 16; sparkSpeed = isHighQuality ? 1.65 : 1.5; sparkLife = 1400; sparkLifeVariation = 3; }
    else if (this.glitter === 'streamer') { sparkFreq = 32; sparkSpeed = 1.05; sparkLife = 620; sparkLifeVariation = 2; }
    else if (this.glitter === 'willow') { sparkFreq = 120; sparkSpeed = 0.34; sparkLife = 1400; sparkLifeVariation = 3.8; }

    sparkFreq = sparkFreq / quality;

    const starFactory = (angle: number, speedMult: number) => {
      const standardInitialSpeed = this.spreadSize / 1800;
      const star = Star.add(
        x,
        y,
        color || randomColor(),
        angle,
        speedMult * speed,
        this.starLife + Math.random() * this.starLife * this.starLifeVariation,
        this.horsetail ? this.comet?.speedX ?? 0 : 0,
        this.horsetail ? this.comet?.speedY ?? 0 : -standardInitialSpeed,
      );

      if (this.secondColor) {
        star.transitionTime = this.starLife * (Math.random() * 0.05 + 0.32);
        star.secondColor = this.secondColor;
      }

      if (this.strobe) {
        star.transitionTime = this.starLife * (Math.random() * 0.08 + 0.46);
        star.strobe = true;
        star.strobeFreq = Math.random() * 20 + 40;
        if (this.strobeColor) {
          star.secondColor = this.strobeColor;
        }
      }

      star.onDeath = onDeath;

      if (this.glitter) {
        star.sparkFreq = sparkFreq;
        star.sparkSpeed = sparkSpeed;
        star.sparkLife = sparkLife;
        star.sparkLifeVariation = sparkLifeVariation;
        star.sparkColor = this.glitterColor;
        star.sparkTimer = Math.random() * star.sparkFreq;
      }
    };

    if (typeof this.color === 'string') {
      if (this.color === 'random') {
        color = null;
      } else {
        color = this.color;
      }

      if (this.ring) {
        const ringStartAngle = Math.random() * Math.PI;
        const ringSquash = Math.pow(Math.random(), 2) * 0.85 + 0.15;

        createParticleArc(0, PI_2, this.starCount, 0, (angle) => {
          const initSpeedX = Math.sin(angle) * speed * ringSquash;
          const initSpeedY = Math.cos(angle) * speed;
          const newSpeed = MyMath.pointDist(0, 0, initSpeedX, initSpeedY);
          const newAngle = MyMath.pointAngle(0, 0, initSpeedX, initSpeedY) + ringStartAngle;
          const star = Star.add(
            x,
            y,
            color!,
            newAngle,
            newSpeed,
            this.starLife + Math.random() * this.starLife * this.starLifeVariation,
          );

          if (this.glitter) {
            star.sparkFreq = sparkFreq;
            star.sparkSpeed = sparkSpeed;
            star.sparkLife = sparkLife;
            star.sparkLifeVariation = sparkLifeVariation;
            star.sparkColor = this.glitterColor;
            star.sparkTimer = Math.random() * star.sparkFreq;
          }
        });
      } else {
        createBurst(this.starCount, starFactory);
      }
    } else if (Array.isArray(this.color)) {
      if (Math.random() < 0.5) {
        const start = Math.random() * Math.PI;
        const start2 = start + Math.PI;
        const arc = Math.PI;
        color = this.color[0];
        createBurst(this.starCount, starFactory, start, arc);
        color = this.color[1];
        createBurst(this.starCount, starFactory, start2, arc);
      } else {
        color = this.color[0];
        createBurst(this.starCount / 2, starFactory);
        color = this.color[1];
        createBurst(this.starCount / 2, starFactory);
      }
    }

    if (this.pistil) {
      const innerShell = new Shell({
        spreadSize: this.spreadSize * 0.5,
        starLife: this.starLife * 0.6,
        starLifeVariation: this.starLifeVariation,
        starDensity: 1.4,
        color: this.pistilColor || COLOR.White,
        glitter: 'light',
        glitterColor: this.pistilColor === COLOR.Gold ? COLOR.Gold : COLOR.White,
        shellSize: this.shellSize,
      });
      innerShell.burst(x, y);
    }

    if (this.streamers) {
      const innerShell = new Shell({
        spreadSize: this.spreadSize * 0.9,
        starLife: this.starLife * 0.8,
        starLifeVariation: this.starLifeVariation,
        starCount: Math.floor(Math.max(6, this.spreadSize / 45)),
        color: COLOR.White,
        glitter: 'streamer',
        shellSize: this.shellSize,
      });
      innerShell.burst(x, y);
    }

    BurstFlash.add(x, y, this.spreadSize / 4);

    if (this.comet) {
      const maxDiff = 2;
      const sizeDiff = Math.min(maxDiff, this.shellSize);
      const soundScale = (1 - sizeDiff / maxDiff) * 0.3 + 0.7;
      soundManager.playSound('burst', soundScale);
    }
  }
}
