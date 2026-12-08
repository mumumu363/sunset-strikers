// Sunset Strikers — all drawing. A sunset stadium: a crowd that bounces when
// a goal goes in, striped grass, painted boxes, two drawn goals, kit-wearing
// players with running legs, a ball with a motion trail, and a scoreboard
// with the match clock over the halfway line.

import { BALL, FIELD, FONT, PALETTE, PLAYER, TEAMS } from './config.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const crowdRandom = makeRandom(4242);
const CROWD = [];
for (let i = 0; i < 620; i += 1) {
  CROWD.push({
    x: 14 + crowdRandom() * 1252,
    y: 8 + crowdRandom() * 62,
    c: ['#ffd9a0', '#e88ca0', '#9fd8e8', '#f4f0ff', '#ffb35c', '#7fe0b2'][Math.floor(crowdRandom() * 6)],
    p: crowdRandom() * Math.PI * 2,
  });
}
const CONFETTI_COLORS = ['#ffc93c', '#ff7847', '#2e9bc6', '#7fe0b2', '#f4f0ff'];

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawCrowd(ctx, state, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.pitchY);
  grad.addColorStop(0, PALETTE.standDark);
  grad.addColorStop(1, PALETTE.standLight);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.pitchY - 6);
  const bounce = state.celebration > 0 ? Math.abs(Math.sin(time * 10)) * 5 : Math.sin(time * 1.4) * 1.2;
  for (const fan of CROWD) {
    ctx.fillStyle = fan.c;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - (Math.sin(time * 2 + fan.p) * 0.8 + bounce * ((fan.p % 1) * 0.7 + 0.4)), 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,10,36,0.85)';
  ctx.fillRect(0, FIELD.pitchY - 16, FIELD.width, 16);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('·  SUNSET BAY STADIUM  ·  MOCHI CUP FINAL  ·  SUNSET BAY STADIUM  ·', FIELD.width / 2, FIELD.pitchY - 4);
}

function drawPitch(ctx) {
  const { pitchX: x, pitchY: y, pitchW: w, pitchH: h } = FIELD;
  ctx.fillStyle = '#241536';
  ctx.fillRect(0, y - 6, FIELD.width, FIELD.height - y + 6);
  // Mowing stripes, alternating down the pitch.
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
    ctx.fillRect(x + (w / 12) * i, y, w / 12 + 1, h);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
  // Boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 132), y + h / 2 - 118, 132, 236);
    ctx.strokeRect(Math.min(gx, gx + dir * 52), y + h / 2 - 58, 52, 116);
    ctx.beginPath(); ctx.arc(gx + dir * 92, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}

function drawGoal(ctx, side) {
  const { pitchX: x, pitchY: y, pitchW: w, pitchH: h, goalH } = FIELD;
  const gx = side === 0 ? x - FIELD.goalW : x + w;
  const gy = y + h / 2 - goalH / 2;
  ctx.fillStyle = 'rgba(240,248,255,0.28)';
  ctx.fillRect(gx, gy, FIELD.goalW, goalH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(gx, gy, FIELD.goalW, goalH);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath(); ctx.moveTo(gx, gy + (goalH / 4) * i); ctx.lineTo(gx + FIELD.goalW, gy + (goalH / 4) * i); ctx.stroke();
  }
}

function drawPlayer(ctx, p, isHuman, time) {
  const team = TEAMS[p.team];
  const bob = Math.sin(p.runPhase * 2) * (Math.hypot(p.vx, p.vy) > 20 ? 2.2 : 0.6);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.strokeStyle = '#20242c';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  const legSwing = Math.sin(p.runPhase * 2) * 6;
  ctx.beginPath(); ctx.moveTo(p.x - 4, p.y + 6); ctx.lineTo(p.x - 4 + legSwing, p.y + 15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 4, p.y + 6); ctx.lineTo(p.x + 4 - legSwing, p.y + 15); ctx.stroke();
  // Body in the team kit, with a darker band and the shorts below.
  ctx.fillStyle = team.kit;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + bob - 2, 12.5, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team.kitDark;
  ctx.fillRect(p.x - 12.5, p.y + bob - 4, 25, 4.5);
  ctx.fillStyle = team.shorts;
  ctx.fillRect(p.x - 9, p.y + bob + 5, 18, 6);
  // Head.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob - 15, 6.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.arc(p.x, p.y + bob - 17.5, 6.4, Math.PI, Math.PI * 2); ctx.fill();
  if (p.role === 'GK') {
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(p.x - 12.5, p.y + bob - 6, 25, 3);
  }
  if (isHuman) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y + bob - 2, 19 + Math.sin(time * 5) * 1.6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 34 + bob); ctx.lineTo(p.x + 6, p.y - 34 + bob); ctx.lineTo(p.x, p.y - 26 + bob);
    ctx.closePath(); ctx.fill();
  }
}

