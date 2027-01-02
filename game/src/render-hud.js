// Polar Curl — compact scoreboard, dark action plate, shot controls and clean scorecard.
import { VIEW, TEAMS, POLARITY, WEIGHTS, ENDS, clamp } from './config.js';
import { currentTeam } from './state.js';

// HUD occupies only the margins above/below the arena: the sheet (y 152..568) and its
// boards (y 130..590) are never overlapped by any HUD element or banner.
export const HUD = { top: 64, strip: 20, bottom: 664, bannerTop: 596, bannerBottom: 656 };

function box(ctx, x, y, w, h, fill, stroke, radius = 10) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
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
  ctx.fillStyle = 'rgba(7,16,29,0.95)';
  ctx.fillRect(0, 0, VIEW.width, HUD.top);
  ctx.fillStyle = '#d9a44f';
  ctx.fillRect(0, HUD.top - 2, VIEW.width, 2);

  ctx.fillStyle = TEAMS.cinder.body;
  ctx.beginPath();
  ctx.arc(38, 34, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'CINDER', 55, 21, 16, '#ffd0c4', 900);
  text(ctx, 'YOU', 55, 44, 11, '#ff9f8d', 700);
  text(ctx, String(state.scores.cinder), 220, 33, 40, '#ffffff', 900, 'right');

  text(ctx, `END ${state.end} / ${state.endTotal}`, 640, 18, 19, '#f5d38a', 900, 'center');
  ctx.fillStyle = TEAMS[state.hammer].body;
  ctx.beginPath();
  ctx.arc(548, 46, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `HAMMER  ${TEAMS[state.hammer].name}`, 562, 47, 12, '#e8f1fb', 800, 'left');

  text(ctx, String(state.scores.north), 1060, 33, 40, '#ffffff', 900, 'left');
  text(ctx, 'NORTH', 1226, 21, 16, '#bfe5ff', 900, 'right');
  text(ctx, 'AI SKIP', 1226, 44, 11, '#7cc8ff', 700, 'right');
  ctx.fillStyle = TEAMS.north.body;
  ctx.beginPath();
  ctx.arc(1246, 34, 9, 0, Math.PI * 2);
  ctx.fill();
  drawMuteButton(ctx, state);
  ctx.restore();
}

function drawMuteButton(ctx, state) {
  const b = state.ui.mute;
  box(ctx, b.x, b.y, b.w, b.h, state.muted ? 'rgba(90,30,34,0.85)' : 'rgba(22,48,72,0.9)', state.muted ? '#ff8d76' : '#7cc8ff', 9);
  // Speaker icon.
  ctx.fillStyle = state.muted ? '#ff8d76' : '#dff2ff';
  ctx.beginPath();
  ctx.moveTo(b.x + 16, b.y + 21);
  ctx.lineTo(b.x + 24, b.y + 21);
  ctx.lineTo(b.x + 32, b.y + 14);
  ctx.lineTo(b.x + 32, b.y + 38);
  ctx.lineTo(b.x + 24, b.y + 31);
  ctx.lineTo(b.x + 16, b.y + 31);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = state.muted ? '#ff8d76' : '#dff2ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (state.muted) {
    ctx.moveTo(b.x + 38, b.y + 19);
    ctx.lineTo(b.x + 48, b.y + 33);
    ctx.moveTo(b.x + 48, b.y + 19);
    ctx.lineTo(b.x + 38, b.y + 33);
  } else {
    ctx.arc(b.x + 32, b.y + 26, 10, -0.9, 0.9);
    ctx.moveTo(b.x + 38, b.y + 15);
    ctx.arc(b.x + 32, b.y + 26, 16, -0.85, 0.85);
  }
  ctx.stroke();
  text(ctx, state.muted ? 'SOUND OFF' : 'SOUND ON', b.x + 54, b.y + 26, 11.5, state.muted ? '#ffb5a6' : '#cde7ff', 800);
}

export function drawLineScore(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(11,24,40,0.94)';
  ctx.fillRect(0, HUD.top, VIEW.width, HUD.strip);
  const cell = 34;
  const startX = 640 - (ENDS * cell) / 2;
  for (let i = 0; i < ENDS; i++) {
    const x = startX + i * cell;
    ctx.fillStyle = i + 1 === state.end ? 'rgba(217,164,79,0.3)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, HUD.top + 2, cell - 2, HUD.strip - 4);
    const c = state.lineScore.cinder[i];
    const n = state.lineScore.north[i];
    text(ctx, c === undefined ? '·' : String(c), x + 9, HUD.top + 12, 12, '#ff9f8d', 800, 'center');
    text(ctx, n === undefined ? '·' : String(n), x + 23, HUD.top + 12, 12, '#7cc8ff', 800, 'center');
  }
  ctx.restore();
}

