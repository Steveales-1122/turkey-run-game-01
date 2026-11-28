// Turkey Dash — Thanksgiving Escape: game loop, states, physics, scoring,
// combos, power-ups and the farmer chase. The turkey must run 1400 m to the
// forest; the farmer catches it if it stumbles too often or loses 3 lives.
import {
  BASE_SPEED, COMBO_CAP, COMBO_WINDOW, DASH_COOLDOWN, DASH_MULT, DASH_TIME,
  ESCAPE_DISTANCE_M, FARMER_CATCH_GAP, GRAVITY, GROUND_Y, JUMP_VY, MAX_LIVES,
  PICKUPS, PX_PER_METER, TURKEY_X, VIEW_H, VIEW_W, speedFor, zoneFor,
} from './config.js';
import { Renderer } from './render.js';
import { World } from './world.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';

const BEST_KEY = 'turkey-dash-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.render = new Renderer(canvas);
    this.input = new Input(canvas);
    this.sfx = new SoundFX();
    this.world = new World((Math.random() * 1e9) | 0);
    this.state = 'title'; // title | playing | paused | caught | escaped
    this.resetRun();
    this.best = 0;
    try { this.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0; } catch { this.best = 0; }
    this.time = 0;
    this.bannerT = 0;
    this.bannerText = '';
    this.lastZone = null;
    this.shotReady = false;
    this.input.onKey = (code) => {
      if (code === 'KeyM') this.sfx.toggleMute();
      if (code === 'KeyP' || code === 'Escape') {
        if (this.state === 'playing') this.state = 'paused';
        else if (this.state === 'paused') this.state = 'playing';
      }
    };
  }

  resetRun() {
    this.world.reset((Math.random() * 1e9) | 0);
    this.score = 0;
    this.distanceM = 0;
    this.lives = MAX_LIVES;
    this.combo = 0;
    this.comboT = 0;
    this.shield = false;
    this.magnetT = 0;
    this.dashT = 0;
    this.dashCd = 0;
    this.dashReady = true;
    this.dashFrac = 1;
    this.turkeyY = GROUND_Y;
    this.vy = 0;
    this.airJumps = 0;
    this.sliding = false;
    this.slideT = 0;
    this.runPhase = 0;
    this.invincibleT = 0;
    this.farmerGap = 170;
    this.justHurt = false;
    this.zone = zoneFor(0);
    this.lastZone = this.zone;
    this.bannerT = 0;
    this.speed = BASE_SPEED;
  }

  start() {
    this.resetRun();
    this.state = 'playing';
    this.sfx.ensure();
    this.sfx.gobble();
  }

  // Turkey collision box: smaller while sliding, tighter than the sprite.
  turkeyBox() {
    const h = this.sliding ? 44 : 72;
    const w = this.sliding ? 92 : 66;
    return { x: TURKEY_X - w / 2 + 6, y: this.turkeyY - h + 6, w, h: h - 6 };
  }

  hurt() {
    if (this.invincibleT > 0 || this.state !== 'playing') return;
    if (this.shield) {
      this.shield = false;
      this.invincibleT = 1.2;
      this.sfx.powerup();
      this.world.burst(TURKEY_X, this.turkeyY - 40, '#ffd750', 18, 300);
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.justHurt = true;
    this.invincibleT = 1.6;
    this.sfx.hurt();
    this.world.feathers(TURKEY_X, this.turkeyY - 40);
    if (this.lives <= 0) this.endRun('caught');
  }

  endRun(how) {
    this.state = how;
    if (this.score > this.best) {
      this.best = this.score;
      try { localStorage.setItem(BEST_KEY, String(this.best)); } catch { /* private mode */ }
    }
    if (how === 'escaped') this.sfx.win();
    else this.sfx.lose();
  }

  addScore(n) {
    this.score += n;
  }

  collect(p) {
    p.taken = true;
    if (p.kind === 'corn') {
      this.combo = Math.min(COMBO_CAP, this.combo + 1);
      this.comboT = COMBO_WINDOW;
      const mult = 1 + (this.combo - 1) * 0.1;
      this.addScore(Math.round(PICKUPS.corn.score * mult));
      this.sfx.pickup(this.combo);
      this.world.burst(p.x, p.y, '#ffd750', 6, 140);
    } else if (p.kind === 'goldcorn') {
      this.shield = true;
      this.addScore(PICKUPS.goldcorn.score);
      this.sfx.powerup();
      this.world.burst(p.x, p.y, '#ffd750', 16, 260);
    } else if (p.kind === 'feather') {
      this.magnetT = 5;
      this.dashCd = 0;
      this.dashReady = true;
      this.dashFrac = 1;
      this.addScore(PICKUPS.feather.score);
      this.sfx.powerup();
      this.world.burst(p.x, p.y, '#8fd0ff', 16, 260);
    } else if (p.kind === 'pie') {
      if (this.lives < MAX_LIVES) this.lives += 1;
      this.addScore(PICKUPS.pie.score);
      this.sfx.powerup();
      this.world.burst(p.x, p.y, '#ff7a9a', 16, 260);
    }
  }

  update(dt) {
    this.time += dt;
    this.render.time = this.time;
    const { presses, click } = this.input.takePresses();

    if (this.state === 'title') {
      this.world.scrollX += 60 * dt;
      const startBtn = click || presses.has('Space') || presses.has('Enter') || presses.has('Pointer');
      if (startBtn) {
        const inBtn = click && this.input.mouseY >= 400 && this.input.mouseY <= 472 &&
          this.input.mouseX >= VIEW_W / 2 - 190 && this.input.mouseX <= VIEW_W / 2 + 190;
        if (!click || inBtn || presses.has('Space') || presses.has('Enter')) this.start();
      }
      return;
    }
    if (this.state === 'paused') {
      // Resume on click only: P/Esc is toggled by the key handler, and
      // checking it here too would unpause in the same keypress that paused.
      if (click) this.state = 'playing';
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      if (presses.has('KeyR') || presses.has('Space') || presses.has('Enter')) this.start();
      if (click) {
        const inBtn = this.input.mouseY >= 400 && this.input.mouseY <= 472 &&
          this.input.mouseX >= VIEW_W / 2 - 170 && this.input.mouseX <= VIEW_W / 2 + 170;
        if (inBtn) this.start();
      }
      return;
    }

    // ---- playing ----
    this.justHurt = false;
    const jumpPressed = presses.has('Space') || presses.has('ArrowUp') || presses.has('KeyW') || presses.has('Pointer') || click;
    const slideHeld = this.input.isDown('ArrowDown') || this.input.isDown('KeyS');
    const dashPressed = presses.has('ShiftLeft') || presses.has('ShiftRight');

    if (jumpPressed && this.turkeyY >= GROUND_Y - 0.5) {
      this.vy = JUMP_VY;
      this.airJumps = 0;
      this.sliding = false;
      this.sfx.jump();
    } else if (jumpPressed && this.airJumps < 1) {
      // One mid-air flap: a second, smaller jump for tight obstacle pairs.
      this.vy = -880;
      this.airJumps += 1;
      this.sliding = false;
      this.sfx.jump();
      this.world.burst(TURKEY_X, this.turkeyY + 10, '#fff3d6', 8, 120);
    }
    if (dashPressed && this.dashReady) {
      this.dashT = DASH_TIME;
      this.dashCd = DASH_COOLDOWN;
      this.dashReady = false;
      this.sfx.dash();
    }

    this.speed = speedFor(this.distanceM) * (this.dashT > 0 ? DASH_MULT : 1);
    this.dashT = Math.max(0, this.dashT - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.dashReady = this.dashCd <= 0;
    this.dashFrac = 1 - this.dashCd / DASH_COOLDOWN;

    // Vertical physics.
    this.vy += GRAVITY * dt;
    this.turkeyY += this.vy * dt;
    if (this.turkeyY >= GROUND_Y) { this.turkeyY = GROUND_Y; this.vy = 0; }
    const jumping = this.turkeyY < GROUND_Y - 1;

    // Slide: hold to duck; lasts while held on the ground.
    if (slideHeld && !jumping) {
      if (!this.sliding) this.slideT = 0;
      this.sliding = true;
      this.slideT += dt;
    } else {
      this.sliding = false;
    }

    this.runPhase += dt * (this.speed / 34);
    this.invincibleT = Math.max(0, this.invincibleT - dt);
    this.comboT -= dt;
    if (this.comboT <= 0) this.combo = 0;
    this.magnetT = Math.max(0, this.magnetT - dt);

    // Distance + passive score.
    const prevDist = this.distanceM;
    this.distanceM += (this.speed * dt) / PX_PER_METER;
    this.addScore(Math.round((this.distanceM - prevDist) * 10));
    this.zone = zoneFor(this.distanceM);
    if (this.zone !== this.lastZone) {
      this.lastZone = this.zone;
      this.bannerText = this.zone.name === 'FOREST EDGE' ? 'FOREST EDGE — ALMOST FREE!' : this.zone.name + '!';
      this.bannerT = 2.4;
      this.sfx.gobble();
    }
    this.bannerT = Math.max(0, this.bannerT - dt);

    // World scroll + farmer.
    this.world.update(dt, this.speed, this.distanceM, this);
    this.farmerGap = this.world.farmerGap;

    // Magnet pulls nearby corn in.
    const box = this.turkeyBox();
    for (const p of this.world.pickups) {
      if (p.taken) continue;
      const px = p.x - this.world.scrollX;
      if (this.magnetT > 0 && Math.abs(px - TURKEY_X) < 260 && Math.abs(p.y - (this.turkeyY - 40)) < 160) {
        p.x -= (px - TURKEY_X) * dt * 6;
        p.y += ((this.turkeyY - 40) - p.y) * dt * 6;
      }
      const dx = px - TURKEY_X, dy = p.y - (this.turkeyY - 40);
      if (dx * dx + dy * dy < (p.r + 42) * (p.r + 42)) this.collect(p);
    }

    // Obstacle collisions + pass bonuses.
    for (const o of this.world.obstacles) {
      const ox = o.x - this.world.scrollX;
      if (!o.passed && ox + o.w < TURKEY_X - 40) {
        o.passed = true;
        this.addScore(o.kind === 'oven' || o.kind === 'scarecrow' || o.kind === 'knife' ? 40 : 20);
      }
      const ob = { x: ox, y: o.y, w: o.w, h: o.h };
      if (o.kind === 'puddle') {
        // Puddles only slow you and break combo; they never hurt.
        if (World.overlaps(box, ob) && this.turkeyY >= GROUND_Y - 0.5) {
          this.speed *= 0.55;
          this.combo = 0;
        }
        continue;
      }
      if (World.overlaps(box, ob)) this.hurt();
      if (this.state !== 'playing') return;
    }

    // Farmer catch check.
    if (this.farmerGap <= FARMER_CATCH_GAP) this.endRun('caught');
    // Escape check.
    if (this.distanceM >= ESCAPE_DISTANCE_M) this.endRun('escaped');
  }

  draw() {
    const r = this.render;
    r.drawBackground(this.zone, this.world.scrollX);
    for (const o of this.world.obstacles) r.drawObstacle(o, this.world.scrollX);
    for (const p of this.world.pickups) r.drawPickup(p, this.world.scrollX);
    r.drawParticles(this.world.particles, this.world.scrollX);
    // Farmer runs behind the turkey.
    const farmerX = TURKEY_X - 70 - this.farmerGap;
    const catching = this.farmerGap < 110;
    r.drawFarmer(farmerX, GROUND_Y - 6, this.runPhase * 1.15, catching);
    r.drawTurkey(TURKEY_X, this.turkeyY - 6, {
      runPhase: this.runPhase,
      sliding: this.sliding,
      jumping: this.turkeyY < GROUND_Y - 1,
      invincible: this.invincibleT > 0,
      shield: this.shield,
    });
    if (this.state === 'playing' || this.state === 'paused') r.drawHUD(this);
    if (this.state === 'title') r.drawTitle(this);
    if (this.state === 'caught' || this.state === 'escaped') r.drawEnd(this);
    if (this.state === 'paused') r.drawPaused();
  }

  frame(dt) {
    if (!this.frozen) this.update(dt);
    this.draw();
  }

  // ---- screenshot poses: deterministic scenes for shots.js ----
  pose(kind) {
    this.resetRun();
    this.world.reset(12345);
    this.state = 'playing';
    if (kind === 'title') {
      this.state = 'title';
      this.world.scrollX = 420;
      return;
    }
    if (kind === 'play') {
      this.score = 1250;
      this.distanceM = 642;
      this.combo = 5;
      this.comboT = 3;
      this.zone = zoneFor(642);
      this.lastZone = this.zone;
      this.world.scrollX = 1500;
      // A fixed, readable mid-run scene: oven ahead, knife behind it, corn arc.
      this.world.obstacles = [
        { kind: 'oven', x: 1500 + 620, y: GROUND_Y - 128, w: 92, h: 128, passed: false, swing: 0 },
        { kind: 'knife', x: 1500 + 900, y: GROUND_Y - 230, w: 34, h: 150, passed: false, swing: 0.4 },
        { kind: 'fence', x: 1500 + 1120, y: GROUND_Y - 74, w: 46, h: 74, passed: false, swing: 0 },
      ];
      this.world.pickups = [
        { kind: 'corn', x: 1500 + 430, y: GROUND_Y - 150, r: 16, taken: false, bob: 0 },
        { kind: 'corn', x: 1500 + 474, y: GROUND_Y - 165, r: 16, taken: false, bob: 0 },
        { kind: 'corn', x: 1500 + 518, y: GROUND_Y - 150, r: 16, taken: false, bob: 0 },
        { kind: 'goldcorn', x: 1500 + 760, y: GROUND_Y - 120, r: 18, taken: false, bob: 0 },
      ];
      this.world.nextSpawnX = 1e9; // freeze spawning for the posed shot
      this.turkeyY = GROUND_Y - 90; // mid-jump over the arc
      this.vy = -200;
      this.runPhase = 2.4;
      this.farmerGap = 120;
      this.world.farmerGap = 120;
      this.shield = true;
      this.dashFrac = 0.7;
      this.dashReady = false;
      this.dashCd = 0.9;
      return;
    }
    if (kind === 'caught') {
      this.score = 980;
      this.distanceM = 511;
      this.lives = 0;
      this.zone = zoneFor(511);
      this.lastZone = this.zone;
      this.world.scrollX = 800;
      this.farmerGap = 48;
      this.world.farmerGap = 48;
      this.state = 'caught';
      return;
    }
    if (kind === 'escaped') {
      this.score = 18420;
      this.best = Math.max(this.best, 18420);
      this.distanceM = 1400;
      this.lives = 2;
      this.combo = 8;
      this.zone = zoneFor(1400);
      this.lastZone = this.zone;
      this.world.scrollX = 2400;
      this.farmerGap = 165;
      this.world.farmerGap = 165;
      this.state = 'escaped';
      return;
    }
  }
}

// Boot: one game, one fixed-timestep loop, one canvas.
const canvas = document.getElementById('game');
const game = new Game(canvas);
window.TurkeyDash = game; // debug / playtest handle (no network, no secrets)

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
