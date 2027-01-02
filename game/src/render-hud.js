// Polar Curl — compact HUD in the arena margins, framed sound toggle,
// and a horizontal scorecard below the rink so the whole sheet stays visible.
import { VIEW, TEAMS, POLARITY, WEIGHTS, ENDS, clamp } from './config.js';
import { currentTeam } from './state.js';

// The sheet spans y 152..568 and its boards y 130..590.
// Every HUD band stays outside that arena rectangle.
export const HUD = { top: 60, strip: 18, bottom: 666, bannerTop: 596, bannerBottom: 656 };

function box(ctx, x, y, w, h, fill, stroke, radius = 8) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, size, color, weight = 800, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawTopHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,16,29,0.94)';
  ctx.fillRect(0, 0, VIEW.width, HUD.top);
  ctx.fillStyle = '#d9a44f';
  ctx.fillRect(0, HUD.top - 2, VIEW.width, 2);

  // Cinder (player)
  ctx.fillStyle = TEAMS.cinder.body;
  ctx.beginPath();
  ctx.arc(26, 24, 7, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'CINDER', 42, 18, 14, '#ffd0c4', 900);
  text(ctx, 'YOU', 42, 39, 10, '#ff9f8d', 700);
  text(ctx, String(state.scores.cinder), 188, 30, 34, '#ffffff', 900, 'right');

  // Center: end and hammer
  text(ctx, `END ${state.end} / ${state.endTotal}`, 640, 16, 17, '#f5d38a', 900, 'center');
  ctx.fillStyle = TEAMS[state.hammer].body;
  ctx.beginPath();
  ctx.arc(546, 43, 5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `HAMMER  ${TEAMS[state.hammer].name}`, 560, 44, 11.5, '#e8f1fb', 800, 'left');

  // North (AI skip)
  text(ctx, String(state.scores.north), 1092, 30, 34, '#ffffff', 900, 'left');
  text(ctx, 'NORTH', 1236, 18, 14, '#bfe5ff', 900, 'right');
  text(ctx, 'AI SKIP', 1236, 39, 10, '#7cc8ff', 700, 'right');
  ctx.fillStyle = TEAMS.north.body;
  ctx.beginPath();
  ctx.arc(1252, 24, 7, 0, Math.PI * 2);
  ctx.fill();
  drawMuteButton(ctx, state);
  ctx.restore();
}

function drawMuteButton(ctx, state) {
  const b = state.ui.mute;
  box(ctx, b.x, b.y, b.w, b.h,
    state.muted ? 'rgba(90,30,34,0.9)' : 'rgba(18,42,66,0.95)',
    state.muted ? '#ff8d76' : '#7cc8ff', 8);
  // Speaker icon, tucked inside the left edge of the frame.
  ctx.fillStyle = state.muted ? '#ff8d76' : '#dff2ff';
  ctx.beginPath();
  ctx.moveTo(b.x + 10, b.y + 17);
  ctx.lineTo(b.x + 17, b.y + 17);
  ctx.lineTo(b.x + 24, b.y + 11);
  ctx.lineTo(b.x + 24, b.y + 31);
  ctx.lineTo(b.x + 17, b.y + 25);
  ctx.lineTo(b.x + 10, b.y + 25);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = state.muted ? '#ff8d76' : '#dff2ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (state.muted) {
    ctx.moveTo(b.x + 29, b.y + 16);
    ctx.lineTo(b.x + 37, b.y + 27);
    ctx.moveTo(b.x + 37, b.y + 16);
    ctx.lineTo(b.x + 29, b.y + 27);
  } else {
    ctx.arc(b.x + 24, b.y + 21, 8, -0.9, 0.9);
    ctx.moveTo(b.x + 29, b.y + 12);
    ctx.arc(b.x + 24, b.y + 21, 13, -0.85, 0.85);
  }
  ctx.stroke();
  // Label stays fully inside the frame.
  text(ctx, state.muted ? 'SOUND OFF' : 'SOUND ON', b.x + 45, b.y + b.h / 2, 11,
    state.muted ? '#ffb5a6' : '#cde7ff', 800);
}

