// Turkey Run — Giblet the turkey: physics, jumping, ducking, dashing.
// One clear job: how the player moves and what state the turkey is in.
import { GRAVITY, GROUND_Y, JUMP_VELOCITY, DOUBLE_JUMP_VELOCITY, DASH_SPEED, DASH_TIME, DASH_COOLDOWN } from './config.js';

export function createTurkey() {
  const turkey = {
    x: 220,
    y: GROUND_Y - 64,
    w: 74,
    h: 64,
    vy: 0,
    grounded: true,
    jumpsUsed: 0,
    ducking: false,
    dashing: false,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerable: 0,
    stumble: 0,
    runCycle: 0,
    facing: 1,
  };

  function reset() {
    turkey.y = GROUND_Y - 64;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.jumpsUsed = 0;
    turkey.ducking = false;
    turkey.dashing = false;
    turkey.dashTimer = 0;
    turkey.dashCooldown = 0;
    turkey.invulnerable = 0;
    turkey.stumble = 0;
    turkey.runCycle = 0;
  }

  function tryJump(audio) {
    if (turkey.grounded || turkey.jumpsUsed < 2) {
      const first = turkey.grounded;
      turkey.vy = first ? -JUMP_VELOCITY : -DOUBLE_JUMP_VELOCITY;
      turkey.grounded = false;
      turkey.jumpsUsed = first ? 1 : 2;
      turkey.ducking = false;
      if (audio) audio.jump();
      return true;
    }
    return false;
  }

  function tryDash(audio) {
    if (turkey.dashCooldown <= 0 && !turkey.dashing) {
      turkey.dashing = true;
      turkey.dashTimer = DASH_TIME;
      turkey.dashCooldown = DASH_COOLDOWN;
      if (audio) audio.dash();
      return true;
    }
    return false;
  }

  function update(dt, input, audio) {
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.stumble > 0) turkey.stumble -= dt;
    if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;

    if (input.jumpPressed) tryJump(audio);
    if (input.dashPressed) tryDash(audio);
    turkey.ducking = turkey.grounded && input.duckHeld && !turkey.dashing;

    if (turkey.dashing) {
      turkey.dashTimer -= dt;
      if (turkey.dashTimer <= 0) turkey.dashing = false;
    }

    turkey.vy += GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - turkey.h) {
      turkey.y = GROUND_Y - turkey.h;
      turkey.vy = 0;
      turkey.grounded = true;
      turkey.jumpsUsed = 0;
    } else {
      turkey.grounded = false;
    }
    turkey.runCycle += dt * (turkey.grounded ? 14 : 4);
  }

  // The turkey's hit box shrinks while ducking — that is how it slips
  // under a flying carving knife or hides behind a hay bale.
  function hitBox() {
    if (turkey.ducking) return { x: turkey.x + 6, y: turkey.y + 30, w: turkey.w - 8, h: turkey.h - 30 };
    if (!turkey.grounded) return { x: turkey.x + 10, y: turkey.y + 4, w: turkey.w - 20, h: turkey.h - 8 };
    return { x: turkey.x + 8, y: turkey.y + 4, w: turkey.w - 16, h: turkey.h - 4 };
  }

  function speedBoost() {
    return turkey.dashing ? DASH_SPEED : 0;
  }

  return { turkey, reset, tryJump, tryDash, update, hitBox, speedBoost };
}
