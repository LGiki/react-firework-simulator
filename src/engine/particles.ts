import { COLOR_CODES_W_INVIS } from './constants';

export interface StarInstance {
  visible: boolean;
  heavy: boolean;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  color: string;
  speedX: number;
  speedY: number;
  life: number;
  fullLife: number;
  spinAngle: number;
  spinSpeed: number;
  spinRadius: number;
  sparkFreq: number;
  sparkSpeed: number;
  sparkTimer: number;
  sparkColor: string;
  sparkLife: number;
  sparkLifeVariation: number;
  strobe: boolean;
  strobeFreq: number;
  secondColor: string | null;
  transitionTime: number;
  colorChanged: boolean;
  updateFrame: number;
  onDeath: ((star: StarInstance) => void) | null;
}

export interface SparkInstance {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  color: string;
  speedX: number;
  speedY: number;
  life: number;
}

export interface BurstFlashInstance {
  x: number;
  y: number;
  radius: number;
}

export type ParticleCollection<T> = Record<string, T[]>;

function createParticleCollection<T>(): ParticleCollection<T> {
  const collection: ParticleCollection<T> = {};
  COLOR_CODES_W_INVIS.forEach((color) => {
    collection[color] = [];
  });
  return collection;
}

export const Star = {
  drawWidth: 3,
  airDrag: 0.98,
  airDragHeavy: 0.992,
  active: createParticleCollection<StarInstance>(),
  _pool: [] as StarInstance[],

  _new(): StarInstance {
    return {
      visible: true,
      heavy: false,
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      color: '',
      speedX: 0,
      speedY: 0,
      life: 0,
      fullLife: 0,
      spinAngle: 0,
      spinSpeed: 0.8,
      spinRadius: 0,
      sparkFreq: 0,
      sparkSpeed: 1,
      sparkTimer: 0,
      sparkColor: '',
      sparkLife: 750,
      sparkLifeVariation: 0.25,
      strobe: false,
      strobeFreq: 0,
      secondColor: null,
      transitionTime: 0,
      colorChanged: false,
      updateFrame: 0,
      onDeath: null,
    };
  },

  add(
    x: number,
    y: number,
    color: string,
    angle: number,
    speed: number,
    life: number,
    speedOffX?: number,
    speedOffY?: number,
  ): StarInstance {
    const instance = this._pool.pop() || this._new();

    instance.visible = true;
    instance.heavy = false;
    instance.x = x;
    instance.y = y;
    instance.prevX = x;
    instance.prevY = y;
    instance.color = color;
    instance.speedX = Math.sin(angle) * speed + (speedOffX || 0);
    instance.speedY = Math.cos(angle) * speed + (speedOffY || 0);
    instance.life = life;
    instance.fullLife = life;
    instance.spinAngle = Math.random() * Math.PI * 2;
    instance.spinSpeed = 0.8;
    instance.spinRadius = 0;
    instance.sparkFreq = 0;
    instance.sparkSpeed = 1;
    instance.sparkTimer = 0;
    instance.sparkColor = color;
    instance.sparkLife = 750;
    instance.sparkLifeVariation = 0.25;
    instance.strobe = false;
    instance.strobeFreq = 0;
    instance.secondColor = null;
    instance.transitionTime = 0;
    instance.colorChanged = false;
    instance.updateFrame = 0;
    instance.onDeath = null;

    this.active[color].push(instance);
    return instance;
  },

  returnInstance(instance: StarInstance) {
    instance.onDeath?.(instance);
    instance.onDeath = null;
    instance.secondColor = null;
    instance.transitionTime = 0;
    instance.colorChanged = false;
    this._pool.push(instance);
  },

  reset() {
    this.active = createParticleCollection<StarInstance>();
    this._pool = [];
  },
};

export const Spark = {
  drawWidth: 0,
  airDrag: 0.9,
  active: createParticleCollection<SparkInstance>(),
  _pool: [] as SparkInstance[],

  _new(): SparkInstance {
    return {
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      color: '',
      speedX: 0,
      speedY: 0,
      life: 0,
    };
  },

  add(x: number, y: number, color: string, angle: number, speed: number, life: number): SparkInstance {
    const instance = this._pool.pop() || this._new();

    instance.x = x;
    instance.y = y;
    instance.prevX = x;
    instance.prevY = y;
    instance.color = color;
    instance.speedX = Math.sin(angle) * speed;
    instance.speedY = Math.cos(angle) * speed;
    instance.life = life;

    this.active[color].push(instance);
    return instance;
  },

  returnInstance(instance: SparkInstance) {
    this._pool.push(instance);
  },

  reset() {
    this.active = createParticleCollection<SparkInstance>();
    this._pool = [];
  },
};

export const BurstFlash = {
  active: [] as BurstFlashInstance[],
  _pool: [] as BurstFlashInstance[],

  add(x: number, y: number, radius: number): BurstFlashInstance {
    const instance = this._pool.pop() || ({} as BurstFlashInstance);
    instance.x = x;
    instance.y = y;
    instance.radius = radius;
    this.active.push(instance);
    return instance;
  },

  returnInstance(instance: BurstFlashInstance) {
    this._pool.push(instance);
  },

  reset() {
    this.active = [];
    this._pool = [];
  },
};
