import { clamp, random, randomChoice } from './math';

interface SoundSource {
  volume: number;
  playbackRateMin: number;
  playbackRateMax: number;
  fileNames: string[];
  buffers?: AudioBuffer[];
}

export class SoundManager {
  private baseURL = '/sounds/';
  private ctx: AudioContext | null = null;
  private sources: Record<string, SoundSource> = {
    lift: {
      volume: 1,
      playbackRateMin: 0.85,
      playbackRateMax: 0.95,
      fileNames: ['lift1.mp3', 'lift2.mp3', 'lift3.mp3'],
    },
    burst: {
      volume: 1,
      playbackRateMin: 0.8,
      playbackRateMax: 0.9,
      fileNames: ['burst1.mp3', 'burst2.mp3'],
    },
    burstSmall: {
      volume: 0.25,
      playbackRateMin: 0.8,
      playbackRateMax: 1,
      fileNames: ['burst-sm-1.mp3', 'burst-sm-2.mp3'],
    },
    crackle: {
      volume: 0.2,
      playbackRateMin: 1,
      playbackRateMax: 1,
      fileNames: ['crackle1.mp3'],
    },
    crackleSmall: {
      volume: 0.3,
      playbackRateMin: 1,
      playbackRateMax: 1,
      fileNames: ['crackle-sm-1.mp3'],
    },
  };

  private _lastSmallBurstTime = 0;
  canPlaySound = false;
  simSpeed = 1;

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  async preload(): Promise<void> {
    const ctx = this.getCtx();
    const allPromises: Promise<void>[] = [];

    for (const type of Object.keys(this.sources)) {
      const source = this.sources[type];
      const bufferPromises = source.fileNames.map(async (fileName) => {
        const response = await fetch(this.baseURL + fileName);
        if (!response.ok) throw new Error(response.statusText);
        const data = await response.arrayBuffer();
        return ctx.decodeAudioData(data);
      });

      const p = Promise.all(bufferPromises).then((buffers) => {
        source.buffers = buffers;
      });
      allPromises.push(p);
    }

    await Promise.all(allPromises);
  }

  pauseAll() {
    this.ctx?.suspend();
  }

  resumeAll() {
    this.playSound('lift', 0);
    setTimeout(() => {
      this.ctx?.resume();
    }, 250);
  }

  playSound(type: string, scale = 1) {
    scale = clamp(scale, 0, 1);

    if (!this.canPlaySound || this.simSpeed < 0.95) return;

    if (type === 'burstSmall') {
      const now = Date.now();
      if (now - this._lastSmallBurstTime < 20) return;
      this._lastSmallBurstTime = now;
    }

    const source = this.sources[type];
    if (!source || !source.buffers) return;

    const ctx = this.getCtx();
    const scaledVolume = source.volume * scale;
    const scaledPlaybackRate = random(source.playbackRateMin, source.playbackRateMax) * (2 - scale);

    const gainNode = ctx.createGain();
    gainNode.gain.value = scaledVolume;

    const buffer = randomChoice(source.buffers);
    const bufferSource = ctx.createBufferSource();
    bufferSource.playbackRate.value = scaledPlaybackRate;
    bufferSource.buffer = buffer;
    bufferSource.connect(gainNode);
    gainNode.connect(ctx.destination);
    bufferSource.start(0);
  }
}

export const soundManager = new SoundManager();
