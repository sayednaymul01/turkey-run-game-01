// Turkey Run — all sound is synthesized with WebAudio, no audio files.
// One clear job: gobbles, jumps, pickups, alarms and jingles.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch (e) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + (when || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function gobble() {
    // Three quick descending clucks: the turkey's signature sound.
    tone(520, 0.09, 'square', 0.10, 0, 380);
    tone(520, 0.09, 'square', 0.10, 0.11, 360);
    tone(430, 0.14, 'square', 0.12, 0.22, 300);
  }

  function jump() {
    tone(300, 0.16, 'sine', 0.14, 0, 640);
  }

  function dash() {
    tone(900, 0.12, 'sawtooth', 0.07, 0, 320);
  }

  function corn() {
    tone(880, 0.09, 'triangle', 0.16, 0, 0);
    tone(1318, 0.14, 'triangle', 0.16, 0.07, 0);
  }

  function feather() {
    tone(660, 0.1, 'triangle', 0.16, 0, 0);
    tone(880, 0.1, 'triangle', 0.16, 0.09, 0);
    tone(1320, 0.18, 'triangle', 0.16, 0.18, 0);
  }

  function hurt() {
    tone(220, 0.25, 'sawtooth', 0.16, 0, 90);
    gobble();
  }

  function alarm() {
    tone(740, 0.12, 'square', 0.09, 0, 0);
    tone(740, 0.12, 'square', 0.09, 0.16, 0);
  }

  function escapedJingle() {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.16, i * 0.16, 0));
  }

  function caughtJingle() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => tone(n, 0.3, 'sawtooth', 0.1, i * 0.22, 0));
  }

  // A light plucky loop: two bars that keep the run feeling jaunty.
  const MELODY = [523, 0, 659, 784, 0, 659, 587, 0, 523, 0, 392, 440];
  function startMusic() {
    if (musicTimer || muted) return;
    ensure();
    musicTimer = setInterval(() => {
      if (muted) return;
      const n = MELODY[musicStep % MELODY.length];
      musicStep++;
      if (n) tone(n, 0.16, 'triangle', 0.045, 0, 0);
    }, 170);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function toggleMute() {
    muted = !muted;
    if (muted) stopMusic();
    return muted;
  }

  return {
    unlock: ensure,
    gobble,
    jump,
    dash,
    corn,
    feather,
    hurt,
    alarm,
    escapedJingle,
    caughtJingle,
    startMusic,
    stopMusic,
    toggleMute,
    isMuted: () => muted,
  };
}
