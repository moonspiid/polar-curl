// Real Chrome CDP capture of Polar Curl's four genuine screenshot presets.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, statSync, openSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const shots = [
  { n: 1, file: '1-full-sheet.jpg' },
  { n: 2, file: '2-magnet-takeout.jpg' },
  { n: 3, file: '3-sweep-arc.jpg' },
  { n: 4, file: '4-final-scorecard.jpg' },
];
const port = process.env.CDP_PORT || '9233';
const serverPort = process.env.GAME_PORT || '8091';
const consoleErrors = [];

async function waitFor(fn, ms = 45000, label = 'Chrome/page') {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const v = await fn();
      if (v) return v;
    } catch (e) {
      if (label !== 'Chrome/page') console.log('wait error:', e.message);
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`timed out waiting for ${label}`);
}

const server = spawn('node', ['serve.ts', '--port', serverPort], { cwd: root, stdio: 'ignore' });
const chrome = spawn('/usr/bin/google-chrome', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  `--remote-debugging-port=${port}`, '--window-size=1280,720', '--hide-scrollbars',
  `--user-data-dir=/tmp/opencode/polar-chrome-${process.pid}`, 'about:blank',
], { stdio: ['ignore', 'ignore', openSync('/tmp/opencode/polar-chrome-err.log', 'w')] });

async function cleanup() {
  chrome.kill('SIGKILL');
  server.kill('SIGKILL');
}
process.on('exit', cleanup);

try {
  const target = await waitFor(async () => {
    const r = await fetch(`http://127.0.0.1:${port}/json/list`);
    const list = await r.json();
    console.log('CDP targets:', list.length, list.map((t) => t.type).join(','));
    return list.find((t) => t.type === 'page');
  });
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
      consoleErrors.push('exception: ' + (msg.params.exceptionDetails.text || ''));
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push('console: ' + msg.params.args.map((a) => a.value ?? a.description).join(' '));
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const n = ++id;
    pending.set(n, { res, rej });
    ws.send(JSON.stringify({ id: n, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

  mkdirSync(join(root, 'screenshots'), { recursive: true });
  for (const s of shots) {
    await send('Page.navigate', { url: `http://127.0.0.1:${serverPort}/?shot=${s.n}` });
    await waitFor(async () => {
      const r = await send('Runtime.evaluate', { expression: 'window.__POLAR_READY === true', returnByValue: true });
      return r.result.value;
    }, 20000, `shot ${s.n} ready`);
    await new Promise((r) => setTimeout(r, 350));
    const cap = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90, fromSurface: true });
    const out = join(root, 'screenshots', s.file);
    writeFileSync(out, Buffer.from(cap.data, 'base64'));
    console.log(`${s.file}: ${statSync(out).size} bytes`);
  }
  console.log('console errors:', consoleErrors.length);
  if (consoleErrors.length) console.log(consoleErrors.join('\n'));
  ws.close();
  await cleanup();
  if (consoleErrors.length) process.exitCode = 1;
} catch (e) {
  console.error('SHOTS FAILED:', e.message);
  if (consoleErrors.length) console.error(consoleErrors.join('\n'));
  await cleanup();
  process.exitCode = 1;
}
