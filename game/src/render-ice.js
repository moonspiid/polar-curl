// Polar Curl — night arena, animated aurora, crowd, spotlights, ice reflections,
// sheet markings, pebble texture and oversized house.
import { RINK, VIEW, mulberry32 } from './config.js';

let iceTexture = null;
let decor = null;

function buildIceTexture() {
  const c = document.createElement('canvas');
  c.width = RINK.right - RINK.left;
  c.height = RINK.bottom - RINK.top;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, '#bdd6e8');
  grad.addColorStop(0.45, '#a9c7dd');
  grad.addColorStop(1, '#95b6d0');
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);

  // Fine pebble grain: deterministic, no runtime randomness.
  const rng = mulberry32(424242);
  for (let i = 0; i < 4800; i++) {
    const x = rng() * c.width;
    const y = rng() * c.height;
    const r = 0.6 + rng() * 1.2;
    g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.45)' : 'rgba(45,100,145,0.16)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Long vertical sheen bands (arena light reflected in the pebble).
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(255,255,255,${0.012 + (i % 2) * 0.012})`;
    g.fillRect(i * (c.width / 9), 0, c.width / 18, c.height);
  }
  // Fine horizontal resurfacing passes.
  g.strokeStyle = 'rgba(255,255,255,0.12)';
  g.lineWidth = 1;
  for (let y = 24; y < c.height; y += 46) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(c.width, y);
    g.stroke();
  }
  // Soft cool shading along the boards.
  const edge = g.createLinearGradient(0, 0, 0, c.height);
  edge.addColorStop(0, 'rgba(20,60,100,0.16)');
  edge.addColorStop(0.14, 'rgba(20,60,100,0)');
  edge.addColorStop(0.86, 'rgba(20,60,100,0)');
  edge.addColorStop(1, 'rgba(20,60,100,0.18)');
  g.fillStyle = edge;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function buildDecor() {
  const rng = mulberry32(918273);
  const stars = [];
  for (let i = 0; i < 95; i++) {
    stars.push({ x: rng() * VIEW.width, y: rng() * 145, r: 0.6 + rng() * 1.3, phase: rng() * 6.28 });
  }
  // Spectator silhouettes in the stands framing the rink (outside the boards).
  const crowd = [];
  const rows = (x0, x1, y0, y1, stepX, stepY) => {
    for (let y = y0; y <= y1; y += stepY) {
      for (let x = x0; x <= x1; x += stepX) {
        crowd.push({
          x: x + (rng() - 0.5) * 3,
          y: y + (rng() - 0.5) * 3,
          r: 2.4 + rng() * 1.6,
          tint: rng(),
          phase: rng() * 6.28,
        });
      }
    }
  };
  rows(14, 62, 140, 580, 10, 11);     // west stands
  rows(1218, 1266, 140, 580, 10, 11); // east stands
  rows(100, 1180, 92, 124, 12, 11);   // north stands
  rows(100, 1180, 598, 646, 12, 11);  // south stands
  return { stars, crowd };
}

function drawAurora(ctx, clock, alphaScale = 1) {
  ctx.save();
  // Northern lights surround the arena without washing out the bright ice.
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.rect(RINK.left - 22, RINK.top - 22, RINK.right - RINK.left + 44, RINK.bottom - RINK.top + 44);
  ctx.clip('evenodd');
  ctx.globalCompositeOperation = 'lighter';
  const ribbons = [
    { y: 96, amp: 12, color: 'rgba(58,250,184,0.62)', width: 22, speed: 0.42, phase: 0 },
    { y: 112, amp: 14, color: 'rgba(64,205,255,0.48)', width: 26, speed: 0.31, phase: 1.7 },
    { y: 126, amp: 10, color: 'rgba(165,115,255,0.42)', width: 22, speed: 0.5, phase: 3.1 },
    { y: 664, amp: 12, color: 'rgba(68,245,195,0.46)', width: 24, speed: 0.36, phase: 4.4 },
    { y: 694, amp: 10, color: 'rgba(145,115,255,0.34)', width: 20, speed: 0.45, phase: 2.2 },
  ];
  for (const r of ribbons) {
    const t = clock * r.speed + r.phase;
    const grad = ctx.createLinearGradient(0, 0, VIEW.width, 0);
    grad.addColorStop(0, 'rgba(60,230,200,0)');
    grad.addColorStop(0.18, r.color);
    grad.addColorStop(0.52, r.color);
    grad.addColorStop(0.85, r.color);
    grad.addColorStop(1, 'rgba(60,230,200,0)');
    ctx.strokeStyle = grad;
    ctx.globalAlpha = alphaScale;
    ctx.lineWidth = r.width;
    ctx.lineCap = 'round';
    for (let layer = 0; layer < 2; layer++) {
      ctx.globalAlpha = alphaScale * (layer === 0 ? 0.45 : 0.85);
      ctx.lineWidth = r.width * (layer === 0 ? 1.9 : 0.75);
      ctx.beginPath();
      for (let x = -20; x <= VIEW.width + 20; x += 24) {
        const wave = Math.sin(x * 0.0055 + t) * r.amp
          + Math.sin(x * 0.011 - t * 1.4 + r.phase) * r.amp * 0.4;
        const y = r.y + wave + layer * 5;
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Vertical curtain rays hanging from the ribbon.
    ctx.globalAlpha = alphaScale * 0.28;
    ctx.lineWidth = 3;
    for (let x = 40; x < VIEW.width - 20; x += 46) {
      const wave = Math.sin(x * 0.0055 + t) * r.amp;
      const len = 26 + 18 * (0.5 + 0.5 * Math.sin(x * 0.02 + t * 1.3));
      const ray = ctx.createLinearGradient(0, r.y + wave, 0, r.y + wave + len);
      ray.addColorStop(0, r.color);
      ray.addColorStop(1, 'rgba(60,230,200,0)');
      ctx.strokeStyle = ray;
      ctx.beginPath();
      ctx.moveTo(x, r.y + wave);
      ctx.lineTo(x + Math.sin(t + x * 0.01) * 5, r.y + wave + len);
      ctx.stroke();
    }
  }
  // Vertical northern-light curtains flowing down the left and right arena rims.
  for (const side of [0, 1]) {
    const xBase = side === 0 ? 22 : VIEW.width - 22;
    for (let k = 0; k < 3; k++) {
      const t = clock * (0.35 + k * 0.1) + k * 1.9 + side * 2.4;
      const g = ctx.createLinearGradient(xBase, 90, xBase, 660);
      g.addColorStop(0, 'rgba(70,250,195,0.34)');
      g.addColorStop(0.45, k === 1 ? 'rgba(90,200,255,0.3)' : 'rgba(80,245,195,0.26)');
      g.addColorStop(0.8, 'rgba(165,115,255,0.24)');
      g.addColorStop(1, 'rgba(70,250,195,0)');
      ctx.strokeStyle = g;
      ctx.globalAlpha = alphaScale * 0.8;
      ctx.lineWidth = 10 + k * 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let y = 90; y <= 660; y += 22) {
        const x = xBase + (k - 1) * 14 + Math.sin(y * 0.013 + t) * 9;
        if (y === 90) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCrowdAndStands(ctx, decorData, clock) {
  const bx = RINK.left - 22;
  const by = RINK.top - 22;
  const bw = RINK.right - RINK.left + 44;
  const bh = RINK.bottom - RINK.top + 44;

  ctx.save();
  // Tiered dark stands behind the boards.
  ctx.fillStyle = '#0a1423';
  ctx.fillRect(0, 84, VIEW.width, 596 - 84);
  ctx.strokeStyle = 'rgba(96,150,190,0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const inset = 8 + i * 12;
    ctx.strokeRect(inset, 92 + i * 8, VIEW.width - inset * 2, 510 - i * 16);
  }
  // Spectators: warm/cool club colors, a gentle wave of torchlight.
  for (const p of decorData.crowd) {
    const inside = p.x > bx - 6 && p.x < bx + bw + 6 && p.y > by - 6 && p.y < by + bh + 6;
    if (inside) continue;
    const glint = 0.45 + 0.25 * Math.sin(clock * 2.2 + p.phase);
    ctx.fillStyle = p.tint < 0.34
      ? `rgba(214,96,88,${glint})`
      : p.tint < 0.68
        ? `rgba(92,170,225,${glint})`
        : `rgba(240,204,142,${glint})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Railing in front of the lower stands.
  ctx.strokeStyle = 'rgba(170,208,235,0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 88, VIEW.width - 12, 560);
  ctx.restore();
}

