// Deterministic hand-in check: two runs of main.ts must produce byte-identical outputs.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dirs = [mkdtempSync(join(tmpdir(), 'polar-out-a-')), mkdtempSync(join(tmpdir(), 'polar-out-b-'))];
try {
  for (const dir of dirs) {
    execFileSync('node', ['main.ts'], { cwd: root, env: { ...process.env, MAKEFUN_OUTPUT_DIR: dir }, stdio: 'inherit' });
  }
  const walk = (dir, rel = '') => {
    const out = new Map();
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const p = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) for (const [k, v] of walk(dir, p)) out.set(k, v);
      else out.set(p, readFileSync(join(dir, p)));
    }
    return out;
  };
  const a = walk(dirs[0]);
  const b = walk(dirs[1]);
  if (a.size !== b.size) throw new Error(`entry count differs: ${a.size} vs ${b.size}`);
  for (const [k, v] of a) {
    if (!b.has(k)) throw new Error(`missing in second run: ${k}`);
    if (!v.equals(b.get(k))) throw new Error(`bytes differ: ${k}`);
  }
  const dossier = JSON.parse(a.get('dossier.json').toString('utf8'));
  console.log(`deterministic: ${a.size} files identical; dossier ${JSON.stringify(dossier).length} bytes`);
} finally {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
}
