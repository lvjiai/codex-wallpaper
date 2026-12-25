// Run against the app's Chromium engine without changing the visible page.
// Covers nested tabs and pseudo-elements that previously left opaque strips.
import assert from 'node:assert/strict';
import { discoverTargets, CdpClient } from '../src/cdp.mjs';
import { appSurfaceCss } from '../src/app-surfaces.mjs';

const [target] = await discoverTargets();
assert.ok(target, 'Open ChatGPT with the wallpaper plugin first.');
const client = new CdpClient(target.webSocketDebuggerUrl);
try {
  await client.connect();
  const { result, exceptionDetails } = await client.call('Runtime.evaluate', {
    returnByValue: true,
    expression: `(${function verify(css) {
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1000px;height:700px;pointer-events:none;';
      host.setAttribute('aria-hidden', 'true');
      host.inert = true;
      const root = host.attachShadow({ mode: 'open' });
      const base = document.createElement('style');
      base.textContent = '.bg-surface,.bg-surface-canvas{background:rgb(24,24,24)} .card{background:rgb(50,50,50)} .paper{background:white} .selected{background:rgba(255,255,255,.05)} .footer-fixture::before{content:"";background:linear-gradient(transparent,#181818)} .footer-fixture::after{content:"";background:#181818}';
      base.textContent += '[data-app-shell-frame][data-app-shell-page-surface=true]{background:linear-gradient(#181818,#181818)} .app-shell-left-panel[data-app-shell-left-panel-appearance=default]{background:#181818} [data-app-shell-main-surface=default] [data-sticky]::before{content:"";background:#181818}';
      base.textContent += '[data-app-shell-page-surface=true]{background-color:#181818} [class~="electron:before:bg-surface"]::before{content:"";background-color:#181818}';
      base.textContent += '[data-app-shell-surface-backing]::before{content:"";background:#181818} [data-app-shell-surface-backing]::after{content:"";background:linear-gradient(#181818,transparent);box-shadow:inset 0 0 0 1px white}';
      base.textContent += '.messaging-root,.thread-pane,.message-bubble{background:#242424} .dot-fade{background-image:linear-gradient(#181818,transparent)}';
      const theme = document.createElement('style');
      theme.textContent = css.replaceAll('body[data-codex-wallpaper-active]', '[data-fixture-active]');
      root.append(base, theme);
      const fixture = document.createElement('div');
      fixture.setAttribute('data-fixture-active', '');
      fixture.innerHTML = '<section data-app-shell-tab-panel-controller="right"><div><div><div id="newtab" data-new-tab-scroll-root class="bg-surface"><button class="card" id="control">Search</button><div id="selected" class="selected">Selected</div></div></div></div></section>' +
        '<div id="frame" data-app-shell-frame data-app-shell-page-surface="true">' +
          '<div id="surface-backing" aria-hidden="true" data-app-shell-surface-backing class="pointer-events-none absolute inset-y-0 end-0 rounded-s-xl-base bg-surface"></div>' +
          '<aside id="sidebar" class="app-shell-left-panel" data-app-shell-left-panel-appearance="default"></aside>' +
          '<div id="page-surface" data-app-shell-page-surface="true" data-app-shell-unified-tab-strip="true"><div>' +
            '<main id="main" class="bg-surface" data-app-shell-main-surface="default"><header id="sticky" data-sticky></header>' +
              '<div id="workspace" class="relative isolate flex min-h-0 flex-1 overflow-hidden electron:before:bg-surface">' +
                '<div id="top-fade" data-app-shell-fade="true" style="background-image:linear-gradient(#181818,transparent)"></div>' +
                '<div data-app-shell-main-content-layout="thread-edge-scroll"><div data-app-shell-focus-area="main">' +
                  '<div id="nested-pseudo" class="electron:before:bg-surface"></div>' +
                  '<div id="dot-header" class="dot-fade pointer-events-none bg-[image:var(--app-shell-content-fade)]"></div>' +
                  '<div id="dot-root" class="messaging-root messaging-embedded"><div id="dot-pane" class="thread-pane">' +
                    '<div id="dot-bubble" class="message-bubble"></div>' +
                    '<div id="dot-footer" class="dot-fade pointer-events-none absolute inset-x-0 bottom-0 from-surface"></div>' +
                  '</div></div>' +
                '</div></div>' +
              '</div>' +
            '</main>' +
          '</div></div>' +
        '</div>' +
        '<section data-app-shell-tab-panel-controller="bottom"><div><main id="viewer" class="h-full bg-surface-canvas"><article id="paper" class="paper">Document page</article></main></div></section>' +
        '<div class="footer-fixture pointer-events-none absolute inset-x-0" id="footer"><div data-composer-layout="multiline">Input</div></div>' +
        '<div role="menu" id="menu">Options</div>';
      root.append(fixture);
      document.body.append(host);
      try {
        const style = (id, pseudo) => getComputedStyle(root.getElementById(id), pseudo);
        const transparent = 'rgba(0, 0, 0, 0)';
        const checks = {
          frameGradient: style('frame').backgroundImage === 'none',
          surfaceBacking: style('surface-backing').backgroundColor === transparent,
          backingFill: style('surface-backing', '::before').backgroundColor === transparent,
          backingGradient: style('surface-backing', '::after').backgroundImage === 'none',
          backingOutlinePreserved: style('surface-backing', '::after').boxShadow !== 'none',
          dockedSidebar: style('sidebar').backgroundColor === transparent,
          mainSurface: style('main').backgroundColor === transparent,
          pageSurface: style('page-surface').backgroundColor === transparent,
          workspaceBackdrop: style('workspace', '::before').backgroundColor === transparent,
          topFade: style('top-fade').backgroundImage === 'none',
          dotBackground: style('dot-root').backgroundColor === transparent && style('dot-pane').backgroundColor === transparent,
          dotFades: style('dot-header').backgroundImage === 'none' && style('dot-footer').backgroundImage === 'none',
          dotBubblePreserved: style('dot-bubble').backgroundColor === 'rgb(36, 36, 36)',
          nestedPseudoPreserved: style('nested-pseudo', '::before').backgroundColor === 'rgb(24, 24, 24)',
          stickyHeader: style('sticky', '::before').backgroundColor === transparent,
          nestedNewTab: style('newtab').backgroundColor === transparent,
          bottomViewer: style('viewer').backgroundColor === transparent,
          footerGradient: style('footer', '::before').backgroundImage === 'none',
          footerSolid: style('footer', '::after').backgroundColor === transparent,
          floatingGlass: style('menu').backgroundColor === 'rgba(38, 40, 46, 0.65)',
          controlsPreserved: style('control').backgroundColor === 'rgb(50, 50, 50)',
          selectionPreserved: style('selected').backgroundColor === 'rgba(255, 255, 255, 0.05)',
          documentPreserved: style('paper').backgroundColor === 'rgb(255, 255, 255)',
          textOpaque: style('newtab').opacity === '1',
        };
        fixture.removeAttribute('data-fixture-active');
        checks.disabledRestoresOriginal = style('newtab').backgroundColor === 'rgb(24, 24, 24)' && style('footer', '::after').backgroundColor === 'rgb(24, 24, 24)';
        checks.disabledRestoresShell = style('frame').backgroundImage !== 'none' && style('sidebar').backgroundColor === 'rgb(24, 24, 24)';
        checks.disabledRestoresSurfaceBacking = style('surface-backing').backgroundColor === 'rgb(24, 24, 24)';
        checks.disabledRestoresBackingFill = style('surface-backing', '::before').backgroundColor === 'rgb(24, 24, 24)';
        checks.disabledRestoresBackingGradient = style('surface-backing', '::after').backgroundImage !== 'none';
        checks.disabledRestoresWorkspace = style('workspace', '::before').backgroundColor === 'rgb(24, 24, 24)';
        checks.disabledRestoresTopFade = style('top-fade').backgroundImage !== 'none';
        checks.disabledRestoresDot = style('dot-pane').backgroundColor === 'rgb(36, 36, 36)' && style('dot-footer').backgroundImage !== 'none';
        return checks;
      } finally { host.remove(); }
    }.toString()})(${JSON.stringify(appSurfaceCss)})`,
  });
  assert.equal(exceptionDetails, undefined, JSON.stringify(exceptionDetails));
  for (const [name, passed] of Object.entries(result.value)) assert.equal(passed, true, name);
  console.log(JSON.stringify(result.value, null, 2));
} finally { client.close(); }
