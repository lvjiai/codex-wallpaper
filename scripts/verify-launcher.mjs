// Exercise the serialized panel in a detached document using Codex's Chromium.
import assert from 'node:assert/strict';
import { discoverTargets, CdpClient } from '../src/cdp.mjs';
import { showLibrary } from '../src/library-panel.mjs';

const [target] = await discoverTargets();
assert.ok(target, 'Open Codex with the wallpaper plugin first.');
const client = new CdpClient(target.webSocketDebuggerUrl);
try {
  await client.connect();
  const { result, exceptionDetails } = await client.call('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true,
    expression: `(async document => {
      const showLibrary = ${showLibrary.toString()};
      const panelId = 'test-library';
      const slot = document.createElement('aside');
      document.body.append(slot);
      showLibrary({ panelId, wallpapers: [], groups: [], selected: [], transitions: {},
        appearanceControls: [], appearance: {}, volume: 0, playback: { indexes: [], groups: [] } });
      const panel = document.getElementById(panelId);
      const button = () => slot.querySelector('#test-library-launcher');
      const checks = {};
      try {
        const modern = '<div data-sidebar-nav-list></div>';
        slot.innerHTML = modern;
        await Promise.resolve();
        const first = button();
        checks.modern = first?.textContent === '壁纸库' && !first.querySelector('span').hidden;
        slot.innerHTML = modern;
        await Promise.resolve();
        checks.remount = button() === first && slot.querySelectorAll('button').length === 1;
        slot.innerHTML = '<nav class="group/sidebar-rail"><div class="group/nav-list"></div></nav>';
        await Promise.resolve();
        checks.legacy = button() === first && first.querySelector('span').hidden;
      } finally { panel.dispose(); }
      await Promise.resolve();
      checks.cleanup = !button();
      return checks;
    })(document.implementation.createHTMLDocument())`,
  });
  assert.equal(exceptionDetails, undefined, JSON.stringify(exceptionDetails));
  for (const [name, passed] of Object.entries(result.value)) assert.equal(passed, true, name);
  console.log(result.value);
} finally { client.close(); }
