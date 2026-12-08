// Sunset Strikers — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = {
  width: 1280,
  height: 720,
  pitchX: 64,
  pitchY: 92,
  pitchW: 1152,
  pitchH: 556,
  goalW: 14,
  goalH: 148,
};

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A full match lasts two minutes of real time; the clock shows it counting down. */
export const MATCH_SECONDS = 120;

export const PLAYER = {
  radius: 15,
  speed: 218,
  sprintSpeed: 308,
  aiSpeed: 196,
  keeperSpeed: 186,
  staminaMax: 100,
  staminaDrain: 34,
  staminaRegen: 17,
};

export const BALL = {
  radius: 9,
  friction: 0.42,
  passSpeed: 520,
  shootSpeed: 760,
  dribbleOffset: 19,
};

export const TEAMS = [
  {
    name: 'SUNSET STRIKERS',
    short: 'SUN',
    kit: '#ff7847',
    kitDark: '#d64f26',
    shorts: '#fff3e4',
    skin: ['#8a5a3b', '#c98d5f', '#6e452a', '#e0aa72', '#59371f', '#b57a4a'],
  },
  {
    name: 'HARBOR BLUES',
    short: 'HAR',
    kit: '#2e9bc6',
    kitDark: '#1c6f96',
    shorts: '#10344a',
    skin: ['#c98d5f', '#59371f', '#e0aa72', '#8a5a3b', '#b57a4a', '#6e452a'],
  },
];

// Formation spots as fractions of the pitch (x from own goal, y across),
// for a team attacking to the right; mirrored for the team attacking left.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50 },
  { role: 'DF', x: 0.22, y: 0.28 },
  { role: 'DF', x: 0.22, y: 0.72 },
  { role: 'MF', x: 0.45, y: 0.38 },
  { role: 'MF', x: 0.45, y: 0.64 },
  { role: 'FW', x: 0.68, y: 0.50 },
];

export const PALETTE = {
  sky: '#2b1a3e',
  standDark: '#3a2358',
  standLight: '#54357c',
  pitchA: '#3f9e4d',
  pitchB: '#359145',
  line: 'rgba(255,255,255,0.92)',
  panel: '#1d1430',
  panelEdge: '#ffb35c',
  text: '#fff7ea',
  muted: '#cdbfd9',
  gold: '#ffc93c',
};

export const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
