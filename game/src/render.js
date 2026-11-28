// Turkey Dash: every pixel the player sees. All art is drawn with canvas
// vector shapes — no image files, no fonts from the network.
import { GROUND_Y, TURKEY_X, VIEW_H, VIEW_W, zoneFor } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export class Renderer {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  // ---------- scenery ----------
  drawBackground(zone, scrollX) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, zone.skyTop);
    g.addColorStop(0.62, zone.skyBot);
    g.addColorStop(0.621, zone.hillFar);
    g.addColorStop(1, zone.hillFar);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Sun with a warm halo.
    const sx = 1050, sy = 110;
    const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 120);
    halo.addColorStop(0, 'rgba(255,240,170,0.9)');
    halo.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sx - 130, sy - 130, 260, 260);
    ctx.fillStyle = '#ffdf6b';
    ellipse(ctx, sx, sy, 46, 46);

    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 430 - scrollX * 0.12) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 42;
      ellipse(ctx, cx, cy, 62, 20);
      ellipse(ctx, cx + 42, cy + 6, 44, 16);
      ellipse(ctx, cx - 44, cy + 8, 38, 14);
    }

    // Far hills.
    ctx.fillStyle = zone.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    for (let x = 0; x <= VIEW_W; x += 40) {
      ctx.lineTo(x, 470 - Math.sin((x + scrollX * 0.25) * 0.006) * 46 - 18);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.lineTo(0, VIEW_H);
    ctx.closePath();
    ctx.fill();

    // Near hill line with a barn and trees, parallax 0.5.
    ctx.fillStyle = zone.hill;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let x = 0; x <= VIEW_W; x += 40) {
      ctx.lineTo(x, 520 - Math.sin((x + scrollX * 0.5) * 0.008 + 2) * 26 - 8);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.lineTo(0, VIEW_H);
    ctx.closePath();
    ctx.fill();
    this.drawBarn(880 - ((scrollX * 0.5) % 2600), 468);
    this.drawTree(220 - ((scrollX * 0.5) % 1800), 500);
    this.drawTree(1240 - ((scrollX * 0.5) % 1800), 492);

    // Ground.
    ctx.fillStyle = zone.ground;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = zone.groundTop;
    ctx.fillRect(0, GROUND_Y, VIEW_W, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 26; i++) {
      const gx = ((i * 97 - scrollX) % 1400 + 1400) % 1400 - 60;
      ctx.fillRect(gx, GROUND_Y + 34 + (i % 5) * 16, 26, 4);
    }
  }

  drawBarn(x, y) {
    const ctx = this.ctx;
    if (x < -160 || x > VIEW_W + 40) return;
    ctx.fillStyle = '#a63d2f';
    ctx.fillRect(x, y, 130, 84);
    ctx.fillStyle = '#7e2c22';
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 65, y - 44);
    ctx.lineTo(x + 138, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3e2c7';
    ctx.fillRect(x + 48, y + 34, 34, 50);
    ctx.strokeStyle = '#f3e2c7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 48, y + 34); ctx.lineTo(x + 82, y + 84);
    ctx.moveTo(x + 82, y + 34); ctx.lineTo(x + 48, y + 84);
    ctx.stroke();
  }

  drawTree(x, y) {
    const ctx = this.ctx;
    if (x < -80 || x > VIEW_W + 80) return;
    ctx.fillStyle = '#6e4520';
    ctx.fillRect(x - 6, y, 12, 52);
    ctx.fillStyle = '#c96a1e';
    ellipse(ctx, x, y - 18, 44, 34);
    ellipse(ctx, x - 26, y - 2, 28, 22);
    ellipse(ctx, x + 26, y - 2, 28, 22);
    ctx.fillStyle = '#e07f22';
    ellipse(ctx, x, y - 34, 26, 18);
  }

  // ---------- actors ----------
  drawTurkey(x, y, opts) {
    const ctx = this.ctx;
    const { runPhase, sliding, jumping, invincible, shield } = opts;
    if (invincible && Math.floor(this.time * 14) % 2 === 0) return; // blink
    ctx.save();
    ctx.translate(x, y);
    if (sliding) ctx.scale(1.25, 0.62);
    const legSwing = Math.sin(runPhase) * (jumping ? 0.3 : 1);
    // Tail feather fan.
    ctx.fillStyle = '#7a4a1f';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.32 - 0.5);
      ctx.beginPath();
      ctx.ellipse(-26, -34, 9, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#caa06a';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.32 - 0.5);
      ctx.beginPath();
      ctx.ellipse(-26, -46, 4, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#e07f22';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 18); ctx.lineTo(-6 + legSwing * 14, 34);
    ctx.moveTo(8, 18); ctx.lineTo(8 - legSwing * 14, 34);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, 0, 0, 34, 28);
    ctx.fillStyle = '#a06a35';
    ellipse(ctx, 2, -4, 26, 20);
    // Wing, flapping with the run.
    ctx.fillStyle = '#6e4520';
    ctx.save();
    ctx.translate(-4, -2);
    ctx.rotate(-0.25 + Math.sin(runPhase * 1.6) * 0.35);
    ctx.beginPath();
    ctx.ellipse(-6, 0, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Neck + head.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(26, -30, 9, 20, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d5f';
    ellipse(ctx, 30, -48, 13, 12);
    // Beak, snood, wattle, eye.
    ctx.fillStyle = '#e07f22';
    ctx.beginPath();
    ctx.moveTo(40, -50); ctx.lineTo(56, -45); ctx.lineTo(40, -42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d23b2e';
    ellipse(ctx, 38, -40, 4, 8);
    ellipse(ctx, 30, -34, 5, 7);
    ctx.fillStyle = '#1c1c1c';
    ellipse(ctx, 33, -52, 2.6, 3.2);
    // Shield bubble when a golden corn is active.
    if (shield) {
      ctx.strokeStyle = 'rgba(255,215,80,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -12, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,215,80,0.12)';
      ctx.beginPath();
      ctx.arc(0, -12, 58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawFarmer(x, y, runPhase, catching) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    const swing = Math.sin(runPhase) * 0.9;
    // Legs: overalls.
    ctx.strokeStyle = '#3a5a8c';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 8); ctx.lineTo(-4 + swing * 16, 40);
    ctx.moveTo(6, 8); ctx.lineTo(6 - swing * 16, 40);
    ctx.stroke();
    // Body + shirt.
    ctx.fillStyle = '#b8452f';
    rr(ctx, -16, -28, 34, 40, 8); ctx.fill();
    ctx.fillStyle = '#3a5a8c';
    ctx.fillRect(-14, -6, 30, 18);
    // Arms reaching forward, one gripping the pitchfork.
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(10, -20); ctx.lineTo(34, -34 + swing * 6);
    ctx.moveTo(8, -12); ctx.lineTo(30, -14 + swing * 6);
    ctx.stroke();
    // Pitchfork.
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, -46); ctx.lineTo(52, 6);
    ctx.stroke();
    ctx.strokeStyle = '#c9c9c9';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(52 + i * 6, 6); ctx.lineTo(58 + i * 6, -12);
      ctx.stroke();
    }
    // Head + straw hat.
    ctx.fillStyle = '#e8b98a';
    ellipse(ctx, 0, -40, 12, 12);
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, 0, -48, 20, 6);
    ctx.fillStyle = '#b57f22';
    ctx.beginPath();
    ctx.ellipse(0, -52, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ellipse(ctx, 5, -42, 2, 2.6);
    // Angry brows + moustache when closing in.
    if (catching) {
      ctx.strokeStyle = '#5a3a1a';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(10, -43); ctx.stroke();
      ctx.fillStyle = '#5a3a1a';
      ellipse(ctx, 8, -34, 6, 2.4);
    }
    ctx.restore();
  }

  // ---------- obstacles & pickups ----------
  drawObstacle(o, scrollX) {
    const ctx = this.ctx;
    const x = o.x - scrollX;
    if (x < -220 || x > VIEW_W + 60) return;
    if (o.kind === 'fence') {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x, o.y + 8, o.w, 10);
      ctx.fillRect(x, o.y + 38, o.w, 10);
      ctx.fillStyle = '#8a5f38';
      ctx.fillRect(x + 4, o.y, 10, o.h);
      ctx.fillRect(x + o.w - 14, o.y, 10, o.h);
    } else if (o.kind === 'haybale') {
      ctx.fillStyle = '#d9a441';
      rr(ctx, x, o.y, o.w, o.h, 14); ctx.fill();
      ctx.strokeStyle = '#b57f22';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + o.w / 2, o.y + o.h / 2, o.w / 2 - 10, o.h / 2 - 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 10, o.y + 10); ctx.lineTo(x + o.w - 10, o.y + o.h - 10); ctx.stroke();
    } else if (o.kind === 'oven') {
      ctx.fillStyle = '#3d3d3d';
      rr(ctx, x, o.y, o.w, o.h, 8); ctx.fill();
      ctx.fillStyle = '#222';
      rr(ctx, x + 10, o.y + 18, o.w - 20, 56, 6); ctx.fill();
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(x + 22, o.y + 66); ctx.lineTo(x + 34, o.y + 36); ctx.lineTo(x + 44, o.y + 66);
      ctx.lineTo(x + 56, o.y + 36); ctx.lineTo(x + 68, o.y + 66);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9c9c9';
      ctx.fillRect(x + 14, o.y + 84, o.w - 28, 8);
      ctx.fillStyle = '#ffdf6b';
      for (let i = 0; i < 3; i++) ellipse(ctx, x + 26 + i * 20, o.y + 106, 6, 6);
      ctx.fillStyle = '#ff5a1a';
      ellipse(ctx, x + o.w / 2, o.y - 6, 26, 8);
    } else if (o.kind === 'scarecrow') {
      ctx.strokeStyle = '#6e4520';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x + o.w / 2, o.y + 30); ctx.lineTo(x + o.w / 2, o.y + o.h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 8, o.y + 52); ctx.lineTo(x + o.w + 8, o.y + 52); ctx.stroke();
      ctx.fillStyle = '#4f7d43';
      rr(ctx, x - 10, o.y + 36, o.w + 20, 30, 6); ctx.fill();
      ctx.fillStyle = '#e8b98a';
      ellipse(ctx, x + o.w / 2, o.y + 18, 13, 13);
      ctx.fillStyle = '#d9a441';
      ellipse(ctx, x + o.w / 2, o.y + 6, 20, 5);
      ctx.fillStyle = '#1c1c1c';
      ellipse(ctx, x + o.w / 2 - 5, o.y + 16, 2, 2);
      ellipse(ctx, x + o.w / 2 + 5, o.y + 16, 2, 2);
    } else if (o.kind === 'knife') {
      const sway = Math.sin(o.swing) * 0.06;
      ctx.save();
      ctx.translate(x + o.w / 2, 0);
      ctx.rotate(sway);
      ctx.strokeStyle = '#5a5a5a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, o.y + 30); ctx.stroke();
      // Blade hangs down to head height; slide under it.
      ctx.fillStyle = '#d7dde3';
      ctx.beginPath();
      ctx.moveTo(-13, o.y + 30); ctx.lineTo(13, o.y + 30);
      ctx.lineTo(0, o.y + o.h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a8f96';
      ctx.fillRect(-13, o.y + 30, 26, 12);
      ctx.fillStyle = '#3d2c17';
      ctx.fillRect(-7, o.y + 42, 14, 26);
      ctx.restore();
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = '#5a8fd0';
      ellipse(ctx, x + o.w / 2, o.y + 8, o.w / 2, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ellipse(ctx, x + o.w / 2 - 20, o.y + 5, 26, 3);
    }
  }

  drawPickup(p, scrollX) {
    const ctx = this.ctx;
    const x = p.x - scrollX;
    if (x < -60 || x > VIEW_W + 60) return;
    const bobY = Math.sin(p.bob) * 5;
    const y = p.y + bobY;
    if (p.kind === 'corn' || p.kind === 'goldcorn') {
      const gold = p.kind === 'goldcorn';
      if (gold) {
        ctx.fillStyle = 'rgba(255,215,80,0.35)';
        ellipse(ctx, x, y, 30, 30);
      }
      ctx.fillStyle = gold ? '#ffd750' : '#f2c230';
      ctx.beginPath(); ctx.ellipse(x, y, 11, 17, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = gold ? '#ffe98a' : '#ffe27a';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.ellipse(x + i * 5, y - 4, 2.4, 10, 0.25, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#4f7d43';
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 12); ctx.lineTo(x + 2, y + 22); ctx.lineTo(x + 10, y + 10);
      ctx.closePath(); ctx.fill();
    } else if (p.kind === 'feather') {
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.ellipse(x, y, 8, 18, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#caa06a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 6, y + 14); ctx.lineTo(x + 8, y - 14); ctx.stroke();
      ctx.fillStyle = '#8fd0ff';
      ellipse(ctx, x + 4, y - 6, 3, 5);
    } else if (p.kind === 'pie') {
      ctx.fillStyle = '#e8b04b';
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 8); ctx.lineTo(x + 18, y + 8); ctx.lineTo(x, y - 16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c96a1e';
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 8); ctx.lineTo(x + 18, y + 8); ctx.lineTo(x + 18, y + 14); ctx.lineTo(x - 18, y + 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d23b2e';
      ellipse(ctx, x, y - 2, 5, 4);
    }
  }

  drawParticles(particles, scrollX) {
    const ctx = this.ctx;
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 1.6));
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - scrollX, pt.y, pt.size, pt.size * 0.6);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- HUD ----------
  drawHUD(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(40,24,8,0.55)';
    rr(ctx, 16, 14, 560, 86, 14); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + game.score, 34, 50);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(game.distanceM.toFixed(0) + ' m / ' + 1400 + ' m', 34, 80);
    // Lives as hearts.
    for (let i = 0; i < 3; i++) {
      const hx = 470 + i * 34, hy = 34;
      ctx.fillStyle = i < game.lives ? '#ff4d6d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 8);
      ctx.bezierCurveTo(hx - 12, hy - 4, hx - 6, hy - 14, hx, hy - 6);
      ctx.bezierCurveTo(hx + 6, hy - 14, hx + 12, hy - 4, hx, hy + 8);
      ctx.fill();
    }
    // Combo badge.
    if (game.combo >= 2) {
      ctx.fillStyle = '#ffd750';
      rr(ctx, 16, 112, 150, 40, 12); ctx.fill();
      ctx.fillStyle = '#5a3a1a';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('COMBO x' + game.combo, 30, 140);
    }
    // Zone + dash meter, top right.
    ctx.fillStyle = 'rgba(40,24,8,0.55)';
    rr(ctx, VIEW_W - 316, 14, 300, 86, 14); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(game.zone.name, VIEW_W - 34, 46);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('DASH [Shift]  •  M mute  •  P pause', VIEW_W - 34, 74);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(VIEW_W - 282, 84, 232, 8);
    ctx.fillStyle = game.dashReady ? '#7ddc7d' : '#ffd750';
    ctx.fillRect(VIEW_W - 282, 84, 232 * game.dashFrac, 8);
    if (game.shield) {
      ctx.fillStyle = 'rgba(40,24,8,0.55)';
      rr(ctx, VIEW_W - 128, 106, 94, 30, 10); ctx.fill();
      ctx.fillStyle = '#ffd750';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('SHIELD', VIEW_W - 34, 128);
    }
    ctx.textAlign = 'left';
    // Zone banner.
    if (game.bannerT > 0) {
      ctx.globalAlpha = Math.min(1, game.bannerT);
      ctx.fillStyle = 'rgba(40,24,8,0.6)';
      rr(ctx, VIEW_W / 2 - 260, 190, 520, 64, 16); ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.bannerText, VIEW_W / 2, 233);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
    // Farmer proximity warning.
    if (game.farmerGap < 90) {
      const pulse = 0.6 + Math.sin(this.time * 10) * 0.4;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ff4d3d';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE FARMER IS RIGHT BEHIND YOU!', VIEW_W / 2, 320);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
  }

  // ---------- screens ----------
  drawTitle(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(40,24,8,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillText('TURKEY DASH', VIEW_W / 2, 190);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('— Thanksgiving Escape —', VIEW_W / 2, 244);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Thanksgiving is 3 days away. The farmer is coming for you.', VIEW_W / 2, 292);
    ctx.fillText('Run 1400 m to the forest. Dodge ovens, knives and fences.', VIEW_W / 2, 324);
    ctx.fillText('Grab corn for combos, golden corn for a shield, pie for a life.', VIEW_W / 2, 356);
    // Start button.
    ctx.fillStyle = '#ff7a1a';
    rr(ctx, VIEW_W / 2 - 190, 400, 380, 72, 16); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText('▶  START THE ESCAPE', VIEW_W / 2, 447);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('SPACE / CLICK — jump      ↓ / S — slide      SHIFT — dash      P — pause', VIEW_W / 2, 520);
    ctx.fillText('Mouse works too: click to jump, click the button to start.', VIEW_W / 2, 550);
    if (game.best > 0) {
      ctx.fillStyle = '#ffd750';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('BEST SCORE: ' + game.best, VIEW_W / 2, 596);
    }
    ctx.textAlign = 'left';
  }

  drawEnd(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(30,16,4,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    if (game.state === 'escaped') {
      ctx.fillStyle = '#7ddc7d';
      ctx.font = 'bold 96px system-ui, sans-serif';
      ctx.fillText('ESCAPED!', VIEW_W / 2, 200);
      ctx.fillStyle = '#fff3d6';
      ctx.font = '26px system-ui, sans-serif';
      ctx.fillText('You made it to the woods — no dinner table for you!', VIEW_W / 2, 252);
      ctx.fillText('The farmer shakes his fist as you gobble in freedom.', VIEW_W / 2, 288);
    } else {
      ctx.fillStyle = '#ff5a4d';
      ctx.font = 'bold 96px system-ui, sans-serif';
      ctx.fillText('CAUGHT!', VIEW_W / 2, 200);
      ctx.fillStyle = '#fff3d6';
      ctx.font = '26px system-ui, sans-serif';
      ctx.fillText('The farmer got you... 3 days to Thanksgiving.', VIEW_W / 2, 252);
      ctx.fillText('Stuffing was never part of your plan. Run again!', VIEW_W / 2, 288);
    }
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('SCORE ' + game.score + '    •    ' + game.distanceM.toFixed(0) + ' m    •    BEST ' + game.best, VIEW_W / 2, 350);
    ctx.fillStyle = '#ff7a1a';
    rr(ctx, VIEW_W / 2 - 170, 400, 340, 72, 16); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('↻  RUN AGAIN  (R)', VIEW_W / 2, 447);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('or press SPACE to restart', VIEW_W / 2, 516);
    ctx.textAlign = 'left';
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(30,16,4,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, 330);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Press P or click to keep running', VIEW_W / 2, 380);
    ctx.textAlign = 'left';
  }
}