function drawSpotlights(ctx, clock, onIce = false) {
  const fixtures = [
    { x: 30, y: 108, tx: RINK.houseX - 60, ty: RINK.centerY, color: 'rgba(180,225,255,0.11)', phase: 0 },
    { x: 1250, y: 108, tx: RINK.houseX + 40, ty: RINK.centerY, color: 'rgba(150,255,220,0.10)', phase: 1.4 },
    { x: 30, y: 618, tx: RINK.houseX - 140, ty: RINK.centerY, color: 'rgba(255,225,175,0.09)', phase: 2.8 },
    { x: 1250, y: 618, tx: RINK.houseX, ty: RINK.centerY, color: 'rgba(160,205,255,0.10)', phase: 4.2 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of fixtures) {
    const sway = Math.sin(clock * 0.55 + f.phase) * 34;
    const tx = f.tx + sway;
    const ty = f.ty + Math.cos(clock * 0.42 + f.phase) * 18;
    if (onIce) {
      // Soft pool of light where the beam lands on the pebble.
      const pool = ctx.createRadialGradient(tx, ty, 10, tx, ty, 175);
      pool.addColorStop(0, f.color);
      pool.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = pool;
      ctx.fillRect(tx - 175, ty - 175, 350, 350);
      continue;
    }
    // Beam drawn as a translucent cone from the rig to the ice.
    const dx = tx - f.x;
    const dy = ty - f.y;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    const grad = ctx.createLinearGradient(f.x, f.y, tx, ty);
    grad.addColorStop(0, f.color);
    grad.addColorStop(0.55, f.color);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(f.x + nx * 5, f.y + ny * 5);
    ctx.lineTo(tx + nx * 105, ty + ny * 105);
    ctx.lineTo(tx - nx * 105, ty - ny * 105);
    ctx.lineTo(f.x - nx * 5, f.y - ny * 5);
    ctx.closePath();
    ctx.fill();
    // Fixture lamp.
    const lamp = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, 16);
    lamp.addColorStop(0, 'rgba(255,252,230,0.9)');
    lamp.addColorStop(0.35, 'rgba(190,235,255,0.45)');
    lamp.addColorStop(1, 'rgba(190,235,255,0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawIceReflections(ctx, clock) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(RINK.left, RINK.top, RINK.right - RINK.left, RINK.bottom - RINK.top);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  // Aurora cast softly across the polished pebble.
  const t = clock * 0.4;
  for (let i = 0; i < 3; i++) {
    const y = RINK.top + 46 + i * 96 + Math.sin(t + i * 1.6) * 14;
    const grad = ctx.createLinearGradient(0, y - 32, 0, y + 32);
    grad.addColorStop(0, 'rgba(70,240,200,0)');
    grad.addColorStop(0.5, i === 1 ? 'rgba(110,190,255,0.12)' : 'rgba(75,235,195,0.11)');
    grad.addColorStop(1, 'rgba(70,240,200,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(RINK.left, y - 32, RINK.right - RINK.left, 64);
  }
  // Thin specular glints from the overhead rigs.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const x = RINK.left + 120 + i * 205 + Math.sin(clock * 0.5 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, RINK.top + 14);
    ctx.lineTo(x - 26, RINK.bottom - 14);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEnvironment(ctx, state) {
  const clock = state.clock || 0;
  if (!decor) decor = buildDecor();

  // Deep polar night sky.
  const bg = ctx.createRadialGradient(780, 220, 60, 640, 360, 900);
  bg.addColorStop(0, '#17304a');
  bg.addColorStop(0.5, '#0a182b');
  bg.addColorStop(1, '#040a14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Stars and animated northern lights above the arena.
  ctx.save();
  for (const s of decor.stars) {
    ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(clock * 1.7 + s.phase));
    ctx.fillStyle = '#dff4ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Tiered crowd and railings around the rink, then animated northern lights over the arena rim.
  drawCrowdAndStands(ctx, decor, clock);
  drawAurora(ctx, clock, 1.0);

  // Arena spotlights sweeping over the stands and the ice.
  drawSpotlights(ctx, clock, false);

  // Warm rink boards with gold trim and LED glow.
  const bx = RINK.left - 22;
  const by = RINK.top - 22;
  const bw = RINK.right - RINK.left + 44;
  const bh = RINK.bottom - RINK.top + 44;
  const boardGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  boardGrad.addColorStop(0, '#182b40');
  boardGrad.addColorStop(0.5, '#101f31');
  boardGrad.addColorStop(1, '#1a2b3d');
  ctx.fillStyle = boardGrad;
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#d7a354';
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.strokeStyle = 'rgba(120,225,220,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx + 7, by + 7, bw - 14, bh - 14);
  // Corner post caps.
  ctx.fillStyle = '#f0c26e';
  for (const [cx, cy] of [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]]) {
    ctx.fillRect(cx - 4, cy - 4, 8, 8);
  }

  if (!iceTexture) iceTexture = buildIceTexture();
  ctx.drawImage(iceTexture, RINK.left, RINK.top);
  drawIceReflections(ctx, clock);
  drawSpotlights(ctx, clock, true);
  ctx.strokeStyle = '#9cc2d8';
  ctx.lineWidth = 2;
  ctx.strokeRect(RINK.left, RINK.top, RINK.right - RINK.left, RINK.bottom - RINK.top);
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

export function drawSheetMarkings(ctx, state) {
  const { left, right, top, bottom, centerY, houseX, houseR, rings, hogX, backLine, launchX } = RINK;

  // Oversized house with a faint icy rim.
  ctx.save();
  ring(ctx, houseX, centerY, houseR + 8, 'rgba(31,102,200,0.09)');
  ring(ctx, houseX, centerY, rings[0], '#2468c8', '#12438c');
  ring(ctx, houseX, centerY, rings[1], '#f3f9fd', '#b9d5e8');
  ring(ctx, houseX, centerY, rings[2], '#c8343c', '#8d1e27');
  ring(ctx, houseX, centerY, rings[3], '#f7fbfe', '#d9b15c');
  ring(ctx, houseX, centerY, 8, '#e8b64d');
  // Specular arc on the outer blue ring.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(houseX, centerY, houseR - 5, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();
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
