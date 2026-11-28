// Turkey Dash: the scrolling world — obstacle and pickup spawning, the
// farmer's chase, particles, and collision tests. No drawing here.
import { GROUND_Y, HIT_FARMER_GAIN, OBSTACLES, PICKUPS, zoneFor } from './config.js';
import { chance, mulberry32, pick, range } from './random.js';

const OBSTACLE_POOL = {
  FARMYARD: ['fence', 'haybale', 'oven', 'knife'],
  CORNFIELD: ['fence', 'haybale', 'oven', 'knife', 'scarecrow', 'puddle'],
  'FOREST EDGE': ['fence', 'oven', 'knife', 'scarecrow', 'puddle'],
};

// The first 150 m only throw easy jumps at the player so the run is learnable.
function poolFor(distanceM, zoneName) {
  if (distanceM < 150) return ['fence', 'haybale'];
  if (distanceM < 300) return ['fence', 'haybale', 'knife'];
  return OBSTACLE_POOL[zoneName];
}

export class World {
  constructor(seed) {
    this.rng = mulberry32(seed >>> 0 || 1);
    this.obstacles = [];
    this.pickups = [];
    this.particles = [];
    this.nextSpawnX = 900;
    this.scrollX = 0;
    this.farmerGap = 170; // px behind the turkey; 0 means caught
    this.scenerySeed = 7;
  }

  reset(seed) {
    this.rng = mulberry32(seed >>> 0 || 1);
    this.obstacles = [];
    this.pickups = [];
    this.particles = [];
    this.nextSpawnX = 900;
    this.scrollX = 0;
    this.farmerGap = 170;
  }

  // Spawn a chunk of the road ahead of the given world x.
  spawnAhead(worldX, distanceM) {
    const zone = zoneFor(distanceM);
    const pool = poolFor(distanceM, zone.name);
    while (this.nextSpawnX < worldX + 1400) {
      const x = this.nextSpawnX;
      const kind = pick(this.rng, pool);
      const def = OBSTACLES[kind];
      // The knife hangs at head height: standing turkeys are hit, sliding clears it.
      const y = kind === 'knife' ? GROUND_Y - 230 : GROUND_Y - def.h;
      this.obstacles.push({ kind, x, y, baseY: y, w: def.w, h: def.h, passed: false, swing: this.rng() * Math.PI * 2 });
      // A trail of corn sometimes leads over or under the obstacle.
      if (chance(this.rng, 0.62)) {
        const n = 3 + Math.floor(this.rng() * 3);
        const arcY = kind === 'knife' ? GROUND_Y - 46 : GROUND_Y - 150;
        for (let i = 0; i < n; i++) {
          this.pickups.push({
            kind: 'corn',
            x: x - 70 + i * 44,
            y: kind === 'knife' ? GROUND_Y - 46 : arcY - Math.sin((i / (n - 1)) * Math.PI) * 40,
            r: PICKUPS.corn.r, taken: false, bob: this.rng() * 6,
          });
        }
      }
      if (chance(this.rng, 0.1)) {
        const special = chance(this.rng, 0.5) ? 'goldcorn' : 'feather';
        this.pickups.push({ kind: special, x: x + 190, y: GROUND_Y - 120, r: PICKUPS[special].r, taken: false, bob: 0 });
      }
      if (chance(this.rng, 0.045)) {
        this.pickups.push({ kind: 'pie', x: x + 320, y: GROUND_Y - 110, r: PICKUPS.pie.r, taken: false, bob: 0 });
      }
      const gap = range(this.rng, 380, 620) - Math.min(140, distanceM * 0.08);
      this.nextSpawnX = x + Math.max(340, gap) + def.w;
    }
  }

  update(dt, speed, distanceM, turkey) {
    this.scrollX += speed * dt;
    this.spawnAhead(this.scrollX + 1280, distanceM);
    const cutX = this.scrollX - 220;
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > cutX);
    this.pickups = this.pickups.filter((p) => !p.taken && p.x + 40 > cutX);
    for (const o of this.obstacles) {
      o.swing += dt * 3.2;
      // Knives bob gently; the collision box follows the blade.
      if (o.kind === 'knife') o.y = o.baseY + Math.sin(o.swing) * 16;
    }
    for (const p of this.pickups) p.bob += dt * 3;
    // Particles drift and fade.
    for (const pt of this.particles) {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 900 * dt; pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    // The farmer gains on every stumble and slowly loses ground on clean runs.
    if (turkey.justHurt) this.farmerGap = Math.max(0, this.farmerGap - HIT_FARMER_GAIN);
    else this.farmerGap = Math.min(170, this.farmerGap + dt * 9);
  }

  burst(x, y, color, n = 14, power = 260) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = power * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0.5 + Math.random() * 0.4, color, size: 3 + Math.random() * 5 });
    }
  }

  feathers(x, y, n = 10) {
    const cols = ['#8a5a2b', '#a06a35', '#6e4520', '#fff3d6'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 90 + Math.random() * 160;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, life: 0.8 + Math.random() * 0.5, color: cols[i % cols.length], size: 4 + Math.random() * 4 });
    }
  }

  // AABB overlap of the turkey box against an obstacle box.
  static overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
}
