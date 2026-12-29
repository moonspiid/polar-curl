// Polar Curl — sheet, oversized house, pebble texture and rink decor.
import { RINK, VIEW, mulberry32 } from './config.js';

let iceTexture = null;

function buildIceTexture() {
  const c = document.createElement('canvas');
  c.width = RINK.right - RINK.left;
  c.height = RINK.bottom - RINK.top;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, '#f2f9fd');
  grad.addColorStop(0.5, '#e3f0f8');
  grad.addColorStop(1, '#d5e8f5');
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);

  // Fine pebble grain: deterministic, no runtime randomness.
  const rng = mulberry32(424242);
  for (let i = 0; i < 4800; i++) {
    const x = rng() * c.width;
    const y = rng() * c.height;
    const r = 0.6 + rng() * 1.2;
    g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(105,155,195,0.13)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Long vertical sheen bands.
  for (let i = 0; i < 7; i++) {
    g.fillStyle = `rgba(255,255,255,${0.04 + (i % 2) * 0.035})`;
    g.fillRect(i * (c.width / 7), 0, c.width / 14, c.height);
  }
  return c;
}

function ring(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function drawEnvironment(ctx, state) {
  const bg = ctx.createRadialGradient(780, 300, 80, 640, 360, 900);
  bg.addColorStop(0, '#152b42');
  bg.addColorStop(0.55, '#0c1a2b');
  bg.addColorStop(1, '#060d17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Northern-light ribbons behind the rink.
  ctx.save();
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 3; i++) {
    const grad = ctx.createLinearGradient(0, 40 + i * 40, VIEW.width, 180 + i * 40);
    grad.addColorStop(0, 'rgba(60,230,200,0)');
    grad.addColorStop(0.35, i === 1 ? 'rgba(90,190,255,0.45)' : 'rgba(70,240,190,0.42)');
    grad.addColorStop(0.75, 'rgba(160,110,255,0.25)');
    grad.addColorStop(1, 'rgba(60,230,200,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 22 + i * 8;
    ctx.beginPath();
    ctx.moveTo(0, 90 + i * 38);
    ctx.bezierCurveTo(360, 20 + i * 45, 820, 180 + i * 25, VIEW.width, 60 + i * 36);
    ctx.stroke();
  }
  ctx.restore();

  // Warm arena boards around the ice.
  const bx = RINK.left - 22;
  const by = RINK.top - 22;
  const bw = RINK.right - RINK.left + 44;
  const bh = RINK.bottom - RINK.top + 44;
  ctx.fillStyle = '#162334';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#d7a354';
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.strokeStyle = 'rgba(255,220,160,0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 7, by + 7, bw - 14, bh - 14);

  if (!iceTexture) iceTexture = buildIceTexture();
  ctx.drawImage(iceTexture, RINK.left, RINK.top);
  ctx.strokeStyle = '#9cc2d8';
  ctx.lineWidth = 2;
  ctx.strokeRect(RINK.left, RINK.top, RINK.right - RINK.left, RINK.bottom - RINK.top);
}

export function drawSheetMarkings(ctx, state) {
  const { left, right, top, bottom, centerY, houseX, houseR, rings, hogX, backLine, launchX } = RINK;

  // Oversized house: ~2x the usual share of the frame.
  ctx.save();
  ring(ctx, houseX, centerY, houseR + 8, 'rgba(31,102,200,0.09)');
  ring(ctx, houseX, centerY, rings[0], '#2468c8', '#12438c');
  ring(ctx, houseX, centerY, rings[1], '#f3f9fd', '#b9d5e8');
  ring(ctx, houseX, centerY, rings[2], '#c8343c', '#8d1e27');
  ring(ctx, houseX, centerY, rings[3], '#f7fbfe', '#d9b15c');
  ring(ctx, houseX, centerY, 8, '#e8b64d');
  ctx.restore();

  // Tee line and center line.
  ctx.strokeStyle = 'rgba(40,80,120,0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, centerY);
  ctx.lineTo(right, centerY);
  ctx.moveTo(left + 55, top);
  ctx.lineTo(left + 55, bottom);
  ctx.stroke();

  // Hog line (bold gold) and back line (red).
  ctx.strokeStyle = '#e3a33b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hogX, top);
  ctx.lineTo(hogX, bottom);
  ctx.stroke();

  ctx.strokeStyle = '#c8343c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(backLine, top);
  ctx.lineTo(backLine, bottom);
  ctx.stroke();

  // Hack line and delivery markers.
  ctx.strokeStyle = 'rgba(40,80,120,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(launchX - 45, top);
  ctx.lineTo(launchX - 45, bottom);
  ctx.stroke();
  for (const dy of [-30, 30]) {
    ctx.fillStyle = '#2b3a4a';
    ctx.fillRect(launchX - 52, centerY + dy - 4, 26, 8);
  }

  // Predicted trajectory (real physics simulation) while player is aiming.
  if (state.predictedPath && state.predictedPath.length > 2) {
    ctx.save();
    ctx.setLineDash([11, 9]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = state.polarity === 1 ? 'rgba(255,181,82,0.9)' : 'rgba(45,225,215,0.9)';
    ctx.beginPath();
    ctx.moveTo(state.predictedPath[0].x, state.predictedPath[0].y);
    for (let i = 1; i < state.predictedPath.length; i++) ctx.lineTo(state.predictedPath[i].x, state.predictedPath[i].y);
    ctx.stroke();
    ctx.setLineDash([]);
    const last = state.predictedPath[state.predictedPath.length - 1];
    ring(ctx, last.x, last.y, 15, null, state.polarity === 1 ? '#ffb43c' : '#2ee1d5');
    ctx.restore();
  } else if (state.phase === 'aim' && state.aimX > launchX) {
    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = state.polarity === 1 ? 'rgba(255,175,55,0.85)' : 'rgba(45,225,215,0.85)';
    ctx.beginPath();
    ctx.moveTo(launchX + 26, centerY);
    ctx.lineTo(state.aimX, state.aimY);
    ctx.stroke();
    ctx.setLineDash([]);
    ring(ctx, state.aimX, state.aimY, 14, null, state.polarity === 1 ? '#ffb43c' : '#2ee1d5');
    ctx.restore();
  }
  if (state.presentation?.showReady && state.readyStone) {
    const s = state.readyStone;
    ctx.save();
    ctx.fillStyle = 'rgba(16,40,64,0.28)';
    ctx.beginPath();
    ctx.ellipse(s.x + 4, s.y + 6, RINK.stoneR, RINK.stoneR * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createRadialGradient(s.x - 7, s.y - 8, 3, s.x, s.y, RINK.stoneR);
    grad.addColorStop(0, '#ff9a7d');
    grad.addColorStop(0.45, '#c8343c');
    grad.addColorStop(1, '#7c1620');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x, s.y, RINK.stoneR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c1620';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(9,20,34,0.86)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffc552';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = '#ffc552';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', s.x, s.y + 1);
    ctx.restore();
  }
}
