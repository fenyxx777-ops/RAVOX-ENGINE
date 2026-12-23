const { test, expect } = require('@playwright/test');
const fs = require('node:fs');

test('Nox: el taller de rigging se abre y muestra su guía', async ({ page }) => {
  fs.mkdirSync('artifacts', { recursive: true });
  await page.goto('/ravox_engine_v3_56_alpha1.html');
  await expect(page.locator('#noxRigBtn')).toBeVisible();
  const browserDiagnostics = [];
  page.on('pageerror', error => browserDiagnostics.push('PAGEERROR: ' + error.message));
  page.on('console', message => { if (message.type() === 'error') browserDiagnostics.push('CONSOLE: ' + message.text()); });
  const beforeClick = await page.evaluate(() => ({
    href: location.href,
    readyState: document.readyState,
    button: document.getElementById('noxRigBtn')?.outerHTML,
    modalCount: document.querySelectorAll('#noxRigLab').length,
    modalClass: document.getElementById('noxRigLab')?.className,
    modalAria: document.getElementById('noxRigLab')?.getAttribute('aria-hidden'),
    openHandler: typeof window.openNoxRigLab,
    bindingScript: [...document.scripts].some(script => script.textContent.includes('RAVOX_NOX_RIG_BUTTON_BINDING'))
  }));
  await page.locator('#noxRigBtn').click();
  const afterClick = await page.evaluate(() => ({
    modalClass: document.getElementById('noxRigLab')?.className,
    modalAria: document.getElementById('noxRigLab')?.getAttribute('aria-hidden'),
    bound: document.getElementById('noxRigBtn')?.dataset.ravoxBound,
    button: document.getElementById('noxRigBtn')?.outerHTML
  }));
  console.log('NOX_RIG_DIAGNOSTICS', JSON.stringify({beforeClick, afterClick, browserDiagnostics}));
  await expect(page.locator('#noxRigLab')).toHaveClass(/open/);
  await expect(page.locator('#noxRigCanvas')).toBeVisible();
  await page.screenshot({ path: 'artifacts/nox-rig-lab.png', fullPage: true });
});

test('Nox: activar el rig cambia al render articulado y genera keyframes', async ({ page }) => {
  fs.mkdirSync('artifacts', { recursive: true });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/ravox_engine_v3_56_alpha1.html');
  const initial = await page.evaluate(() => {
    const state = window.__RAVOX__.getState();
    const actor = state.project.actors[state.ui.selected];
    return {
      name: actor?.name || '',
      id: actor?.id,
      riggedNox: !!actor?.riggedNox,
      keys: state.project.keys.filter(key => key.actorId === actor?.id).length
    };
  });
  expect(initial.name).toMatch(/nox/i);

  await page.locator('#noxRigBtn').click();
  await page.getByRole('button', { name: 'Activar rig ilustrado de Nox' }).click();

  const activated = await page.evaluate(() => {
    const state = window.__RAVOX__.getState();
    const actor = state.project.actors[state.ui.selected];
    return {
      riggedNox: !!actor?.riggedNox,
      illustrationSkin: actor?.illustrationSkin,
      canvas: window.__RAVOX__.inspectSceneCanvas()
    };
  });
  expect(activated.riggedNox).toBe(true);
  expect(activated.illustrationSkin).toBe('nox');
  expect(activated.canvas.ok).toBe(true);
  expect(activated.canvas.nonTransparentSamples).toBeGreaterThan(0);
  await page.screenshot({ path: 'artifacts/nox-rig-activated.png', fullPage: true });

  await page.getByRole('button', { name: 'Crear ciclo de caminar' }).click();
  const afterCycle = await page.evaluate(() => {
    const state = window.__RAVOX__.getState();
    const actor = state.project.actors[state.ui.selected];
    return {
      riggedNox: !!actor?.riggedNox,
      gaitEnabled: !!actor?.noxGaitEnabled,
      keys: state.project.keys.filter(key => key.actorId === actor?.id).length
    };
  });
  expect(afterCycle.riggedNox).toBe(true);
  expect(afterCycle.gaitEnabled).toBe(true);
  expect(afterCycle.keys).toBeGreaterThan(initial.keys);
  await page.screenshot({ path: 'artifacts/nox-walk-cycle-created.png', fullPage: true });

  expect(pageErrors).toEqual([]);
});