export function drawLineScore(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(11,24,40,0.94)';
  ctx.fillRect(0, HUD.top, VIEW.width, HUD.strip);
  const cell = 30;
  const startX = 640 - (ENDS * cell) / 2;
  for (let i = 0; i < ENDS; i++) {
    const x = startX + i * cell;
    ctx.fillStyle = i + 1 === state.end ? 'rgba(217,164,79,0.32)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, HUD.top + 1, cell - 2, HUD.strip - 2);
    const c = state.lineScore.cinder[i];
    const n = state.lineScore.north[i];
    text(ctx, c === undefined ? '·' : String(c), x + 8, HUD.top + 5.5, 9, '#ff9f8d', 800, 'center');
    text(ctx, n === undefined ? '·' : String(n), x + 20, HUD.top + 13, 9, '#7cc8ff', 800, 'center');
  }
  ctx.restore();
}

export function drawActionBanner(ctx, state) {
  const b = state.banner;
  if (!b || state.clock > b.until || state.presentation?.cleanFinal || state.phase === 'end' || state.phase === 'match') return;
  const fadeOut = clamp((b.until - state.clock) / 0.35, 0, 1);
  const fadeIn = b.until > 1000 ? 1 : clamp((state.clock - (b.until - 3.4)) / 0.2, 0, 1);
  const fade = Math.min(fadeIn, fadeOut);
  if (fade <= 0) return;
  ctx.save();
  ctx.globalAlpha = fade;
  box(ctx, 320, HUD.bannerTop, 640, HUD.bannerBottom - HUD.bannerTop, 'rgba(7,16,29,0.94)', '#d9a44f', 10);
  text(ctx, b.title, 640, HUD.bannerTop + 22, 27, '#fff3cf', 900, 'center');
  if (b.sub) text(ctx, b.sub, 640, HUD.bannerTop + 47, 12.5, '#f5c977', 800, 'center');
  ctx.restore();
}

export function drawBottomControls(ctx, state) {
  if (state.presentation?.cleanFinal) return;
  ctx.save();
  ctx.fillStyle = 'rgba(7,16,29,0.96)';
  ctx.fillRect(0, HUD.bottom, VIEW.width, VIEW.height - HUD.bottom);
  ctx.fillStyle = '#d9a44f';
  ctx.fillRect(0, HUD.bottom, VIEW.width, 2);
  const playerTurn = state.phase === 'aim' && currentTeam(state) === state.playerTeam;
  const y = HUD.bottom + 6;
  const h = 42;

  WEIGHTS.forEach((w, i) => {
    const x = 14 + i * 124;
    const sel = state.weightIndex === i;
    box(ctx, x, y, 116, h, sel ? 'rgba(217,164,79,0.26)' : 'rgba(255,255,255,0.05)', sel ? '#f5c977' : 'rgba(255,255,255,0.12)', 7);
    text(ctx, w.key, x + 10, y + 21, 14, '#f5c977', 900);
    text(ctx, w.label, x + 29, y + 21, 13.5, sel ? '#ffffff' : '#b9cde0', 900);
    ctx.fillStyle = sel ? '#f5c977' : 'rgba(255,255,255,0.25)';
    ctx.fillRect(x + 29, y + 34, (w.speed / 500) * 74, 3);
  });

  // Pole label with the actual rule, so "+" is never mistaken for "attract".
  const pol = POLARITY[state.polarity];
  box(ctx, 514, y, 268, h, 'rgba(10,22,38,0.94)', pol.color, 7);
  ctx.fillStyle = pol.color;
  ctx.beginPath();
  ctx.arc(534, y + 21, 11, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, pol.glyph, 534, y + 22, 18, '#08121f', 900, 'center');
  text(ctx, `PÔLE ${pol.glyph}`, 552, y + 15, 15, pol.color, 900);
  text(ctx, 'OPPOSITES ATTRACT · SAME REPEL', 552, y + 32, 9.5, '#b9cde0', 700);
  text(ctx, 'Q/E', 772, y + 21, 11, '#9eb5ca', 700, 'right');

  box(ctx, 790, y, 128, h, 'rgba(10,22,38,0.94)', 'rgba(255,255,255,0.2)', 7);
  text(ctx, state.curlSign < 0 ? 'CURL ↖' : 'CURL ↗', 802, y + 21, 14, '#e8f1fb', 900);
  text(ctx, 'Z/X', 908, y + 21, 11, '#9eb5ca', 700, 'right');

  box(ctx, 926, y, 340, h, state.sweeping ? 'rgba(255,183,77,0.3)' : 'rgba(10,22,38,0.94)', state.sweeping ? '#ffb74d' : 'rgba(255,255,255,0.2)', 7);
  const prompt = state.phase === 'delivery'
    ? (state.sweeping ? 'SWEEPING!  SPACE' : 'HOLD SPACE / DRAG')
    : state.phase === 'aim'
      ? (playerTurn ? 'ENTER / CLICK TO THROW' : 'AI SKIP IS THINKING')
      : state.phase === 'settle' ? 'STONE IN MOTION' : 'END COMPLETE';
  text(ctx, prompt, 1096, y + 21, 13.5, playerTurn || state.sweeping ? '#ffe3a8' : '#dbe9f6', 900, 'center');
  ctx.restore();
}

