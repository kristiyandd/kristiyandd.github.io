import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const MAX = 400;
const ROOTS = ['src', 'scripts', 'tests'];
const EXT = /\.(ts|tsx|astro|css|mjs|js|yaml)$/;

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      yield* walk(p);
    } else if (EXT.test(e.name)) {
      yield p;
    }
  }
}

const bad = [];
for (const root of ROOTS) {
  for await (const file of walk(root)) {
    const lines = (await readFile(file, 'utf8')).split('\n').length;
    if (lines > MAX) {
      bad.push(`${file}: ${lines} lines`);
    }
  }
}
if (bad.length) {
  process.stderr.write(`Files over ${MAX} lines:\n${bad.join('\n')}\n`);
  process.exit(1);
}
