// Polar Curl — bold scoreboard, action banner, shot controls and end scorecard.
import { VIEW, RINK, TEAMS, POLARITY, WEIGHTS, ENDS, clamp } from './config.js';
import { currentTeam } from './state.js';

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
  ctx.fillStyle = 'rgba(7,16,29,0.94)';
  ctx.fillRect(0, 0, VIEW.width, 100);
  ctx.fillStyle = '#d9a44f';
  ctx.fillRect(0, 98, VIEW.width, 3);

  // Cinder (player) score.
  ctx.fillStyle = TEAMS.cinder.body;
  ctx.beginPath();
  ctx.arc(42, 42, 11, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'CINDER', 62, 34, 20, '#ffd0c4', 900);
  text(ctx, 'YOU', 62, 62, 13, '#ff9f8d', 700);
  text(ctx, String(state.scores.cinder), 236, 50, 62, '#ffffff', 900, 'right');

  // Center end + hammer.
  text(ctx, `END ${state.end} / ${state.endTotal}`, 640, 34, 28, '#f5d38a', 900, 'center');
  const hammerTeam = TEAMS[state.hammer];
  ctx.fillStyle = hammerTeam.body;
  ctx.beginPath();
  ctx.arc(540, 72, 8, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `HAMMER  ${hammerTeam.name}`, 558, 73, 17, '#e8f1fb', 800, 'left');

  // North (AI) score.
  text(ctx, String(state.scores.north), 1044, 50, 62, '#ffffff', 900, 'left');
  text(ctx, 'NORTH', 1218, 34, 20, '#bfe5ff', 900, 'right');
  text(ctx, 'AI SKIP', 1218, 62, 13, '#7cc8ff', 700, 'right');
  ctx.fillStyle = TEAMS.north.body;
  ctx.beginPath();
  ctx.arc(1238, 42, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawLineScore(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(11,24,40,0.92)';
  ctx.fillRect(0, 101, VIEW.width, 30);
  const cell = 36;
  const startX = 640 - (ENDS * cell) / 2;
  for (let i = 0; i < ENDS; i++) {
    const x = startX + i * cell;
    ctx.fillStyle = i + 1 === state.end ? 'rgba(217,164,79,0.28)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, 104, cell - 2, 24);
    const c = state.lineScore.cinder[i];
    const n = state.lineScore.north[i];
    text(ctx, c === undefined ? '·' : String(c), x + 10, 116, 14, '#ff9f8d', 800, 'center');
    text(ctx, n === undefined ? '·' : String(n), x + 25, 116, 14, '#7cc8ff', 800, 'center');
  }
  ctx.restore();
}

export function drawActionBanner(ctx, state) {
  const b = state.banner;
  if (!b || state.clock > b.until) return;
  const fadeOut = clamp((b.until - state.clock) / 0.35, 0, 1);
  const fadeIn = b.until > 1000 ? 1 : clamp((state.clock - (b.until - 3.4)) / 0.2, 0, 1);
  const fade = Math.min(fadeIn, fadeOut);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 14;
  ctx.font = '900 48px system-ui, -apple-system, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(6,14,25,0.92)';
  ctx.strokeText(b.title, 640, 614);
  ctx.fillStyle = '#fff3cf';
  ctx.fillText(b.title, 640, 614);
  if (b.sub) {
    ctx.shadowBlur = 6;
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillStyle = '#f4c978';
    ctx.fillText(b.sub, 640, 650);
  }
  ctx.restore();
}

export function drawBottomControls(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,16,29,0.96)';
  ctx.fillRect(0, 668, VIEW.width, 52);
  ctx.fillStyle = '#d9a44f';
  ctx.fillRect(0, 667, VIEW.width, 2);
  const playerTurn = state.phase === 'aim' && currentTeam(state) === state.playerTeam;

  // Weight selector.
  WEIGHTS.forEach((w, i) => {
    const x = 18 + i * 134;
    const sel = state.weightIndex === i;
    box(ctx, x, 674, 126, 40, sel ? 'rgba(217,164,79,0.26)' : 'rgba(255,255,255,0.05)', sel ? '#f5c977' : 'rgba(255,255,255,0.12)', 8);
    text(ctx, w.key, x + 12, 694, 17, '#f5c977', 900);
    text(ctx, w.label, x + 34, 694, 16, sel ? '#ffffff' : '#b9cde0', 900);
    ctx.fillStyle = sel ? '#f5c977' : 'rgba(255,255,255,0.25)';
    ctx.fillRect(x + 34, 706, (w.speed / 500) * 80, 3);
  });

  // Polarity toggle.
  const pol = POLARITY[state.polarity];
  box(ctx, 566, 674, 210, 40, 'rgba(10,22,38,0.9)', pol.color, 8);
  ctx.fillStyle = pol.color;
  ctx.beginPath();
  ctx.arc(590, 694, 13, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, pol.glyph, 590, 695, 21, '#08121f', 900, 'center');
  text(ctx, pol.name, 612, 694, 19, pol.color, 900);
  text(ctx, 'Q/E', 758, 694, 13, '#9eb5ca', 700, 'right');

  // Curl direction.
  box(ctx, 788, 674, 172, 40, 'rgba(10,22,38,0.9)', 'rgba(255,255,255,0.2)', 8);
  text(ctx, state.curlSign < 0 ? 'CURL ↖' : 'CURL ↗', 804, 694, 18, '#e8f1fb', 900);
  text(ctx, 'Z/X', 946, 694, 13, '#9eb5ca', 700, 'right');

  // Sweep / turn prompt.
  box(ctx, 972, 674, 290, 40, state.sweeping ? 'rgba(255,183,77,0.3)' : 'rgba(10,22,38,0.9)', state.sweeping ? '#ffb74d' : 'rgba(255,255,255,0.2)', 8);
  if (state.phase === 'delivery') {
    text(ctx, state.sweeping ? 'SWEEPING!  SPACE' : 'HOLD SPACE / DRAG', 1117, 694, 17, state.sweeping ? '#ffe3a8' : '#dbe9f6', 900, 'center');
  } else if (state.phase === 'aim') {
    text(ctx, playerTurn ? 'ENTER / CLICK TO THROW' : 'AI SKIP IS THINKING', 1117, 694, 16, playerTurn ? '#ffe3a8' : '#8fc5ff', 900, 'center');
  } else if (state.phase === 'settle') {
    text(ctx, 'STONE IN MOTION', 1117, 694, 16, '#cfe1f2', 900, 'center');
  } else {
    text(ctx, 'END COMPLETE', 1117, 694, 16, '#cfe1f2', 900, 'center');
  }
  ctx.restore();
}

