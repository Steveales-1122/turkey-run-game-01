// Turkey Dash — Thanksgiving Escape: tuning constants.
// One clear job: every number the game balances on lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const TURKEY_X = 300;
export const GRAVITY = 2600;
export const JUMP_VY = -1020;
export const BASE_SPEED = 380;
export const MAX_SPEED = 740;
export const SPEED_PER_METER = 0.55;
export const ESCAPE_DISTANCE_M = 1400;
export const PX_PER_METER = 50;
export const MAX_LIVES = 3;
export const FARMER_START_GAP = 170;
export const FARMER_CATCH_GAP = 30;
export const HIT_FARMER_GAIN = 50;
export const DASH_TIME = 0.55;
export const DASH_COOLDOWN = 3;
export const DASH_MULT = 1.6;
export const COMBO_WINDOW = 4;
export const COMBO_CAP = 12;

// Three zones the run crosses as the turkey flees the farm.
export const ZONES = [
  { name: 'FARMYARD', from: 0, skyTop: '#ffd98e', skyBot: '#fff3cf', hill: '#8fae5a', hillFar: '#b5c98a', ground: '#c98f4e', groundTop: '#e0aa63' },
  { name: 'CORNFIELD', from: 400, skyTop: '#ffb35c', skyBot: '#ffe9b0', hill: '#7d9c46', hillFar: '#a8bd74', ground: '#b5772f', groundTop: '#d99a4a' },
  { name: 'FOREST EDGE', from: 900, skyTop: '#ff9a5c', skyBot: '#ffd9a0', hill: '#4f7d43', hillFar: '#7ba365', ground: '#8a5a28', groundTop: '#b3813f' },
];

// Obstacle kinds. jump: clear it by jumping; slide: clear it by sliding under.
export const OBSTACLES = {
  fence:    { w: 46,  h: 74,  kind: 'jump',  score: 20 },
  haybale:  { w: 96,  h: 62,  kind: 'jump',  score: 20 },
  oven:     { w: 92,  h: 128, kind: 'jump',  score: 40 },
  scarecrow:{ w: 40,  h: 132, kind: 'jump',  score: 40 },
  knife:    { w: 34,  h: 150, kind: 'slide', score: 40 },
  puddle:   { w: 130, h: 18,  kind: 'either', score: 10 },
};

// Pickups: corn scores, goldcorn shields, feather dashes, pie heals.
export const PICKUPS = {
  corn:     { r: 16, score: 50 },
  goldcorn: { r: 18, score: 150 },
  feather:  { r: 18, score: 100 },
  pie:      { r: 20, score: 200 },
};

export function zoneFor(distanceM) {
  let z = ZONES[0];
  for (const cand of ZONES) if (distanceM >= cand.from) z = cand;
  return z;
}

export function speedFor(distanceM) {
  return Math.min(MAX_SPEED, BASE_SPEED + distanceM * SPEED_PER_METER);
}
