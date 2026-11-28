import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
test('startup overlay preserves the game lifecycle and ships all its assets', () => {
  const html = read('two/index.html'), css = read('two/loading-v3.css'), js = read('two/loading-v3.js');
  for (const id of ['loading','loading-copy','loading-tip','loading-tip-title','loading-tip-copy','load-actions','load-retry','load-back']) {
    assert.equal(html.split('id="' + id + '"').length, 2, id);
  }
  assert.match(html, /loading-v3\.css/);
  assert.match(html, /loading-v3\.js/);
  assert.match(html, /import\('\.\/main\.js/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /\[hidden\]\{display:none!important\}/);
  assert.match(js, /8500/);
  assert.match(read('tools/build-worker-assets.mjs'), /'two\/loading-v3\.css'/);
  const assets = new Set([...html.matchAll(/\.\/assets\/loading\/[\w-]+\.webp/g), ...css.matchAll(/\.\/assets\/loading\/[\w-]+\.webp/g)].map(m => m[0]));
  assert.equal(assets.size, 10);
  for (const asset of assets) assert.ok(existsSync(new URL('../two/' + asset, import.meta.url)), asset);
});

test('ink reveal uses one-shot layers and retains the original logo',()=>{
 const html=read('two/index.html'),css=read('two/loading-v3.css'),js=read('two/loading-v3.js');
 assert.match(html,/mq-ink-bleed/);assert.match(html,/mq-ink-fringe/);
 assert.match(css,/@keyframes mq-capillary-core/);assert.match(css,/@keyframes mq-capillary-wet/);assert.match(css,/@keyframes mq-capillary-fringe/);
 assert.match(js,/classList\.remove\('mq-ink-opening'\)/);
 assert.match(html,/requestAnimationFrame\(\(\) => requestAnimationFrame\(resolve\)\)/);
});
