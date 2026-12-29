// Real browser playtest of Polar Curl via Chrome CDP: mouse aim, keys, release, sweep, AI turn.
import { spawn } from 'node:child_process';
import { openSync } from 'node:fs';

const port = process.env.CDP_PORT || '9236';
const serverPort = process.env.GAME_PORT || '8092';
const errors = [];

async function waitFor(fn, ms = 30000, label = 'condition') {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const v = await fn(); if (v) return v; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`timed out waiting for ${label}`);
}

const server = spawn('node', ['serve.ts', '--port', serverPort], { cwd: new URL('..', import.meta.url), stdio: 'ignore' });
const chrome = spawn('/usr/bin/google-chrome', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  `--remote-debugging-port=${port}`, '--window-size=1280,720', '--hide-scrollbars',
  `--user-data-dir=/tmp/opencode/polar-play-${process.pid}`, 'about:blank',
], { stdio: ['ignore', 'ignore', openSync('/tmp/opencode/polar-play-err.log', 'w')] });

async function cleanup() { chrome.kill('SIGKILL'); server.kill('SIGKILL'); }
process.on('exit', cleanup);

try {
  const target = await waitFor(async () => {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    return list.find((t) => t.type === 'page');
  }, 30000, 'CDP');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push('exception: ' + (msg.params.exceptionDetails.text || ''));
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push('console: ' + msg.params.args.map((a) => a.value ?? a.description).join(' '));
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const n = ++id; pending.set(n, { res, rej });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;
  const key = async (type, k, code) => send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0) });
  const tap = async (k) => { await key('keyDown', k, 'Key' + k.toUpperCase()); await key('keyUp', k, 'Key' + k.toUpperCase()); };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${serverPort}/` });
  await waitFor(async () => evalJs('window.__POLAR_READY === true'), 20000, 'game ready');

  await waitFor(async () => evalJs('__POLAR_STATE.phase === "aim" && __POLAR_STATE.deliveryIndex === 1'), 20000, 'player turn');
  const initial = await evalJs('({phase: __POLAR_STATE.phase, end: __POLAR_STATE.end, deliveries: __POLAR_STATE.deliveryIndex, muted: __POLAR_STATE.muted})');
  console.log('initial player turn:', initial);

  // Mouse aim on the house, select takeout weight, flip polarity to repel, curl right.
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 980, y: 385 });
  await tap('3');
  await tap('e');
  await tap('x');
  const setup = await evalJs('({weight: __POLAR_STATE.weightIndex, polarity: __POLAR_STATE.polarity, curl: __POLAR_STATE.curlSign, aimY: __POLAR_STATE.aimY})');
  console.log('after controls:', setup);
  if (setup.weight !== 2 || setup.polarity !== -1 || setup.curl !== 1 || Math.abs(setup.aimY - 385) > 2) throw new Error('controls did not update state');

  // Release with Enter, then sweep with Space for 1.2s.
  await key('keyDown', 'Enter', 'Enter');
  await key('keyUp', 'Enter', 'Enter');
  await waitFor(async () => evalJs('__POLAR_STATE.phase === "delivery"'), 5000, 'delivery');
  await key('keyDown', ' ', 'Space');
  await new Promise((r) => setTimeout(r, 1200));
  const sweeping = await evalJs('({sweeping: __POLAR_STATE.sweeping, trail: __POLAR_STATE.brushMarks.length, moving: __POLAR_STATE.stones.length})');
  await key('keyUp', ' ', 'Space');
  console.log('mid-delivery:', sweeping);
  if (sweeping.trail < 5) throw new Error('brush trail did not appear while sweeping');

  // Wait for AI response and next player aiming opportunity.
  await waitFor(async () => evalJs('__POLAR_STATE.deliveryIndex >= 3'), 25000, 'AI response');
  const later = await evalJs('({phase: __POLAR_STATE.phase, deliveries: __POLAR_STATE.deliveryIndex, stones: __POLAR_STATE.stones.length})');
  console.log('after AI:', later);
  console.log('console errors:', errors.length);
  if (errors.length) console.log(errors.join('\n'));
  ws.close();
  await cleanup();
  if (errors.length) process.exitCode = 1;
} catch (e) {
  console.error('PLAYTEST FAILED:', e.message);
  if (errors.length) console.error(errors.join('\n'));
  await cleanup();
  process.exitCode = 1;
}