export function drawEndOverlay(ctx, state) {
  if (state.phase !== 'end' && state.phase !== 'match') return;
  // Horizontal scorecard in the lower margin (y 596..712): never hides the sheet or house.
  ctx.save();
  box(ctx, 40, 596, 1200, 116, 'rgba(7,16,29,0.96)', '#d9a44f', 12);

  const isMatch = state.phase === 'match';
  text(ctx, isMatch ? 'FINAL SCORECARD' : `END ${state.end} SCORECARD`, 68, 619, 19, '#f5d38a', 900);
  if (isMatch) {
    const winner = state.scores.cinder >= state.scores.north ? 'CINDER' : 'NORTH';
    text(ctx, `${winner} WINS`, 68, 654, 28, '#ffffff', 900);
    text(ctx, `${state.scores.cinder}  —  ${state.scores.north}`, 68, 686, 25, '#f5d38a', 900);
  } else {
    const result = state.lastEnd;
    text(ctx, result?.winner ? `${TEAMS[result.winner].name} +${result.points}` : 'BLANK END', 68, 654, 25, '#ffffff', 900);
    text(ctx, `HAMMER: ${TEAMS[state.hammer].name}`, 68, 685, 14, '#f5d38a', 800);
  }

  // Compact ends table on the right.
  const x0 = 440;
  const colW = 82;
  text(ctx, 'TEAM', x0, 619, 12, '#9fb6cc', 800);
  for (let i = 0; i < ENDS; i++) text(ctx, String(i + 1), x0 + 100 + i * colW, 619, 12, '#9fb6cc', 800, 'center');
  text(ctx, 'TOT', x0 + 100 + ENDS * colW + 16, 619, 12, '#f5d38a', 900, 'center');

  for (const [row, team] of ['cinder', 'north'].entries()) {
    const y = 657 + row * 36;
    ctx.fillStyle = row === 0 ? 'rgba(200,52,60,0.2)' : 'rgba(34,105,201,0.2)';
    ctx.fillRect(x0 - 12, y - 16, 100 + ENDS * colW + 54, 32);
    text(ctx, TEAMS[team].name, x0, y, 15, TEAMS[team].light, 900);
    for (let i = 0; i < ENDS; i++) {
      const v = state.lineScore[team][i];
      if (v !== undefined) text(ctx, String(v), x0 + 100 + i * colW, y, 17, '#ffffff', 900, 'center');
    }
    text(ctx, String(state.scores[team]), x0 + 100 + ENDS * colW + 16, y, 20, '#f5d38a', 900, 'center');
  }
  text(ctx, isMatch ? 'PRESS ENTER TO PLAY AGAIN' : 'PRESS ENTER FOR NEXT END', 68, 704, 10, '#f4c978', 800);
  ctx.restore();
}
