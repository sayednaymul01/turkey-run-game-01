// Turkey Run — deterministic screenshot scenes.
// One clear job: given ?shot=title|play|caught|escaped, stage the game in
// that state (seeded, no real-time waiting) and signal window.__shotReady.
// Real play never uses this file's staging; it only reads the query.
import { mulberry32 } from './random.js';

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function shotSeed() {
  const params = new URLSearchParams(window.location.search);
  const raw = parseInt(params.get('seed') || '7', 10);
  return Number.isFinite(raw) ? raw : 7;
}

// Stage a scene for a screenshot. Returns the screen to show.
export function stageShot(game, shot, seed) {
  const rng = mulberry32(seed);
  game.startRun(seed);
  if (shot === 'title') {
    game.setScreen('title');
    return;
  }
  // Fast-forward the run: simulate play with a scripted turkey so the
  // play shot shows obstacles, corn, the farmer and a live HUD.
  const steps = shot === 'play' ? 380 : 260;
  for (let i = 0; i < steps; i++) {
    const fakeInput = {
      jumpPressed: i % 97 === 0,
      duckHeld: i % 131 < 18,
      dashPressed: i === 300,
      pausePressed: false,
      restartPressed: false,
      mutePressed: false,
      startPressed: false,
      pointerClicked: false,
      pointerDown: false,
      pointerX: 0,
      pointerY: 0,
      endFrame() {},
    };
    game.step(1 / 60, fakeInput, true);
    if (game.state.screen !== 'playing') break;
  }
  if (shot === 'caught') {
    game.forceCaught();
  } else if (shot === 'escaped') {
    game.forceEscaped();
  }
  // Keep the seeded decor stable for the shot.
  void rng;
}
