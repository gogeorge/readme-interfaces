#!/usr/bin/env node
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { collect, care } from './lib/data.mjs';
import { theme, presets, modes } from './lib/theme.mjs';
import { renderTama } from './lib/tama.mjs';
import { stages } from './lib/pets.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function loadDotEnv(path) {
  try {
    const raw = await readFile(path, 'utf8');
    return Object.fromEntries(
      raw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'))
        .map((line) => {
          const idx = line.indexOf('=');
          if (idx < 0) return null;
          const key = line.slice(0, idx).trim();
          let value = line.slice(idx + 1).trim();
          if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
          ) {
            value = value.slice(1, -1);
          }
          return [key, value];
        })
        .filter(Boolean)
    );
  } catch {
    return {};
  }
}

const env = { ...process.env, ...(await loadDotEnv(join(root, '.env'))) };
const token = env.GH_TOKEN || env.GITHUB_TOKEN || '';

const content = JSON.parse(await readFile(join(root, 'content.json'), 'utf8'));
// GH_LOGIN wins (the workflow sets it from the repo owner); otherwise fall back
// to the handle in content.json, so a fresh copy works with nothing configured.
const login = env.GH_LOGIN || env.GITHUB_LOGIN || content.handle;
const data = await collect(login, token);
console.log(
  `· data source: ${data.source}  ` +
    `(${data.total} contributions, ${data.current}d streak, ${data.languages.length} languages, ${data.commits.length} commits)`
);

const now = new Date();
const c = care(data, now);
console.log(
  `· pet: ${stages[c.stage].label}  age ${c.age}  hunger ${c.hunger}/4  happy ${c.happy}/4` +
    (c.sick ? '  (sick — streak has lapsed)' : '')
);

const preset = content.theme ?? 'bolt';
if (!presets.includes(preset)) {
  console.error(`! unknown theme "${preset}" in content.json`);
  console.error(`  choose one of: ${presets.join(', ')}`);
  process.exit(1);
}
console.log(`· shell: ${preset}`);

await mkdir(join(root, 'assets'), { recursive: true });

for (const mode of modes) {
  const svg = renderTama(data, content, theme(preset, mode), now);
  await writeFile(join(root, 'assets', `tama-${mode}.svg`), svg);
  console.log(`· assets/tama-${mode}.svg  ${(svg.length / 1024).toFixed(1)} KB`);
}

// A throwaway "choose your shell" page: every preset in both screen modes, plus
// the four life stages side by side. Gitignored - it exists to be looked at.
if (process.argv.includes('--preview')) {
  // Each device is embedded as its own document. Inlining ten <svg> blocks in
  // one page would collide on ids (the gradient, the dot pattern, both clip
  // paths), and all ten would resolve url(#...) against whichever came first.
  const card = (p, mode) => {
    const svg = renderTama(data, content, theme(p, mode), now);
    const uri = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
    return (
      `<figure class="device ${mode}${p === preset ? ' on' : ''}">` +
      `<img src="${uri}" alt="${p} ${mode}">` +
      `<figcaption>"theme": "${p}" &middot; ${mode}</figcaption></figure>`
    );
  };

  // The stage is decided by contribution total, so to see all four we have to
  // lie to the renderer about the total. Preview only.
  const stageCard = (stage, total) => {
    const svg = renderTama({ ...data, total }, content, theme(preset, 'light'), now);
    const uri = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
    return (
      `<figure class="device light${c.stage === stage ? ' on' : ''}">` +
      `<img src="${uri}" alt="${stage}">` +
      `<figcaption>${stages[stage].label} &middot; ${total} contributions</figcaption></figure>`
    );
  };

  const page = `<!doctype html><meta charset="utf-8"><title>Tamagotchi preview</title>
<style>
  body{margin:0;padding:28px;background:#0d1117;color:#c9d6e3;font:14px system-ui}
  h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#6f7f8e;margin:32px 0 12px}
  .row{display:flex;flex-wrap:wrap;gap:20px}
  figure{margin:0;padding:14px;border-radius:10px;background:#141b23;border:2px solid transparent}
  figure.on{border-color:#58a6ff}
  figure.light{background:#eaeee2}
  figure.light figcaption{color:#4a5350}
  figcaption{margin-top:10px;font-family:ui-monospace,monospace;font-size:12px;color:#6f7f8e;text-align:center}
  .device{width:250px}.device img{width:100%;height:auto;display:block}
</style>
<h2>Life stages &mdash; blue border is where your account actually is</h2>
<div class="row">${stageCard('baby', 40)}${stageCard('child', 240)}${stageCard('teen', 600)}${stageCard('adult', 1400)}</div>
<h2>Shell &mdash; set "theme" in content.json</h2>
<div class="row">${presets.map((p) => modes.map((m) => card(p, m)).join('')).join('')}</div>`;

  await writeFile(join(root, 'preview.html'), page);
  console.log(`· preview.html  (${presets.length} shells x ${modes.length} modes + 4 stages)`);
}