export function drawEndOverlay(ctx, state) {
  if (state.phase !== 'end' && state.phase !== 'match') return;
  ctx.save();
  box(ctx, 112, 168, 622, 372, 'rgba(7,16,29,0.94)', '#d9a44f', 18);
  const isMatch = state.phase === 'match';
  const x = 146;
  const cx = 423;
  text(ctx, isMatch ? 'FINAL SCORECARD' : `END ${state.end} SCORECARD`, cx, 214, 32, '#f5d38a', 900, 'center');

  if (isMatch) {
    const winner = state.scores.cinder >= state.scores.north ? 'CINDER' : 'NORTH';
    text(ctx, `${winner} WINS`, cx, 270, 46, '#ffffff', 900, 'center');
    text(ctx, `${state.scores.cinder}  —  ${state.scores.north}`, cx, 324, 56, '#f5d38a', 900, 'center');
  } else {
    const result = state.lastEnd;
    text(
      ctx,
      result?.winner ? `${TEAMS[result.winner].name} +${result.points}` : 'BLANK END',
      cx,
      276,
      42,
      '#ffffff',
      900,
      'center',
    );
    text(ctx, `HAMMER: ${TEAMS[state.hammer].name}`, cx, 322, 20, '#f5d38a', 800, 'center');
  }

  // Line score grid.
  const colW = 66;
  text(ctx, 'TEAM', x, 378, 15, '#9fb6cc', 800);
  for (let i = 0; i < ENDS; i++) text(ctx, String(i + 1), x + 110 + i * colW, 378, 15, '#9fb6cc', 800, 'center');
  text(ctx, 'TOT', x + 110 + ENDS * colW + 12, 378, 15, '#f5d38a', 900, 'center');

  for (const [row, team] of ['cinder', 'north'].entries()) {
    const y = 416 + row * 42;
    ctx.fillStyle = row === 0 ? 'rgba(200,52,60,0.18)' : 'rgba(34,105,201,0.18)';
    ctx.fillRect(x - 10, y - 18, 576, 36);
    text(ctx, TEAMS[team].name, x, y, 18, TEAMS[team].light, 900);
    for (let i = 0; i < ENDS; i++) {
      const v = state.lineScore[team][i];
      if (v !== undefined) text(ctx, String(v), x + 110 + i * colW, y, 20, '#ffffff', 900, 'center');
    }
    text(ctx, String(state.scores[team]), x + 110 + ENDS * colW + 12, y, 24, '#f5d38a', 900, 'center');
  }
  text(ctx, isMatch ? 'PRESS ENTER TO PLAY AGAIN' : 'PRESS ENTER FOR NEXT END', cx, 508, 16, '#f4c978', 800, 'center');
  ctx.restore();
}
