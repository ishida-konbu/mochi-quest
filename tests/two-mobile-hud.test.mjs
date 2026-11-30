import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindPlayerHudToggle } from '../two/mobile-hud.js';
import { createMiniMap, miniMapDisplaySettings, normalizeMiniMap } from '../two/mini-map.js';

test('touch status button alternates open and closed, starts closed', () => {
  class Button extends EventTarget {
    attributes = new Map();
    setAttribute(key, value) { this.attributes.set(key, value); }
    getAttribute(key) { return this.attributes.get(key); }
  }
  const button = new Button();
  bindPlayerHudToggle(button);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  button.dispatchEvent(new Event('click'));
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.equal(button.title, '旅の記録を閉じる');
  button.dispatchEvent(new Event('click'));
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(button.title, '旅の記録を開く');
});

test('fixed touch map never overwrites saved desktop size or zoom', () => {
  const saved = normalizeMiniMap({ size: 'mochi', zoom: 4, goalUp: true });
  assert.deepEqual(miniMapDisplaySettings(saved, true), { size: 'medium', zoom: .25, goalUp: true });
  assert.deepEqual(saved, { size: 'mochi', zoom: 4, goalUp: true });
  assert.equal(miniMapDisplaySettings(saved, false), saved);
});

test('map controls and projection follow touch media changes without saving the override', () => {
  const prior = { ResizeObserver: globalThis.ResizeObserver, window: globalThis.window,
    requestAnimationFrame: globalThis.requestAnimationFrame };
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.window = { devicePixelRatio: 1 };
  globalThis.requestAnimationFrame = () => 1;
  try {
    const stage = { dataset: {} };
    const nodes = new Map(['canvas', '#mini-button', '#mini-recenter', 'select',
      '[data-mini-zoom="out"]', '[data-mini-zoom="in"]', 'output'].map(key => [key, new EventTarget()]));
    const panel = { closest: () => stage, querySelector: key => nodes.get(key) };
    const layout = new EventTarget();
    layout.matches = true;
    let writes = 0;
    const map = createMiniMap(panel, { size: 'large', zoom: 2 }, () => writes++, { x: 0, z: 0 }, () => {}, layout);
    assert.equal(stage.dataset.miniSize, 'medium');
    assert.equal(map.projection(null).zoom, .25);
    assert.equal(nodes.get('select').disabled, true);
    nodes.get('[data-mini-zoom="in"]').dispatchEvent(new Event('click'));
    assert.equal(writes, 0);
    assert.equal(map.settings.zoom, 2);
    assert.equal(map.settings.size, 'large');
    layout.matches = false;
    layout.dispatchEvent(new Event('change'));
    assert.equal(stage.dataset.miniSize, 'large');
    assert.equal(map.projection(null).zoom, 2);
    assert.equal(nodes.get('select').disabled, false);
    nodes.get('[data-mini-zoom="out"]').dispatchEvent(new Event('click'));
    assert.equal(map.projection(null).zoom, 1);
    assert.equal(writes, 1);
  } finally {
    for (const [key, value] of Object.entries(prior)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
