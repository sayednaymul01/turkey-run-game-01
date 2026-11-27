// Turkey Run — the game itself: screens, scoring, the run loop.
// One clear job: own the state machine and wire config, turkey, farmer,
// world, renderer, audio and input together.
import { VIEW_W, VIEW_H, RUN_SPEED, START_HEARTS, MAX_HEARTS, FREEDOM_DISTANCE, STAGE_BONUS, stageFor } from './config.js';
import { mulberry32 } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import { createWorld } from './world.js';
import { createRenderer } from './render.js';
import { shotFromUrl, shotSeed, stageShot } from './shots.js';

export function createGame(canvas) {
  const audio = createAudio();
  const input = createInput(canvas);
  const renderer = createRenderer(canvas);
  let rng = mulberry32(7);

  const turkeyApi = createTurkey();
  const farmerApi = createFarmer();
  let worldApi = createWorld(rng);

  const state = {
    screen: 'title',
    score: 0,
    corn: 0,
    feathers: 0,
    hearts: START_HEARTS,
    maxHearts: MAX_HEARTS,
    distance: 0,
    time: 0,
    flash: 0,
    stage: stageFor(0),
    danger: 0,
    dashReady: true,
    turkey: turkeyApi.turkey,
    farmer: farmerApi.farmer,
    obstacles: [],
    knives: [],
    pickups: [],
    decor: [],
    best: 0,
  };

  let lastStageIndex = 0;
  let raf = 0;
  let lastTs = 0;

  function syncState() {
    state.distance = worldApi.world.distance;
    state.stage = stageFor(state.distance);
    state.obstacles = worldApi.world.obstacles;
    state.knives = worldApi.world.knives;
    state.pickups = worldApi.world.pickups;
    state.decor = worldApi.world.decor;
    state.danger = farmerApi.danger();
    state.dashReady = turkeyApi.turkey.dashCooldown <= 0;
  }

  function setScreen(screen) {
    state.screen = screen;
  }

  function startRun(seed) {
    rng = mulberry32(typeof seed === 'number' ? seed : Math.floor(Math.random() * 1e9));
    // A fresh world on the new seed, so every run lays out differently.
    worldApi = createWorld(rng);
    worldApi.reset();
    turkeyApi.reset();
    farmerApi.reset(turkeyApi.turkey.x);
    state.score = 0;
    state.corn = 0;
    state.feathers = 0;
    state.hearts = START_HEARTS;
    state.flash = 0;
    state.time = 0;
    lastStageIndex = 0;
    state.screen = 'playing';
    syncState();
    audio.startMusic();
    audio.gobble();
  }

  function loseHeart(reason) {
    state.hearts -= 1;
    state.flash = 0.6;
    turkeyApi.turkey.invulnerable = 1.6;
    turkeyApi.turkey.stumble = 0.9;
    audio.hurt();
    farmerApi.shout(audio);
    if (state.hearts <= 0) {
      state.hearts = 0;
      endRun(false, reason);
    }
  }

  function endRun(escaped, reason) {
    if (escaped) {
      state.score += STAGE_BONUS;
      state.screen = 'escaped';
      audio.escapedJingle();
    } else {
      state.screen = 'caught';
      audio.caughtJingle();
    }
    audio.stopMusic();
    if (state.score > state.best) state.best = state.score;
    void reason;
  }

  function forceCaught() {
    state.hearts = 0;
    endRun(false, 'shot');
  }

  function forceEscaped() {
    state.distance = FREEDOM_DISTANCE;
    worldApi.world.distance = FREEDOM_DISTANCE;
    syncState();
    endRun(true, 'shot');
  }

  // One fixed-timestep step. silent=true skips audio (screenshot staging).
  function step(dt, inp, silent) {
    if (state.screen !== 'playing') return;
    state.time += dt;
    if (state.flash > 0) state.flash -= dt;

    turkeyApi.update(dt, inp, silent ? null : audio);
    const speed = RUN_SPEED * state.stage.speed + turkeyApi.speedBoost();
    const hidden = worldApi.turkeyHidden(turkeyApi.turkey);
    const events = worldApi.update(dt, turkeyApi.turkey, speed);
    farmerApi.update(dt, turkeyApi.turkey, hidden, turkeyApi.turkey.stumble > 0);

    if (events.stumbled) loseHeart('obstacle');
    for (const c of events.collected) {
      state.score += c.score;
      if (c.kind === 'corn') {
        state.corn += 1;
        if (!silent) audio.corn();
      } else if (c.kind === 'feather') {
        state.feathers += 1;
        if (!silent) audio.feather();
      } else {
        state.hearts = Math.min(MAX_HEARTS, state.hearts + 1);
        if (!silent) audio.feather();
      }
    }
    if (events.passedObstacle) {
      state.score += 5;
      // Clearing an obstacle buys a little breathing room from the farmer.
      farmerApi.farmer.gap = Math.min(420, farmerApi.farmer.gap + 10);
    }

    const stageIdx = Math.min(2, Math.floor(state.distance / 400));
    if (stageIdx > lastStageIndex) {
      lastStageIndex = stageIdx;
      state.score += STAGE_BONUS;
      if (!silent) audio.gobble();
    }

    // Distance itself scores: every 10 m is a point.
    state.score += Math.floor(state.distance / 10) - Math.floor((state.distance - speed * dt / 28) / 10);
    syncState();

    if (farmerApi.catches()) {
      loseHeart('caught');
      if (state.screen === 'playing') farmerApi.reset(turkeyApi.turkey.x);
    }
    if (state.screen === 'playing' && state.distance >= FREEDOM_DISTANCE) {
      endRun(true, 'freedom');
    }
  }

  function clickIn(x, y, w, h) {
    return input.pointerX >= x && input.pointerX <= x + w && input.pointerY >= y && input.pointerY <= y + h;
  }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 1 / 60);
    lastTs = ts;

    if (input.mutePressed) {
      const muted = audio.toggleMute();
      if (!muted && state.screen === 'playing') audio.startMusic();
    }

    if (state.screen === 'title') {
      if (input.startPressed || input.pointerClicked) {
        audio.unlock();
        startRun();
      }
    } else if (state.screen === 'playing') {
      if (input.pausePressed) {
        state.screen = 'paused';
        audio.stopMusic();
      } else {
        step(dt, input, false);
      }
    } else if (state.screen === 'paused') {
      if (input.pausePressed || input.pointerClicked) {
        state.screen = 'playing';
        audio.startMusic();
      }
    } else if (state.screen === 'caught' || state.screen === 'escaped') {
      if (input.restartPressed || input.pointerClicked) startRun();
    }

    renderer.render(state, state.time);
    input.endFrame();
  }

  function boot() {
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    turkeyApi.reset();
    farmerApi.reset(turkeyApi.turkey.x);
    worldApi.reset();
    syncState();
    const shot = shotFromUrl();
    if (shot) {
      stageShot({ startRun, setScreen, step, state, forceCaught, forceEscaped }, shot, shotSeed());
      syncState();
      renderer.render(state, state.time);
      window.__shotReady = true;
      window.__game = { state, startRun, setScreen };
      return;
    }
    window.__game = { state, startRun, setScreen, step, forceCaught, forceEscaped };
    lastTs = 0;
    raf = requestAnimationFrame(frame);
  }

  return { state, boot, startRun, setScreen, step, forceCaught, forceEscaped };
}
