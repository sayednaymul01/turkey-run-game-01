// Turkey Run — Farmer Bram, the chaser.
// One clear job: the farmer's pursuit. He runs behind the turkey, closes
// in when the turkey stumbles, searches when the turkey hides, and corners
// it when the gap shuts completely.
import { FARMER_START_GAP, FARMER_CATCH_GAP, FARMER_MAX_GAP, GROUND_Y } from './config.js';

export function createFarmer() {
  const farmer = {
    gap: FARMER_START_GAP,
    x: 0,
    y: GROUND_Y - 96,
    w: 62,
    h: 96,
    runCycle: 0,
    searching: false,
    searchTimer: 0,
    shoutTimer: 0,
    caughtFlash: 0,
  };

  function reset(turkeyX) {
    farmer.gap = FARMER_START_GAP;
    farmer.x = turkeyX - farmer.gap;
    farmer.searching = false;
    farmer.searchTimer = 0;
    farmer.shoutTimer = 0;
    farmer.caughtFlash = 0;
  }

  // dt seconds pass. turkeyStumbled nudges him closer; turkeyHidden
  // (ducking behind a hay bale) makes him slow down and search.
  function update(dt, turkey, turkeyHidden, turkeyStumbled) {
    farmer.runCycle += dt * 11;
    if (farmer.caughtFlash > 0) farmer.caughtFlash -= dt;
    if (farmer.shoutTimer > 0) farmer.shoutTimer -= dt;

    // Drift is the gap's change per second: negative means the farmer
    // gains on the turkey. He gains slowly on his own, much faster when
    // the turkey stumbles, and falls back when the turkey hides or dashes.
    let drift = -6;
    if (turkeyStumbled) drift -= 70;
    if (turkeyHidden) {
      drift = 50;
      farmer.searching = true;
      farmer.searchTimer = 1.4;
    } else if (farmer.searchTimer > 0) {
      farmer.searchTimer -= dt;
      drift = -4;
      if (farmer.searchTimer <= 0) farmer.searching = false;
    }
    if (turkey.dashing) drift += 260;
    // The farmer never drifts further than his starting gap: the chase
    // always stays tense, and a dash is what buys real distance.
    farmer.gap = Math.max(FARMER_CATCH_GAP - 4, Math.min(FARMER_MAX_GAP, farmer.gap + drift * dt));
    farmer.x = turkey.x - farmer.gap;
  }

  function shout(audio) {
    if (farmer.shoutTimer <= 0) {
      farmer.shoutTimer = 2.2;
      if (audio) audio.alarm();
      return true;
    }
    return false;
  }

  function catches() {
    return farmer.gap <= FARMER_CATCH_GAP;
  }

  // Danger 0..1: how close the farmer is to catching the turkey.
  function danger() {
    const span = FARMER_MAX_GAP - FARMER_CATCH_GAP;
    return Math.max(0, Math.min(1, 1 - (farmer.gap - FARMER_CATCH_GAP) / span));
  }

  return { farmer, reset, update, shout, catches, danger };
}
