// Turkey Run — the world ahead: obstacles, corn, feathers and pies.
// One clear job: spawn the farmyard and kitchen hazards, move them, and
// decide what the turkey hits or collects.
import { GROUND_Y, VIEW_W, CORN_SCORE, FEATHER_SCORE, PIE_SCORE, stageFor, stageIndexFor } from './config.js';
import { pick, range, chance } from './random.js';

const OBSTACLE_KINDS = ['fence', 'haybale', 'pumpkin', 'oven', 'knife', 'rollingpin'];

export function createWorld(rng) {
  const world = {
    distance: 0,
    speed: 0,
    obstacles: [],
    pickups: [],
    knives: [],
    nextSpawnX: 900,
    haystacks: [],
    decor: [],
    spawnedCount: 0,
  };

  function reset() {
    world.distance = 0;
    world.speed = 0;
    world.obstacles = [];
    world.pickups = [];
    world.knives = [];
    world.nextSpawnX = 900;
    world.haystacks = [];
    world.decor = [];
    world.spawnedCount = 0;
    for (let i = 0; i < 14; i++) {
      world.decor.push({ x: i * 180 + rng() * 90, kind: pick(rng, ['tree', 'bush', 'fencepost', 'flower']) });
    }
  }

  function obstacleSize(kind) {
    if (kind === 'fence') return { w: 46, h: 58 };
    if (kind === 'haybale') return { w: 84, h: 64 };
    if (kind === 'pumpkin') return { w: 56, h: 44 };
    if (kind === 'oven') return { w: 96, h: 110 };
    if (kind === 'rollingpin') return { w: 70, h: 26 };
    return { w: 40, h: 60 };
  }

  function spawnObstacle(x, stageIdx) {
    let pool = ['fence', 'haybale', 'pumpkin'];
    if (stageIdx >= 1) pool = ['fence', 'haybale', 'pumpkin', 'rollingpin'];
    if (stageIdx >= 2) pool = ['fence', 'haybale', 'oven', 'rollingpin', 'pumpkin'];
    const kind = pick(rng, pool);
    const size = obstacleSize(kind);
    const y = kind === 'rollingpin' ? GROUND_Y - 130 : GROUND_Y - size.h;
    world.obstacles.push({ kind, x, y, w: size.w, h: size.h, hit: false, passed: false });
    if (kind === 'haybale' && chance(rng, 0.6)) {
      world.haystacks.push({ x, y: GROUND_Y - 64, w: 84, h: 64 });
    }
    world.spawnedCount++;
  }

  function spawnPickup(x, kind) {
    const y = kind === 'corn' ? GROUND_Y - 110 - rng() * 90 : GROUND_Y - 150 - rng() * 80;
    world.pickups.push({ kind, x, y, w: 34, h: 34, taken: false, bob: rng() * 6 });
  }

  function spawnKnife(x) {
    world.knives.push({ x, y: -30, vy: 520 + rng() * 220, w: 18, h: 64, rot: 0.3 + rng() * 0.4, landed: false });
  }

  function spawnAhead(stage) {
    const stageIdx = stageIndexFor(world.distance);
    const gap = range(rng, stage.obstacleGap[0], stage.obstacleGap[1]);
    const x = world.nextSpawnX;
    spawnObstacle(x, stageIdx);
    if (chance(rng, 0.75)) {
      const n = 1 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) spawnPickup(x + 90 + i * 52, 'corn');
    }
    if (chance(rng, 0.16)) spawnPickup(x + 60, 'feather');
    if (chance(rng, 0.12)) spawnPickup(x + 140, 'pie');
    if (stage.knifeRate > 0 && chance(rng, stage.knifeRate)) spawnKnife(x + range(rng, 0, 200));
    world.nextSpawnX = x + gap + obstacleSize('fence').w;
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // The turkey's hit box: smaller while ducking, so it can slip under a
  // rolling pin or hide behind a hay bale.
  function hitBoxOf(turkey) {
    if (typeof turkey.hitBox === 'function') return turkey.hitBox();
    if (turkey.ducking) return { x: turkey.x + 6, y: turkey.y + 30, w: turkey.w - 8, h: turkey.h - 30 };
    if (!turkey.grounded) return { x: turkey.x + 10, y: turkey.y + 4, w: turkey.w - 20, h: turkey.h - 8 };
    return { x: turkey.x + 8, y: turkey.y + 4, w: turkey.w - 16, h: turkey.h - 4 };
  }

  // Advance the world one frame. Returns events for the main loop:
  // { stumbled, collected: [{kind, score}], passedObstacle, knifeLanded }
  function update(dt, turkey, speed) {
    const events = { stumbled: false, collected: [], passedObstacle: false };
    const stage = stageFor(world.distance);
    world.speed = speed;
    world.distance += (speed * dt) / 28;

    const move = speed * dt;
    world.nextSpawnX -= move;
    for (const o of world.obstacles) o.x -= move;
    for (const p of world.pickups) p.x -= move;
    for (const h of world.haystacks) h.x -= move;
    for (const d of world.decor) {
      d.x -= move * 0.35;
      if (d.x < -120) {
        d.x = VIEW_W + range(rng, 0, 200);
        d.kind = pick(rng, ['tree', 'bush', 'fencepost', 'flower']);
      }
    }
    for (const k of world.knives) {
      k.y += k.vy * dt;
      k.x -= move * 0.6;
      k.rot += dt * 2;
      if (k.y >= GROUND_Y - k.h && !k.landed) {
        k.landed = true;
        k.y = GROUND_Y - k.h;
      }
    }

    while (world.nextSpawnX < VIEW_W + 400) spawnAhead(stage);

    const tb = hitBoxOf(turkey);
    for (const o of world.obstacles) {
      if (o.x + o.w < -80) continue;
      if (!o.passed && o.x + o.w < turkey.x) {
        o.passed = true;
        events.passedObstacle = true;
      }
      if (!o.hit && turkey.invulnerable <= 0 && rectsOverlap(tb, o)) {
        // A ducked turkey slips under a rolling pin; anything else hurts.
        if (o.kind === 'rollingpin' && turkey.ducking) continue;
        o.hit = true;
        events.stumbled = true;
      }
    }
    for (const k of world.knives) {
      if (!k.landed) continue;
      if (turkey.invulnerable <= 0 && rectsOverlap(tb, { x: k.x, y: k.y, w: k.w, h: k.h })) {
        k.landed = false;
        k.y = 9999;
        events.stumbled = true;
      }
    }
    for (const p of world.pickups) {
      if (p.taken || p.x < -60) continue;
      if (rectsOverlap(tb, p)) {
        p.taken = true;
        const score = p.kind === 'corn' ? CORN_SCORE : p.kind === 'feather' ? FEATHER_SCORE : PIE_SCORE;
        events.collected.push({ kind: p.kind, score });
      }
    }

    world.obstacles = world.obstacles.filter((o) => o.x + o.w > -100);
    world.pickups = world.pickups.filter((p) => !p.taken && p.x > -80);
    world.knives = world.knives.filter((k) => k.y < 900 && k.x > -100);
    world.haystacks = world.haystacks.filter((h) => h.x + h.w > -100);
    return events;
  }

  // Is the turkey currently hidden behind a haystack (ducking counts)?
  function turkeyHidden(turkey) {
    if (!turkey.ducking) return false;
    const tb = hitBoxOf(turkey);
    return world.haystacks.some((h) => rectsOverlap(tb, h));
  }

  return { world, reset, update, turkeyHidden, rectsOverlap, OBSTACLE_KINDS };
}