function drawBall(ctx, ball, time) {
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ball.x - ball.vx * 0.05, ball.y - ball.vy * 0.05); ctx.lineTo(ball.x, ball.y); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 8, 9, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22242c';
  const spin = time * 4 + ball.x * 0.02;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(spin + i * 2.1) * 5, ball.y + Math.sin(spin + i * 2.1) * 5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, state) {
  const w = 430; const x = FIELD.width / 2 - w / 2; const y = 14;
  ctx.fillStyle = 'rgba(16,8,30,0.72)';
  rounded(ctx, x - 118, y + 6, 654, 40, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAMS[0].kit; ctx.font = `800 21px ${FONT}`;
  ctx.fillText('SUN', FIELD.width / 2 - 205, y + 34);
  ctx.fillStyle = TEAMS[1].kit; ctx.fillText('HAR', FIELD.width / 2 + 205, y + 34);
  ctx.fillStyle = PALETTE.text; ctx.font = `800 26px ${FONT}`;
  ctx.fillText(`${state.score[0]}  –  ${state.score[1]}`, FIELD.width / 2 - 55, y + 35);
  const mm = Math.floor(state.clock / 60);
  const ss = Math.floor(state.clock % 60).toString().padStart(2, '0');
  ctx.fillStyle = state.clock < 15 && !state.over ? '#ff6b5e' : PALETTE.gold;
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(`${mm}:${ss}`, FIELD.width / 2 + 92, y + 35);
}

function drawHud(ctx, state, human) {
  if (!human) return;
  const x = FIELD.pitchX; const y = FIELD.height - 26;
  ctx.fillStyle = 'rgba(16,8,30,0.66)';
  rounded(ctx, x, y - 14, 252, 24, 8); ctx.fill();
  ctx.fillStyle = '#5c4a72'; ctx.fillRect(x + 92, y - 8, 144, 11);
  ctx.fillStyle = human.stamina > 25 ? '#7fe0b2' : '#ff6b5e';
  ctx.fillRect(x + 92, y - 8, 144 * (human.stamina / PLAYER.staminaMax), 11);
  ctx.fillStyle = PALETTE.text; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('STAMINA', x + 10, y + 3);
  ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.muted; ctx.font = `600 13px ${FONT}`;
  ctx.fillText('Move WASD / Arrows · Sprint SHIFT · Pass SPACE · Shoot K or Click', FIELD.width - FIELD.pitchX, y + 3);
}

function banner(ctx, title, sub, color) {
  ctx.fillStyle = 'rgba(18,8,34,0.55)';
  ctx.fillRect(0, 250, FIELD.width, 190);
  ctx.fillStyle = color; ctx.textAlign = 'center';
  ctx.font = `900 84px ${FONT}`;
  ctx.fillText(title, FIELD.width / 2, 345);
  ctx.fillStyle = PALETTE.text; ctx.font = `600 24px ${FONT}`;
  ctx.fillText(sub, FIELD.width / 2, 395);
}

export function draw(ctx, state, screen, human, time) {
  ctx.fillStyle = PALETTE.sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawCrowd(ctx, state, time);
  drawPitch(ctx);
  drawGoal(ctx, 0); drawGoal(ctx, 1);
  // Players in y order so lower players overlap the ones behind them.
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === human, time);
  drawBall(ctx, state.ball, time);
  drawScoreboard(ctx, state);
  if (screen === SCREEN_PLAY) drawHud(ctx, state, human);

  if (state.celebration > 0) {
    banner(ctx, 'GOAL!', `${TEAMS[state.lastScorer].name} SCORE!`, state.lastScorer === 0 ? TEAMS[0].kit : TEAMS[1].kit);
    const rnd = makeRandom(99);
    for (let i = 0; i < 90; i += 1) {
      const cx = rnd() * FIELD.width;
      const cy = ((rnd() * 300 + time * (60 + rnd() * 90)) % 460) + 90;
      ctx.fillStyle = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      ctx.fillRect(cx, cy, 7, 4);
    }
  }
  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(24,10,44,0.62)';
    ctx.fillRect(0, 178, FIELD.width, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold; ctx.font = `900 76px ${FONT}`;
    ctx.fillText('SUNSET STRIKERS', FIELD.width / 2, 268);
    ctx.fillStyle = PALETTE.text; ctx.font = `700 30px ${FONT}`;
    ctx.fillText('vs  HARBOR BLUES  —  the Mochi Cup Final', FIELD.width / 2, 316);
    ctx.font = `600 21px ${FONT}`; ctx.fillStyle = PALETTE.muted;
    ctx.fillText('A full 6-a-side match in two minutes: pass, press, sprint and shoot.', FIELD.width / 2, 362);
    ctx.fillText('Move WASD / Arrows · Sprint SHIFT · Pass SPACE · Shoot K or Click', FIELD.width / 2, 396);
    ctx.fillStyle = PALETTE.gold; ctx.font = `800 24px ${FONT}`;
    ctx.fillText('Press ENTER or click to kick off', FIELD.width / 2, 446);
  }
  if (screen === SCREEN_OVER) {
    const won = state.score[0] > state.score[1];
    const drew = state.score[0] === state.score[1];
    banner(ctx, drew ? 'FULL TIME — DRAW' : won ? 'FULL TIME — YOU WIN!' : 'FULL TIME',
      `Sunset Strikers ${state.score[0]} – ${state.score[1]} Harbor Blues · Press ENTER to play again`,
      won ? PALETTE.gold : PALETTE.text);
  }
  const status = document.getElementById('status');
  if (status) status.textContent = `Sunset Strikers ${state.score[0]}, Harbor Blues ${state.score[1]}, ${Math.ceil(state.clock)} seconds left`;
}
