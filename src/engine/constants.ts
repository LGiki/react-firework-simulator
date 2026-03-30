export const IS_MOBILE = typeof window !== 'undefined' && window.innerWidth <= 640;
export const IS_DESKTOP = typeof window !== 'undefined' && window.innerWidth > 800;
export const IS_HEADER = IS_DESKTOP && typeof window !== 'undefined' && window.innerHeight < 300;

export const IS_HIGH_END_DEVICE = (() => {
  if (typeof navigator === 'undefined') return false;
  const hwConcurrency = navigator.hardwareConcurrency;
  if (!hwConcurrency) return false;
  const minCount = typeof window !== 'undefined' && window.innerWidth <= 1024 ? 4 : 8;
  return hwConcurrency >= minCount;
})();

export const MAX_WIDTH = 7680;
export const MAX_HEIGHT = 4320;
export const GRAVITY = 0.9;

export const QUALITY_LOW = 1;
export const QUALITY_NORMAL = 2;
export const QUALITY_HIGH = 3;

export const SKY_LIGHT_NONE = 0;
export const SKY_LIGHT_DIM = 1;
export const SKY_LIGHT_NORMAL = 2;

export const COLOR: Record<string, string> = {
  Red: '#ff0043',
  Green: '#14fc56',
  Blue: '#1e7fff',
  Purple: '#e60aff',
  Gold: '#ffbf36',
  White: '#ffffff',
};

export const INVISIBLE = '_INVISIBLE_';

export const PI_2 = Math.PI * 2;
export const PI_HALF = Math.PI * 0.5;

export const COLOR_NAMES = Object.keys(COLOR);
export const COLOR_CODES = COLOR_NAMES.map((name) => COLOR[name]);
export const COLOR_CODES_W_INVIS = [...COLOR_CODES, INVISIBLE];
export const COLOR_CODE_INDEXES = COLOR_CODES_W_INVIS.reduce(
  (obj: Record<string, number>, code, i) => {
    obj[code] = i;
    return obj;
  },
  {},
);

export const COLOR_TUPLES: Record<string, { r: number; g: number; b: number }> = {};
COLOR_CODES.forEach((hex) => {
  COLOR_TUPLES[hex] = {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
});

export function getDefaultScaleFactor() {
  if (IS_MOBILE) return 0.9;
  if (IS_HEADER) return 0.75;
  return 1;
}

