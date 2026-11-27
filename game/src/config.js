// Turkey Run — game tuning and stage table.
// One clear job: every number the game balances on lives here, so tuning
// never hides inside the loop or the renderer.
export const GAME_TITLE = 'TURKEY RUN';
export const GAME_SUBTITLE = 'The Great Thanksgiving Escape';
export const HERO_NAME = 'Giblet';
export const FARMER_NAME = 'Farmer Bram';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const GRAVITY = 2600;
export const RUN_SPEED = 340;
export const JUMP_VELOCITY = 980;
export const DOUBLE_JUMP_VELOCITY = 820;
export const DASH_SPEED = 720;
export const DASH_TIME = 0.22;
export const DASH_COOLDOWN = 1.6;

export const START_HEARTS = 3;
export const MAX_HEARTS = 3;
export const FREEDOM_DISTANCE = 1200;
export const CORN_SCORE = 10;
export const FEATHER_SCORE = 50;
export const PIE_SCORE = 25;
export const STAGE_BONUS = 250;

// How far behind the turkey the farmer starts, in pixels. He closes the
// gap whenever the turkey stumbles; a full catch costs a heart.
export const FARMER_START_GAP = 180;
export const FARMER_CATCH_GAP = 46;
export const FARMER_MAX_GAP = 420;

// Stages: farmyard at dawn, the barn yard at dusk, then the kitchen at
// night. Each stage raises speed, spawns more knives and shortens the
// safe gaps between obstacles.
export const STAGES = [
  {
    name: 'Stage 1 — The Farmyard',
    from: 0,
    to: 400,
    skyTop: '#ffd9a0',
    skyBottom: '#fff3d6',
    ground: '#8a6b3f',
    grass: '#7fae4e',
    speed: 1.0,
    knifeRate: 0.0,
    obstacleGap: [300, 460],
    blurb: 'Dawn. Slip past the fences and grab the corn.',
  },
  {
    name: 'Stage 2 — The Barn Yard',
    from: 400,
    to: 800,
    skyTop: '#f7a35c',
    skyBottom: '#ffe3b3',
    ground: '#7a5a34',
    grass: '#6d9a44',
    speed: 1.12,
    knifeRate: 0.35,
    obstacleGap: [260, 400],
    blurb: 'Dusk. Hay bales, pumpkins — and the first knives.',
  },
  {
    name: 'Stage 3 — The Kitchen Dash',
    from: 800,
    to: 1200,
    skyTop: '#3d3a6e',
    skyBottom: '#c96f4a',
    ground: '#5d4030',
    grass: '#546e3f',
    speed: 1.26,
    knifeRate: 0.7,
    obstacleGap: [230, 360],
    blurb: 'Night. Past the oven, past the carving knife — run!',
  },
];

export function stageFor(distance) {
  for (const s of STAGES) if (distance < s.to) return s;
  return STAGES[STAGES.length - 1];
}

export function stageIndexFor(distance) {
  for (let i = 0; i < STAGES.length; i++) if (distance < STAGES[i].to) return i;
  return STAGES.length - 1;
}
