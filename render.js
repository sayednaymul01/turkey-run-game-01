// Turkey Run — every pixel the player sees, drawn with canvas shapes.
// One clear job: draw the turkey, the farmer, the farm, the kitchen, the
// HUD and every screen. No image files, no borrowed art.
import { VIEW_W, VIEW_H, GROUND_Y, stageFor, FREEDOM_DISTANCE } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function circle(x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawBackground(stage, distance, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, stage.skyTop);
    grad.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Sun or moon, drifting with the run.
    const sunX = 1050 - (distance % 400);
    if (stage.name.includes('Kitchen')) {
      circle(sunX, 110, 42, '#f5e6c8');
      circle(sunX - 14, 100, 36, stage.skyTop);
    } else {
      circle(sunX, 100, 46, '#ffdf6b');
      circle(sunX, 100, 60, 'rgba(255, 223, 107, 0.25)');
    }
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 340 - distance * 0.6) % (VIEW_W + 200) + VIEW_W + 200) % (VIEW_W + 200) - 100;
      const cy = 70 + i * 42;
      circle(cx, cy, 26, 'rgba(255,255,255,0.85)');
      circle(cx + 26, cy + 6, 20, 'rgba(255,255,255,0.85)');
      circle(cx - 26, cy + 8, 18, 'rgba(255,255,255,0.85)');
    }
    // Distant hills and the farmhouse roofline.
    ctx.fillStyle = 'rgba(120, 90, 60, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(300, 430, 640, 510);
    ctx.quadraticCurveTo(950, 570, VIEW_W, 480);
    ctx.lineTo(VIEW_W, 620);
    ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround(stage, distance, decor) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, GROUND_Y, VIEW_W, 14);
    // Scrolling dirt dashes.
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    for (let i = 0; i < 20; i++) {
      const x = ((i * 97 - distance * 28) % (VIEW_W + 100) + VIEW_W + 100) % (VIEW_W + 100) - 50;
      ctx.fillRect(x, GROUND_Y + 34 + (i % 3) * 26, 34, 6);
    }
    // Background decor: trees, bushes, fence posts, flowers.
    for (const d of decor) {
      if (d.kind === 'tree') {
        ctx.fillStyle = '#6b4a2a';
        ctx.fillRect(d.x + 12, 500, 10, 100);
        circle(d.x + 17, 480, 34, '#4e7d32');
        circle(d.x - 8, 500, 22, '#5d8f3a');
        circle(d.x + 42, 500, 22, '#5d8f3a');
      } else if (d.kind === 'bush') {
        circle(d.x + 20, 585, 22, '#5d8f3a');
        circle(d.x + 44, 590, 16, '#6da344');
      } else if (d.kind === 'fencepost') {
        ctx.fillStyle = '#8a6b3f';
        ctx.fillRect(d.x, 540, 8, 60);
        ctx.fillRect(d.x - 20, 552, 48, 6);
      } else {
        circle(d.x + 20, 585, 5, '#e86a92');
        circle(d.x + 34, 592, 5, '#f2c14e');
      }
    }
  }

  function drawTurkey(t, time) {
    const blink = t.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.45;
    const bob = t.grounded ? Math.sin(t.runCycle) * 3 : 0;
    const x = t.x;
    const y = t.y + bob;
    const duck = t.ducking;
    const bodyR = duck ? 26 : 32;
    const bodyY = duck ? y + 34 : y + 30;
    // Tail feathers: a brown fan behind the body.
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(x + 8, bodyY - 6);
      ctx.rotate(i * 0.42);
      ctx.beginPath();
      ctx.ellipse(-26, -14, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#c98a3d';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(x + 8, bodyY - 6);
      ctx.rotate(i * 0.42);
      ctx.beginPath();
      ctx.ellipse(-24, -14, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#a06828';
    ctx.beginPath();
    ctx.ellipse(x + 34, bodyY, 34, bodyR, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a3d';
    ctx.beginPath();
    ctx.ellipse(x + 38, bodyY + 8, 24, bodyR - 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs, running. Airborne feet tuck under the body; grounded feet
    // plant on the ground.
    ctx.strokeStyle = '#e8a33d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const legSwing = t.grounded ? Math.sin(t.runCycle) * 12 : 8;
    const feetY = t.grounded ? GROUND_Y : y + 64;
    ctx.beginPath();
    ctx.moveTo(x + 26, bodyY + bodyR - 6);
    ctx.lineTo(x + 26 + legSwing, feetY);
    ctx.moveTo(x + 44, bodyY + bodyR - 6);
    ctx.lineTo(x + 44 - legSwing, feetY);
    ctx.stroke();
    // Head and beak.
    const headX = x + 58;
    const headY = duck ? y + 22 : y + 2;
    circle(headX, headY, 15, '#a06828');
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath();
    ctx.moveTo(headX + 10, headY - 2);
    ctx.lineTo(headX + 26, headY + 3);
    ctx.lineTo(headX + 10, headY + 8);
    ctx.closePath();
    ctx.fill();
    // Wattle and snood.
    ctx.fillStyle = '#d9382b';
    circle(headX + 14, headY + 10, 5, '#d9382b');
    ctx.beginPath();
    ctx.moveTo(headX + 8, headY - 12);
    ctx.lineTo(headX + 12, headY - 2);
    ctx.lineTo(headX + 4, headY - 2);
    ctx.closePath();
    ctx.fill();
    // Eye: wide and worried.
    circle(headX + 4, headY - 4, 4, '#ffffff');
    circle(headX + 5, headY - 4, 2, '#1c1c1c');
    // Wing.
    ctx.fillStyle = '#7c4f1e';
    ctx.beginPath();
    ctx.ellipse(x + 30, bodyY - 2, 20, 12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    if (t.dashing) {
      ctx.strokeStyle = 'rgba(255, 220, 120, 0.8)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x - 10 - i * 18, bodyY - 10 + i * 10);
        ctx.lineTo(x - 34 - i * 18, bodyY - 10 + i * 10);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawFarmer(f, time) {
    const x = f.x;
    const y = f.y;
    const swing = Math.sin(f.runCycle) * 10;
    // Legs.
    ctx.strokeStyle = '#3a3a5e';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 62);
    ctx.lineTo(x + 22 + swing, GROUND_Y);
    ctx.moveTo(x + 40, y + 62);
    ctx.lineTo(x + 40 - swing, GROUND_Y);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = '#d94f30';
    rr(x + 8, y + 22, 46, 42, 8);
    ctx.fill();
    ctx.fillStyle = '#3a5a8a';
    ctx.fillRect(x + 14, y + 40, 34, 26);
    ctx.fillStyle = '#d94f30';
    ctx.fillRect(x + 14, y + 40, 6, 26);
    ctx.fillRect(x + 42, y + 40, 6, 26);
    // Arms reaching forward, one holding a net.
    ctx.strokeStyle = '#d94f30';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 48, y + 30);
    ctx.lineTo(x + 66, y + 44);
    ctx.moveTo(x + 12, y + 30);
    ctx.lineTo(x + 2, y + 46);
    ctx.stroke();
    ctx.strokeStyle = '#8a6b3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 74, y + 40, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 62, y + 48);
    ctx.lineTo(x + 52, y + 58);
    ctx.stroke();
    // Head, hat and moustache.
    circle(x + 31, y + 10, 15, '#f2c09a');
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(x + 12, y - 6, 38, 8);
    ctx.fillRect(x + 18, y - 20, 26, 16);
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(x + 14, y + 14, 34, 6);
    circle(x + 26, y + 8, 2, '#1c1c1c');
    circle(x + 38, y + 8, 2, '#1c1c1c');
    if (f.searching) {
      ctx.fillStyle = '#1c1c1c';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('?', x + 52, y - 22);
    }
  }

  function drawObstacles(obstacles, knives, pickups, time) {
    for (const o of obstacles) {
      if (o.kind === 'fence') {
        ctx.fillStyle = '#8a6b3f';
        ctx.fillRect(o.x, o.y + 6, 6, o.h - 6);
        ctx.fillRect(o.x + o.w - 6, o.y + 6, 6, o.h - 6);
        ctx.fillRect(o.x, o.y + 12, o.w, 8);
        ctx.fillRect(o.x, o.y + 32, o.w, 8);
      } else if (o.kind === 'haybale') {
        ctx.fillStyle = '#d9a441';
        rr(o.x, o.y, o.w, o.h, 14);
        ctx.fill();
        ctx.strokeStyle = '#a87c1e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(o.x + 10, o.y + 12);
        ctx.lineTo(o.x + o.w - 10, o.y + 12);
        ctx.moveTo(o.x + 10, o.y + o.h - 12);
        ctx.lineTo(o.x + o.w - 10, o.y + o.h - 12);
        ctx.stroke();
      } else if (o.kind === 'pumpkin') {
        ctx.fillStyle = '#e8701e';
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b34d0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(o.x + o.w / 2, o.y + 4);
        ctx.lineTo(o.x + o.w / 2, o.y + o.h - 4);
        ctx.stroke();
        ctx.fillStyle = '#4e7d32';
        ctx.fillRect(o.x + o.w / 2 - 3, o.y - 6, 6, 10);
      } else if (o.kind === 'oven') {
        ctx.fillStyle = '#4a4a52';
        rr(o.x, o.y, o.w, o.h, 8);
        ctx.fill();
        ctx.fillStyle = '#ff9d45';
        rr(o.x + 12, o.y + 16, o.w - 24, 40, 6);
        ctx.fill();
        ctx.fillStyle = '#1c1c1c';
        ctx.fillRect(o.x + 12, o.y + 66, o.w - 24, 6);
        circle(o.x + 22, o.y + 88, 5, '#f2c14e');
        circle(o.x + 44, o.y + 88, 5, '#f2c14e');
        // Heat shimmer lines above the oven.
        ctx.strokeStyle = 'rgba(255, 157, 69, 0.7)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(o.x + 20 + i * 28, o.y - 6);
          ctx.quadraticCurveTo(o.x + 26 + i * 28, o.y - 16, o.x + 20 + i * 28, o.y - 26);
          ctx.stroke();
        }
      } else if (o.kind === 'rollingpin') {
        ctx.fillStyle = '#c9a06a';
        ctx.save();
        ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
        ctx.rotate(Math.sin(time * 6 + o.x) * 0.2);
        rr(-o.w / 2, -o.h / 2, o.w, o.h, 12);
        ctx.fill();
        ctx.restore();
      }
    }
    for (const k of knives) {
      ctx.save();
      ctx.translate(k.x + k.w / 2, k.y + k.h / 2);
      ctx.rotate(k.rot);
      ctx.fillStyle = '#c8ccd4';
      ctx.beginPath();
      ctx.moveTo(-6, -30);
      ctx.lineTo(6, -30);
      ctx.lineTo(2, 8);
      ctx.lineTo(-2, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(-5, 8, 10, 18);
      ctx.restore();
      if (!k.landed) {
        ctx.strokeStyle = 'rgba(200, 40, 40, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(k.x + k.w / 2, k.y - 14);
        ctx.lineTo(k.x + k.w / 2, GROUND_Y);
        ctx.stroke();
      }
    }
    for (const p of pickups) {
      const bobY = p.y + Math.sin(time * 4 + p.bob) * 4;
      if (p.kind === 'corn') {
        ctx.fillStyle = '#f2c14e';
        ctx.beginPath();
        ctx.ellipse(p.x + 17, bobY + 17, 12, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7fae4e';
        ctx.beginPath();
        ctx.moveTo(p.x + 8, bobY + 28);
        ctx.lineTo(p.x + 17, bobY + 34);
        ctx.lineTo(p.x + 26, bobY + 28);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'feather') {
        ctx.fillStyle = '#e8e0f0';
        ctx.beginPath();
        ctx.ellipse(p.x + 17, bobY + 17, 9, 16, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c98a3d';
        ctx.beginPath();
        ctx.ellipse(p.x + 17, bobY + 17, 4, 12, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#e86a92';
        ctx.beginPath();
        ctx.moveTo(p.x + 4, bobY + 12);
        ctx.lineTo(p.x + 30, bobY + 12);
        ctx.lineTo(p.x + 24, bobY + 30);
        ctx.lineTo(p.x + 10, bobY + 30);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff3d6';
        ctx.fillRect(p.x + 8, bobY + 16, 18, 4);
      }
    }
  }

  function drawFreedomGate(distance) {
    // The gate appears as the turkey nears 1200 m: a wooden arch with a
    // "FREEDOM" banner and open fields beyond it.
    const remaining = FREEDOM_DISTANCE - distance;
    if (remaining > 120) return;
    const x = VIEW_W - 160 + Math.max(0, remaining) * 4;
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(x, 420, 14, 180);
    ctx.fillRect(x + 130, 420, 14, 180);
    ctx.fillStyle = '#7fae4e';
    ctx.fillRect(x - 10, 400, 164, 26);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM', x + 72, 420);
    ctx.textAlign = 'left';
  }

  function drawHud(state) {
    // Top bar: score, distance, corn, hearts, stage and farmer danger.
    ctx.fillStyle = 'rgba(28, 20, 12, 0.72)';
    rr(12, 12, 560, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + state.score, 28, 40);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(Math.floor(state.distance) + ' m / ' + FREEDOM_DISTANCE + ' m', 28, 66);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('🌽 ' + state.corn, 300, 40);
    // Hearts.
    for (let i = 0; i < state.maxHearts; i++) {
      const hx = 300 + i * 34;
      const hy = 56;
      ctx.fillStyle = i < state.hearts ? '#e8452c' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(hx, hy, 9, 0, Math.PI * 2);
      ctx.arc(hx + 16, hy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 8, hy + 4);
      ctx.lineTo(hx + 24, hy + 4);
      ctx.lineTo(hx + 8, hy + 20);
      ctx.closePath();
      ctx.fill();
    }
    // Stage label, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(28, 20, 12, 0.72)';
    rr(VIEW_W - 332, 12, 320, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(state.stage.name, VIEW_W - 28, 40);
    ctx.font = '16px sans-serif';
    ctx.fillText('Dash: ' + (state.dashReady ? 'READY (Shift)' : '…'), VIEW_W - 28, 66);
    // Farmer danger bar, bottom left.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(28, 20, 12, 0.72)';
    rr(12, VIEW_H - 52, 300, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('FARMER', 24, VIEW_H - 26);
    const dw = 180 * state.danger;
    ctx.fillStyle = state.danger > 0.7 ? '#e8452c' : state.danger > 0.4 ? '#f2a541' : '#7fae4e';
    rr(104, VIEW_H - 38, dw, 14, 7);
    ctx.fill();
    if (state.danger > 0.7) {
      ctx.fillStyle = '#e8452c';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText("HE'S CLOSE!", 330, VIEW_H - 60);
    }
    // Distance progress bar, bottom centre.
    const pw = 420;
    const px = (VIEW_W - pw) / 2;
    ctx.fillStyle = 'rgba(28, 20, 12, 0.72)';
    rr(px - 8, VIEW_H - 44, pw + 16, 28, 10);
    ctx.fill();
    ctx.fillStyle = '#7fae4e';
    rr(px, VIEW_H - 36, pw * Math.min(1, state.distance / FREEDOM_DISTANCE), 12, 6);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FARM → FREEDOM', px + pw / 2, VIEW_H - 26);
    ctx.textAlign = 'left';
  }

  function panel(title, lines, accent) {
    ctx.fillStyle = 'rgba(20, 14, 8, 0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff3d6';
    rr(290, 110, 700, 500, 20);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#7c3f16';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, VIEW_W / 2, 190);
    ctx.fillStyle = '#3a2a18';
    ctx.font = '22px sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 250 + i * 40));
    ctx.textAlign = 'left';
  }

  function drawTitle(state, time) {
    drawBackground(state.stage, 0, time);
    drawGround(state.stage, 0, state.decor);
    drawTurkey({ x: 150, y: GROUND_Y - 64, w: 74, h: 64, grounded: true, runCycle: time * 6, ducking: false, dashing: false, invulnerable: 0 }, time);
    ctx.fillStyle = 'rgba(20, 14, 8, 0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 84px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TURKEY RUN', VIEW_W / 2, 150);
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('The Great Thanksgiving Escape', VIEW_W / 2, 200);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '22px sans-serif';
    ctx.fillText('Giblet the turkey is on the menu. Farmer Bram is behind you,', VIEW_W / 2, 280);
    ctx.fillText('the oven is hot and the carving knife is falling.', VIEW_W / 2, 312);
    ctx.fillText('Run 1200 m from the farmyard, through the barn yard,', VIEW_W / 2, 344);
    ctx.fillText('past the kitchen — and out the freedom gate.', VIEW_W / 2, 376);
    ctx.fillStyle = '#7fae4e';
    rr(440, 420, 400, 64, 14);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('▶  CLICK or press ENTER to run', VIEW_W / 2, 462);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '20px sans-serif';
    ctx.fillText('SPACE / ↑ jump (twice = double jump)   ↓ duck & hide   SHIFT dash', VIEW_W / 2, 530);
    ctx.fillText('Grab corn 🌽, golden feathers and pie. Dodge fences, ovens and knives.', VIEW_W / 2, 560);
    ctx.fillText('P pause   M mute', VIEW_W / 2, 590);
    ctx.textAlign = 'left';
  }

  function drawEnd(state, escaped) {
    const title = escaped ? 'ESCAPED!' : 'CAUGHT!';
    const accent = escaped ? '#7fae4e' : '#d9382b';
    const lines = escaped
      ? [
          'Giblet made it out the freedom gate!',
          'Score: ' + state.score + '   •   Corn: ' + state.corn + '   •   Distance: ' + Math.floor(state.distance) + ' m',
          'Thanksgiving is saved — this year, anyway.',
          '',
          'Press R or click to run again',
        ]
      : [
          'Farmer Bram caught Giblet… this time.',
          'Score: ' + state.score + '   •   Corn: ' + state.corn + '   •   Distance: ' + Math.floor(state.distance) + ' m',
          'The oven will have to wait — run again!',
          '',
          'Press R or click to run again',
        ];
    panel(title, lines, accent);
  }

  function drawPaused() {
    panel('PAUSED', ['Take a breath. The farmer waits for no turkey,', 'but the game will.', '', 'Press P or click to keep running'], '#f2c14e');
  }

  function render(state, time) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (state.screen === 'title') {
      drawTitle(state, time);
      return;
    }
    drawBackground(state.stage, state.distance, time);
    drawGround(state.stage, state.distance, state.decor);
    drawFreedomGate(state.distance);
    drawObstacles(state.obstacles, state.knives, state.pickups, time);
    drawFarmer(state.farmer, time);
    drawTurkey(state.turkey, time);
    drawHud(state);
    if (state.screen === 'caught') drawEnd(state, false);
    else if (state.screen === 'escaped') drawEnd(state, true);
    else if (state.screen === 'paused') drawPaused();
    if (state.flash > 0) {
      ctx.fillStyle = 'rgba(217, 56, 43, ' + Math.min(0.45, state.flash) + ')';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  return { render, drawTurkey, drawFarmer, drawHud };
}
