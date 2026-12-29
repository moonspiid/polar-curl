// Polar Curl — keyboard and mouse controls.
import { RINK, WEIGHTS, clamp } from './config.js';
import { currentTeam, createDelivery, launchStone, advanceEnd } from './state.js';

export function installInput(canvas, state, audio, onRelease) {
  function toLogical(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * 1280,
      y: ((ev.clientY - rect.top) / rect.height) * 720,
    };
  }

  function tryRelease() {
    if (state.phase === 'end' || state.phase === 'match') {
      advanceEnd(state);
      audio.bell();
      return;
    }
    if (state.phase !== 'aim' || currentTeam(state) !== state.playerTeam) return;
    const delivery = createDelivery(state, { team: state.playerTeam });
    launchStone(state, delivery);
    audio.release(delivery.polarity);
    onRelease(delivery);
  }

  canvas.addEventListener('mousemove', (ev) => {
    const p = toLogical(ev);
    state.pointer = p;
    if (state.phase === 'aim' && currentTeam(state) === state.playerTeam) {
      state.aimX = clamp(p.x, RINK.launchX + 260, RINK.right);
      state.aimY = clamp(p.y, RINK.top + 36, RINK.bottom - 36);
    }
  });

  canvas.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    audio.unlock();
    const p = toLogical(ev);
    state.pointer = p;
    const b = state.ui.mute;
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      state.muted = audio.toggle();
      return;
    }
    if (state.phase === 'delivery') {
      state.sweeping = true;
      audio.sweepStart();
    } else {
      tryRelease();
    }
  });

  window.addEventListener('mouseup', () => {
    if (state.sweeping) {
      state.sweeping = false;
      audio.sweepStop();
    }
  });

  window.addEventListener('keydown', (ev) => {
    audio.unlock();
    const k = ev.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) ev.preventDefault();
    if (k >= '1' && k <= String(WEIGHTS.length)) {
      state.weightIndex = Number(k) - 1;
      return;
    }
    if (k === 'q') {
      state.polarity = 1;
      audio.magnet(true);
    } else if (k === 'e') {
      state.polarity = -1;
      audio.magnet(false);
    } else if (k === 'z') {
      state.curlSign = -1;
    } else if (k === 'x') {
      state.curlSign = 1;
    } else if (k === 'arrowup') {
      state.aimY = clamp(state.aimY - 20, RINK.top + 36, RINK.bottom - 36);
    } else if (k === 'arrowdown') {
      state.aimY = clamp(state.aimY + 20, RINK.top + 36, RINK.bottom - 36);
    } else if (k === ' ') {
      if (state.phase === 'delivery') {
        state.sweeping = true;
        audio.sweepStart();
      }
    } else if (k === 'enter') {
      tryRelease();
    } else if (k === 'm') {
      state.muted = audio.toggle();
    } else if (k === 'r') {
      window.location.reload();
    }
  });

  window.addEventListener('keyup', (ev) => {
    if (ev.key === ' ') {
      state.sweeping = false;
      audio.sweepStop();
    }
  });
}
