// Sunset Strikers — the match engine. Pure simulation, no drawing: players,
// the ball, passing, shooting, pressing, keepers, goals, the clock and the
// final whistle. The renderer only reads this state.

import { BALL, FIELD, FORMATION, MATCH_SECONDS, PLAYER, TEAMS } from './config.js';
import { makeRandom } from './random.js';

export const EVENT_GOAL = 1;
export const EVENT_WHISTLE = 2;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class World {
  constructor(seed) {
    this.random = makeRandom(seed * 7919 + 13);
    this.players = [];
    for (let team = 0; team < 2; team += 1) {
      for (let i = 0; i < FORMATION.length; i += 1) {
        this.players.push({
          team, slot: i, role: FORMATION[i].role,
          x: 0, y: 0, vx: 0, vy: 0, face: team === 0 ? 1 : -1,
          stamina: PLAYER.staminaMax, skin: TEAMS[team].skin[i],
          runPhase: this.random() * Math.PI * 2,
        });
      }
    }
    this.ball = { x: 0, y: 0, vx: 0, vy: 0, owner: null, free: 0 };
    this.score = [0, 0];
    this.clock = MATCH_SECONDS;
    this.celebration = 0;
    this.lastScorer = -1;
    this.over = false;
    this.kickoffTeam = 0;
    this.resetPositions(0);
  }

  /** Formation spot for a player, in pitch pixels, for the side they defend. */
  homeSpot(player) {
    const spot = FORMATION[player.slot];
    const dir = player.team === 0 ? 1 : -1;
    const fx = player.team === 0 ? spot.x : 1 - spot.x;
    // The whole formation leans toward the ball a little, like a real team.
    const lean = clamp((this.ball.x - (FIELD.pitchX + FIELD.pitchW / 2)) / FIELD.pitchW, -1, 1) * 0.09 * dir;
    return {
      x: FIELD.pitchX + clamp(fx + lean, 0.03, 0.97) * FIELD.pitchW,
      y: FIELD.pitchY + spot.y * FIELD.pitchH,
    };
  }

  resetPositions(kickoffTeam) {
    this.kickoffTeam = kickoffTeam;
    for (const p of this.players) {
      const spot = this.homeSpotFor(p, kickoffTeam);
      p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0;
      p.face = p.team === 0 ? 1 : -1;
    }
    this.ball.x = FIELD.pitchX + FIELD.pitchW / 2;
    this.ball.y = FIELD.pitchY + FIELD.pitchH / 2;
    this.ball.vx = 0; this.ball.vy = 0; this.ball.free = 0;
    // The kickoff team's forward starts on the ball.
    const taker = this.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
    taker.x = this.ball.x - (kickoffTeam === 0 ? 22 : -22);
    taker.y = this.ball.y;
    this.ball.owner = taker;
  }

  homeSpotFor(player, kickoffTeam) {
    const spot = FORMATION[player.slot];
    const fx = player.team === 0 ? spot.x : 1 - spot.x;
    return {
      x: FIELD.pitchX + fx * FIELD.pitchW,
      y: FIELD.pitchY + spot.y * FIELD.pitchH,
    };
  }

  controlled() {
    // You control the Strikers: the owner when you have the ball, else the
    // Striker nearest the ball (the one who should press).
    if (this.ball.owner && this.ball.owner.team === 0) return this.ball.owner;
    let best = null; let bestD = Infinity;
    for (const p of this.players) {
      if (p.team !== 0 || p.role === 'GK') continue;
      const d = dist(p, this.ball);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  passBall(player, angle, power = BALL.passSpeed) {
    this.lastPassTeam = player.team;
    this.ball.owner = null;
    this.ball.free = 0.28;
    this.ball.vx = Math.cos(angle) * power;
    this.ball.vy = Math.sin(angle) * power;
    this.ball.x += Math.cos(angle) * (BALL.radius + 6);
    this.ball.y += Math.sin(angle) * (BALL.radius + 6);
    player.face = Math.cos(angle) >= 0 ? 1 : -1;
  }

  /** The human player's pass: to the best-placed team-mate in the aim cone. */
  humanPass(player, aim) {
    let best = null; let bestScore = -Infinity;
    for (const mate of this.players) {
      if (mate.team !== player.team || mate === player || mate.role === 'GK') continue;
      const a = Math.atan2(mate.y - player.y, mate.x - player.x);
      let diff = Math.abs(a - aim);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      const score = -diff * 2 + (mate.x - player.x) * (player.team === 0 ? 1 : -1) / 900;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    if (best) {
      const a = Math.atan2(best.y - player.y, best.x - player.x);
      const d = dist(player, best);
      this.passBall(player, a, clamp(d * 2.1, 320, 640));
    }
  }

  shootBall(player) {
    const dir = player.team === 0 ? 1 : -1;
    const goalX = dir === 1 ? FIELD.pitchX + FIELD.pitchW + 10 : FIELD.pitchX - 10;
    const midY = FIELD.pitchY + FIELD.pitchH / 2;
    // Aim for a corner, not at the keeper: just inside a post, either side
    // (the goal mouth's half-height is 74 and the ball's radius is 9, so a
    // corner offset of 56-65 still crosses the line inside the post).
    const corner = 56 + this.random() * 9;
    const aimY = midY + (this.random() < 0.5 ? -corner : corner);
    const a = Math.atan2(aimY - player.y, goalX - player.x);
    this.passBall(player, a, BALL.shootSpeed);
  }

  movePlayer(p, tx, ty, speed, dt) {
    const dx = tx - p.x; const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) { p.vx *= 0.6; p.vy *= 0.6; return; }
    const s = Math.min(speed, d / Math.max(dt, 0.001));
    p.vx = (dx / d) * s; p.vy = (dy / d) * s;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (Math.abs(p.vx) > 12) p.face = p.vx >= 0 ? 1 : -1;
    p.runPhase += dt * (Math.hypot(p.vx, p.vy) / 22);
  }

  aiControl(p, dt) {
    const ball = this.ball;
    const dir = p.team === 0 ? 1 : -1;
    if (p.role === 'GK') {
      if (ball.owner === p) {
        // Launch it upfield toward a team-mate instead of holding it.
        const mates = this.players.filter((m) => m.team === p.team && m.role === 'MF');
        const mate = mates[Math.floor(this.random() * mates.length)];
        const a = Math.atan2(mate.y - p.y, mate.x - p.x);
        this.passBall(p, a, 640);
        return;
      }
      const gx = FIELD.pitchX + (p.team === 0 ? 26 : FIELD.pitchW - 26);
      const gy = clamp(ball.y, FIELD.pitchY + FIELD.pitchH / 2 - 95, FIELD.pitchY + FIELD.pitchH / 2 + 95);
      // Reaction time: against a struck shot the keeper dives late, at half
      // speed, so a well-placed corner shot can beat him; against a rolling
      // ball he steps out at full speed and tidies it up.
      const ballSpeed = Math.hypot(ball.vx, ball.vy);
      const speed = ballSpeed > 430 ? PLAYER.keeperSpeed * 0.45 : PLAYER.keeperSpeed;
      this.movePlayer(p, gx, gy, speed, dt);
      return;
    }
    if (ball.owner === p) {
      // Carry the ball toward goal, then shoot in range or pass under pressure.
      const goalX = dir === 1 ? FIELD.pitchX + FIELD.pitchW : FIELD.pitchX;
      const dGoal = Math.abs(goalX - p.x);
      const pressure = this.players.some((q) => q.team !== p.team && dist(q, p) < 58);
      if (dGoal < 185) {
        // The AI shoots like a keen amateur, not a marksman: at the goal,
        // not threaded into a corner, and not at full power.
        const goalY = FIELD.pitchY + FIELD.pitchH / 2 + (this.random() - 0.5) * 104;
        const a = Math.atan2(goalY - p.y, goalX - p.x);
        this.passBall(p, a, 660);
        return;
      }
      if (pressure && this.random() < 0.015) {
        const mates = this.players.filter((m) => m.team === p.team && m !== p && m.role !== 'GK');
        const mate = mates[Math.floor(this.random() * mates.length)];
        const a = Math.atan2(mate.y - p.y, mate.x - p.x);
        this.passBall(p, a, clamp(dist(p, mate) * 2.1, 320, 620));
        return;
      }
      const dodge = Math.sin(p.runPhase * 0.7) * 60;
      this.movePlayer(p, goalX, FIELD.pitchY + FIELD.pitchH / 2 + dodge, PLAYER.aiSpeed, dt);
      return;
    }
    if (ball.owner && ball.owner.team === p.team) {
      // Support: hold formation, pushed up toward the attack.
      const spot = this.homeSpot(p);
      this.movePlayer(p, spot.x + dir * 42, spot.y, PLAYER.aiSpeed * 0.82, dt);
      return;
    }
    if (ball.owner && ball.owner.team !== p.team) {
      // The nearest two press the carrier; the rest fall back to formation.
      const chasers = this.players
        .filter((q) => q.team === p.team && q.role !== 'GK')
        .sort((a, b) => dist(a, ball) - dist(b, ball));
      if (chasers[0] === p || chasers[1] === p) {
        this.movePlayer(p, ball.x, ball.y, PLAYER.aiSpeed * 1.04, dt);
      } else {
        const spot = this.homeSpot(p);
        this.movePlayer(p, spot.x, spot.y, PLAYER.aiSpeed * 0.85, dt);
      }
      return;
    }
    // Loose ball: the nearest outfield player on each side races for it.
    const mine = this.players
      .filter((q) => q.team === p.team && q.role !== 'GK')
      .sort((a, b) => dist(a, ball) - dist(b, ball))[0];
    if (mine === p) this.movePlayer(p, ball.x, ball.y, PLAYER.aiSpeed, dt);
    else { const spot = this.homeSpot(p); this.movePlayer(p, spot.x, spot.y, PLAYER.aiSpeed * 0.7, dt); }
  }

  /**
   * Advance one step. `input` steers the human-controlled Striker:
   * {x, y, sprint, pass, shoot, aim}. Returns EVENT_* flags raised this step.
   */
  step(dt, input) {
    let events = 0;
    if (this.over) return events;
    if (this.celebration > 0) {
      this.celebration -= dt;
      for (const p of this.players) { p.vx *= 0.8; p.vy *= 0.8; p.runPhase += dt * 6; }
      if (this.celebration <= 0) this.resetPositions(1 - this.lastScorer);
      return events;
    }
    this.clock = Math.max(0, this.clock - dt);
    if (this.clock <= 0) { this.over = true; return EVENT_WHISTLE; }

    const human = this.controlled();
    for (const p of this.players) {
      if (p === human) {
        const sprint = input.sprint && p.stamina > 4;
        if (sprint && (input.x !== 0 || input.y !== 0)) p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * dt);
        else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
        const speed = sprint ? PLAYER.sprintSpeed : PLAYER.speed;
        p.vx = input.x * speed; p.vy = input.y * speed;
        p.x = clamp(p.x + p.vx * dt, FIELD.pitchX + 12, FIELD.pitchX + FIELD.pitchW - 12);
        p.y = clamp(p.y + p.vy * dt, FIELD.pitchY + 12, FIELD.pitchY + FIELD.pitchH - 12);
        if (input.x !== 0) p.face = input.x > 0 ? 1 : -1;
        p.runPhase += dt * (Math.hypot(p.vx, p.vy) / 22);
        if (this.ball.owner === p && input.pass) this.humanPass(p, input.aim);
        else if (this.ball.owner === p && input.shoot) this.shootBall(p);
      } else {
        this.aiControl(p, dt);
        p.x = clamp(p.x, FIELD.pitchX + 10, FIELD.pitchX + FIELD.pitchW - 10);
        p.y = clamp(p.y, FIELD.pitchY + 10, FIELD.pitchY + FIELD.pitchH - 10);
      }
    }

    // Ball: dribbled by its owner, or rolling free.
    const ball = this.ball;
    if (ball.owner) {
      const o = ball.owner;
      ball.x = o.x + o.face * BALL.dribbleOffset;
      ball.y = o.y + Math.sin(o.runPhase) * 3;
      ball.vx = o.vx; ball.vy = o.vy;
      // Tackling: an opponent who gets goal-side close can win the ball,
      // with a short cooldown so possession does not flicker every step.
      this.tackleCooldown = Math.max(0, (this.tackleCooldown ?? 0) - dt);
      if (this.tackleCooldown <= 0) {
        for (const p of this.players) {
          if (p.team === o.team || p.role === 'GK') continue;
          if (dist(p, ball) < PLAYER.radius + BALL.radius + 3 && this.random() < 0.03) {
            ball.owner = p;
            this.tackleCooldown = 0.6;
            break;
          }
        }
      }
    } else {
      if (ball.free > 0) ball.free -= dt;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      const decay = Math.exp(-BALL.friction * dt);
      ball.vx *= decay; ball.vy *= decay;
      // The keeper and any outfield player can gather a slow loose ball;
      // a fast one is tackled away only by getting a body in its path.
      for (const p of this.players) {
        if (dist(p, ball) < PLAYER.radius + BALL.radius - 2) {
          const speed = Math.hypot(ball.vx, ball.vy);
          if (p.role !== 'GK' && speed > 430) {
            // A block, not a capture: a struck shot bounces off a defender
            // and stays live for the rebound.
            ball.vx = -ball.vx * 0.22;
            ball.vy = ball.vy * 0.4 + (this.random() - 0.5) * 260;
            ball.x += ball.vx * dt * 3;
            ball.free = 0.12;
          } else if (p.role === 'GK' && speed > 430) {
            // A parry: the keeper knocks a hard shot back into play.
            ball.vx = -ball.vx * 0.45; ball.vy = (this.random() - 0.5) * 320;
            ball.x += ball.vx * dt * 3;
          } else if (ball.free <= 0 || p.team === this.lastPassTeam) {
            ball.owner = p; ball.vx = 0; ball.vy = 0;
          }
          break;
        }
      }
      if (!ball.owner) {
        const midY = FIELD.pitchY + FIELD.pitchH / 2;
        const inMouth = Math.abs(ball.y - midY) < FIELD.goalH / 2;
        // The centre of the ball crossing the line is the goal: the clamp
        // below keeps a rolling ball one radius inside the pitch, so the
        // check must be against the line itself, not past it.
        if (ball.x < FIELD.pitchX && inMouth) { this.goal(1); return EVENT_GOAL; }
        if (ball.x > FIELD.pitchX + FIELD.pitchW && inMouth) { this.goal(0); return EVENT_GOAL; }
        ball.x = clamp(ball.x, FIELD.pitchX + BALL.radius, FIELD.pitchX + FIELD.pitchW - BALL.radius);
        if (ball.y < FIELD.pitchY + BALL.radius || ball.y > FIELD.pitchY + FIELD.pitchH - BALL.radius) {
          ball.vy = -ball.vy; ball.y = clamp(ball.y, FIELD.pitchY + BALL.radius, FIELD.pitchY + FIELD.pitchH - BALL.radius);
        }
      }
    }
    return events;
  }

  goal(team) {
    this.score[team] += 1;
    this.lastScorer = team;
    this.celebration = 2.6;
    this.ball.owner = null;
  }
}