export function drawActionBanner(ctx, state) {
  const b = state.banner;
  if (!b || state.clock > b.until || state.presentation?.cleanFinal) return;
  const fadeOut = clamp((b.until - state.clock) / 0.35, 0, 1);
  const fadeIn = b.until > 1000 ? 1 : clamp((state.clock - (b.until - 3.4)) / 0.2, 0, 1);
  const fade = Math.min(fadeIn, fadeOut);
  if (fade <= 0) return;
  ctx.save();
  ctx.globalAlpha = fade;
  // Dark plate: subtitles and headline stay crisp, no black outline spikes on the ice.
  box(ctx, 300, HUD.bannerTop, 680, HUD.bannerBottom - HUD.bannerTop, 'rgba(7,16,29,0.94)', '#d9a44f', 10);
  text(ctx, b.title, 640, HUD.bannerTop + 23, 29, '#fff3cf', 900, 'center');
  if (b.sub) text(ctx, b.sub, 640, HUD.bannerTop + 48, 13, '#f5c977', 800, 'center');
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
  const y = HUD.bottom + 5;
  const h = 42;

  WEIGHTS.forEach((w, i) => {
    const x = 18 + i * 132;
    const sel = state.weightIndex === i;
    box(ctx, x, y, 124, h, sel ? 'rgba(217,164,79,0.26)' : 'rgba(255,255,255,0.05)', sel ? '#f5c977' : 'rgba(255,255,255,0.12)', 8);
    text(ctx, w.key, x + 11, y + 21, 16, '#f5c977', 900);
    text(ctx, w.label, x + 32, y + 21, 15, sel ? '#ffffff' : '#b9cde0', 900);
    ctx.fillStyle = sel ? '#f5c977' : 'rgba(255,255,255,0.25)';
    ctx.fillRect(x + 32, y + 34, (w.speed / 500) * 78, 3);
  });

  // Pole label with the actual rule, so "+" is never mistaken for "attract".
  const pol = POLARITY[state.polarity];
  box(ctx, 554, y, 296, h, 'rgba(10,22,38,0.94)', pol.color, 8);
  ctx.fillStyle = pol.color;
  ctx.beginPath();
  ctx.arc(575, y + 21, 12, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, pol.glyph, 575, y + 22, 20, '#08121f', 900, 'center');
  text(ctx, `PÔLE ${pol.glyph}`, 594, y + 15, 17, pol.color, 900);
  text(ctx, 'OPPOSITES ATTRACT · SAME REPEL', 594, y + 32, 10.5, '#b9cde0', 700);
  text(ctx, 'Q/E', 836, y + 21, 12, '#9eb5ca', 700, 'right');

  box(ctx, 862, y, 148, h, 'rgba(10,22,38,0.94)', 'rgba(255,255,255,0.2)', 8);
  text(ctx, state.curlSign < 0 ? 'CURL ↖' : 'CURL ↗', 877, y + 21, 16, '#e8f1fb', 900);
  text(ctx, 'Z/X', 996, y + 21, 12, '#9eb5ca', 700, 'right');

  box(ctx, 1022, y, 240, h, state.sweeping ? 'rgba(255,183,77,0.3)' : 'rgba(10,22,38,0.94)', state.sweeping ? '#ffb74d' : 'rgba(255,255,255,0.2)', 8);
  const prompt = state.phase === 'delivery'
    ? (state.sweeping ? 'SWEEPING!  SPACE' : 'HOLD SPACE / DRAG')
    : state.phase === 'aim'
      ? (playerTurn ? 'ENTER / CLICK TO THROW' : 'AI SKIP IS THINKING')
      : state.phase === 'settle' ? 'STONE IN MOTION' : 'END COMPLETE';
  text(ctx, prompt, 1142, y + 21, 15, playerTurn || state.sweeping ? '#ffe3a8' : '#dbe9f6', 900, 'center');
  ctx.restore();
}

export function drawEndOverlay(ctx, state) {
  if (state.phase !== 'end' && state.phase !== 'match') return;
  ctx.save();
  box(ctx, 112, 150, 622, 402, 'rgba(7,16,29,0.96)', '#d9a44f', 18);
  const isMatch = state.phase === 'match';
  const x = 146;
  const cx = 423;
  text(ctx, isMatch ? 'FINAL SCORECARD' : `END ${state.end} SCORECARD`, cx, 194, 31, '#f5d38a', 900, 'center');

  if (isMatch) {
    const winner = state.scores.cinder >= state.scores.north ? 'CINDER' : 'NORTH';
    text(ctx, `${winner} WINS`, cx, 252, 46, '#ffffff', 900, 'center');
    text(ctx, `${state.scores.cinder}  —  ${state.scores.north}`, cx, 308, 56, '#f5d38a', 900, 'center');
  } else {
    const result = state.lastEnd;
    text(ctx, result?.winner ? `${TEAMS[result.winner].name} +${result.points}` : 'BLANK END', cx, 260, 42, '#ffffff', 900, 'center');
    text(ctx, `HAMMER: ${TEAMS[state.hammer].name}`, cx, 308, 20, '#f5d38a', 800, 'center');
  }

  const colW = 66;
  text(ctx, 'TEAM', x, 368, 15, '#9fb6cc', 800);
  for (let i = 0; i < ENDS; i++) text(ctx, String(i + 1), x + 110 + i * colW, 368, 15, '#9fb6cc', 800, 'center');
  text(ctx, 'TOT', x + 110 + ENDS * colW + 12, 368, 15, '#f5d38a', 900, 'center');

  for (const [row, team] of ['cinder', 'north'].entries()) {
    const y = 406 + row * 42;
    ctx.fillStyle = row === 0 ? 'rgba(200,52,60,0.18)' : 'rgba(34,105,201,0.18)';
    ctx.fillRect(x - 10, y - 18, 576, 36);
    text(ctx, TEAMS[team].name, x, y, 18, TEAMS[team].light, 900);
    for (let i = 0; i < ENDS; i++) {
      const v = state.lineScore[team][i];
      if (v !== undefined) text(ctx, String(v), x + 110 + i * colW, y, 20, '#ffffff', 900, 'center');
    }
    text(ctx, String(state.scores[team]), x + 110 + ENDS * colW + 12, y, 24, '#f5d38a', 900, 'center');
  }
  text(ctx, isMatch ? 'PRESS ENTER TO PLAY AGAIN' : 'PRESS ENTER FOR NEXT END', cx, 522, 16, '#f4c978', 800, 'center');
  ctx.restore();
}
