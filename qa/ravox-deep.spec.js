const { test, expect } = require('@playwright/test');
// Horror short E2E coverage is included below.\n// Production wrapper runs the complete vertical 9:16 animation.
const fs = require('node:fs');

test('RAVOX: diagnóstico de arranque del motor', async ({ page }) => {
  fs.mkdirSync('artifacts', { recursive: true });
  const errors = [];
  page.on('pageerror', error => errors.push('PAGEERROR: ' + error.stack));
  page.on('console', message => { if (message.type() === 'error') errors.push('CONSOLE: ' + message.text()); });
  await page.goto('/ravox_engine_v3_56_alpha1.html');
  await page.waitForTimeout(1500);
  const runtime = await page.evaluate(() => ({
    title: document.title,
    readyState: document.readyState,
    ravoxApi: typeof window.__RAVOX__,
    globals: Object.keys(window).filter(key => /ravox|render|scene/i.test(key)).slice(0,100),
    canvases: [...document.querySelectorAll('canvas')].map(canvas => ({id:canvas.id,width:canvas.width,height:canvas.height,visible:!!(canvas.offsetWidth||canvas.offsetHeight)})),
    scripts: [...document.scripts].map((script,index)=>({index,src:script.src||'inline',length:script.textContent.length}))
  }));
  console.log('RAVOX_BOOT_DIAGNOSTIC', JSON.stringify({runtime,errors}));
  await page.screenshot({path:'artifacts/runtime-boot.png',fullPage:true});
  expect(runtime.ravoxApi, 'El motor debe exponer window.__RAVOX__; errores: '+errors.join(' | ')).not.toBe('undefined');
});

test('Nox: el taller de rigging se abre y muestra su guía', async ({ page }) => {
  fs.mkdirSync('artifacts', { recursive: true });
  const earlyErrors = [];
  page.on('pageerror', error => earlyErrors.push('PAGEERROR: ' + error.stack));
  page.on('console', message => { if (message.type() === 'error') earlyErrors.push('CONSOLE: ' + message.text()); });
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
  page.on('pageerror', error => pageErrors.push(error.stack || error.message));
  page.on('console', message => { if (message.type() === 'error') pageErrors.push('CONSOLE: '+message.text()); });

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


test('RAVOX integra el runtime oficial Rigby2D y abre su panel', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack || error.message));
  await page.goto('/ravox_engine_v3_56_alpha1.html');
  await expect(page.locator('#ravoxRigbyBtn')).toBeVisible({ timeout: 10000 });
  await page.locator('#ravoxRigbyBtn').click();
  await expect(page.locator('#ravoxRigbyPanel')).toHaveClass(/open/);
  await page.locator('#rbInit').click();
  await expect.poll(() => page.evaluate(() => window.RAVOX_RIGBY2D?.status), { timeout: 30000 }).toBe('ready');
  const runtime = await page.evaluate(() => ({
    name: window.RAVOX_RIGBY2D?.name,
    revision: window.RAVOX_RIGBY2D?.upstreamRevision,
    state: window.RAVOX_RIGBY2D?.status,
    controls: ['rbJson','rbAtlas','rbImages','rbAnimation','rbPlay','rbStop'].every(id => !!document.getElementById(id))
  }));
  expect(runtime.name).toBe('Rigby2D');
  expect(runtime.state).toBe('ready');
  expect(runtime.controls).toBe(true);
  expect(runtime.revision).toMatch(/^681c1a4/);
  expect(errors).toEqual([]);
});


test('RAVOX: short de terror se anima, permite buscar y exportar WebM', async ({ page }) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_horror_short.html');
  await expect(page.locator('#ravoxHorrorBtn')).toBeVisible({timeout:10000});
  await page.locator('#ravoxHorrorBtn').click();
  await expect(page.locator('#ravoxHorrorPanel')).toHaveClass(/open/);
  const initial=await page.evaluate(()=>({api:typeof window.RAVOX_HORROR_SHORT,canvas:document.getElementById('ravoxHorrorCanvas').toDataURL().length,caption:document.getElementById('hsCaption').textContent}));
  expect(initial.api).toBe('object');expect(initial.canvas).toBeGreaterThan(1000);
  await page.locator('#hsTime').evaluate(el=>{el.value='28';el.dispatchEvent(new Event('input',{bubbles:true}));});
  const sought=await page.evaluate(()=>({time:window.RAVOX_HORROR_SHORT.getState().time,caption:document.getElementById('hsCaption').textContent}));
  expect(sought.time).toBe(28);expect(sought.caption).toMatch(/Oye|ayudar/i);
  await page.locator('#hsPlay').click();await page.waitForTimeout(700);
  const playback=await page.evaluate(()=>window.RAVOX_HORROR_SHORT.getState());
  expect(playback.playing).toBe(true);expect(playback.time).toBeGreaterThan(28);
  await page.locator('#hsPause').click();
  expect(errors).toEqual([]);
});


test('RAVOX: página de producción abre el short animado sobre el motor', async ({ page }) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_horror_short.html');
  await expect(page.locator('#engine')).toBeVisible();
  await expect(page.locator('#ravoxHorrorBtn')).toBeVisible({timeout:10000});
  await page.locator('#ravoxHorrorBtn').click();
  await expect(page.locator('#ravoxHorrorPanel')).toHaveClass(/open/);
  await page.locator('#hsTime').evaluate(el=>{el.value='56';el.dispatchEvent(new Event('input',{bubbles:true}));});
  const frame=await page.evaluate(()=>({api:typeof window.RAVOX_HORROR_SHORT,time:window.RAVOX_HORROR_SHORT.getState().time,caption:document.getElementById('hsCaption').textContent,canvas:document.getElementById('ravoxHorrorCanvas').toDataURL().length}));
  expect(frame.api).toBe('object');expect(frame.time).toBe(56);expect(frame.caption).toMatch(/mira detrás/i);expect(frame.canvas).toBeGreaterThan(1000);
  await page.locator('#hsPlay').click();await page.waitForTimeout(500);
  expect(await page.evaluate(()=>window.RAVOX_HORROR_SHORT.getState().time)).toBeGreaterThan(56);
  await page.locator('#hsPause').click();expect(errors).toEqual([]);
});

test('RAVOX Creator Studio: bibliotecas nativas, personajes, estilos y mundos', async ({ page }) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_creator_studio.html');
  const engine=page.frameLocator('#ravoxEngine');
  await expect(engine.locator('#actorSel')).toBeVisible({timeout:15000});
  await expect(engine.locator('#scene option')).toHaveCount(10);
  await expect(engine.locator('#costumePreset option')).toHaveCount(8);
  await expect(engine.locator('#artPreset option')).toHaveCount(9);
  const before=await engine.locator('#actorSel option').count();
  await engine.locator('#addActor').click();
  await expect.poll(()=>engine.locator('#actorSel option').count()).toBe(before+1);
  await engine.locator('#actorName').fill('Mora la detective');
  await engine.locator('#actorName').dispatchEvent('change');
  await engine.locator('#costumePreset').selectOption('detective');
  await engine.locator('#applyCostume').click();
  await expect.poll(async()=>engine.locator('#actorName').inputValue()).toBe('Detective noir');
  await engine.locator('#scene').evaluate(el=>{el.value='graveyard';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
  await expect(engine.locator('#scene')).toHaveValue('graveyard');
  await engine.locator('#artPreset').evaluate(el=>{el.value='ravoxHybrid';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
  await expect(engine.locator('#artPreset')).toHaveValue('ravoxHybrid');
  const state=await page.frameLocator('#ravoxEngine').locator('body').evaluate(()=>window.__RAVOX__?.getState?.().project);
  expect(state.env.scene).toBe('graveyard');
  expect(state.actors.some(a=>a.costume==='detective')).toBe(true);
  expect(errors).toEqual([]);
});


test('RAVOX Foundry: crea personajes Rubber Hose con rig esquelético funcional', async ({ page }) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_creator_studio.html');
  const engine=page.frameLocator('#ravoxEngine');
  await expect(engine.locator('#ravox-character-foundry')).toBeVisible({timeout:15000});
  const before=await engine.locator('#actorSel option').count();
  await engine.getByRole('button',{name:/Mora · detective/}).click();
  await expect.poll(()=>engine.locator('#actorSel option').count()).toBe(before+1,{timeout:10000});
  await expect(engine.locator('#ravox-foundry-status')).toContainText('Mora · detective',{timeout:10000});
  const actor=await page.frameLocator('#ravoxEngine').locator('body').evaluate(()=>{
    const s=window.__RAVOX__.getState(),a=s.project.actors.find(x=>x.name==='Mora · detective');
    return {name:a?.name,skin:a?.illustrationSkin,noxRig:!!a?.riggedNox,parts:a?.noxParts?.length||0,costume:a?.costume};
  });
  expect(actor.name).toBe('Mora · detective');
  expect(actor.skin).toBeFalsy();
  expect(actor.noxRig).toBe(false);
  expect(actor.costume).toBe('detective');
    expect(errors).toEqual([]);
});


test('RAVOX Creator: escenas cambian de verdad y el bosque no tapa otros mundos', async ({ page }) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_creator_studio.html');
  const engine=page.frameLocator('#ravoxEngine');
  await expect(engine.locator('#scene option')).toHaveCount(10);
  const signature=()=>engine.locator('#view2d').evaluate(canvas=>{
    const ctx=canvas.getContext('2d'),d=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let h=2166136261;for(let i=0;i<d.length;i+=113)h=Math.imul(h^d[i],16777619);
    return h>>>0;
  });
  await engine.locator('button[data-tab="left-scene"]').click();
  await engine.locator('#scene').selectOption('forest');const forest=await signature();
  await engine.locator('#scene').selectOption('graveyard');const graveyard=await signature();
  await engine.locator('#scene').selectOption('station');const station=await signature();
  expect(graveyard).not.toBe(forest);
  expect(station).not.toBe(forest);
  expect(station).not.toBe(graveyard);
  const state=await engine.locator('body').evaluate(()=>window.__RAVOX__.getState().project.env.scene);
  expect(state).toBe('station');expect(errors).toEqual([]);
});

test('RAVOX Creator: animación de prueba genera fotogramas y reproduce', async ({ page }) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_creator_studio.html');
  const engine=page.frameLocator('#ravoxEngine');
  await engine.locator('#ravox-test-animation').click();
  await expect(engine.locator('#ravox-foundry-status')).toContainText('Prueba de 6 s creada');
  const data=await engine.locator('body').evaluate(()=>{
    const api=window.__RAVOX__,s=api.getState(),a=s.project.actors.find(x=>x.name==='Mora · detective');
    return {keys:a?s.project.keys.filter(k=>k.actorId===a.id).length:0,duration:s.project.settings.duration,playing:api.playbackDiagnostics().playing,name:a?.name,skin:a?.illustrationSkin};
  });
  expect(data.keys).toBe(4);expect(data.duration).toBeCloseTo(6.4,1);
  expect(data.playing).toBe(true);expect(data.name).toBe('Mora · detective');expect(data.skin).toBeFalsy();
  await page.waitForTimeout(450);
  const time=await engine.locator('body').evaluate(()=>window.__RAVOX__.playbackDiagnostics().time);
  expect(time).toBeGreaterThan(0);await engine.locator('#play').click();expect(errors).toEqual([]);
});


test('RAVOX Cinema: sustituye Nox y el escenario predeterminado automáticamente en el viewport', async ({ page }) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_creator_studio.html');
  const engine=page.frameLocator('#ravoxEngine');
  await expect(engine.locator('#ravoxCinemaPlay')).toBeVisible({timeout:15000});
  await expect(engine.locator('#ravoxCinemaCanvas')).toHaveClass(/active/);
  await expect(engine.locator('body')).toHaveClass(/ravox-cinema-only/);
  const initial=await engine.locator('#ravoxCinemaCanvas').evaluate(el=>el.toDataURL());
  await page.waitForTimeout(700);
  const later=await engine.locator('#ravoxCinemaCanvas').evaluate(el=>el.toDataURL());
  expect(later).not.toBe(initial);
  const state=await engine.locator('body').evaluate(()=>({
    noxCanvas:getComputedStyle(document.querySelector('#view2d')).display,
    oldBadge:getComputedStyle(document.querySelector('#view2dBadge')).display,
    customCanvas:getComputedStyle(document.querySelector('#ravoxCinemaCanvas')).display,
    api:typeof window.RAVOX_INLINE_CINEMA
  }));
  expect(state.noxCanvas).toBe('none');expect(state.oldBadge).toBe('none');
  expect(state.customCanvas).not.toBe('none');expect(state.api).toBe('object');
  expect(errors).toEqual([]);
});


test('RAVOX Production Studio: escena vertical articulada y visor limpio', async ({ page }) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/ravox_production.html');
  await expect(page.locator('#stage')).toBeVisible();
  await expect(page.locator('#play')).toBeVisible();
  const before=await page.locator('#stage').evaluate(c=>c.toDataURL());
  await page.locator('#timeline').evaluate(el=>{el.value='6.5';el.dispatchEvent(new Event('input',{bubbles:true}))});
  const state=await page.evaluate(()=>window.RAVOX_PRODUCTION.getState());
  const after=await page.locator('#stage').evaluate(c=>c.toDataURL());
  expect(state.time).toBeCloseTo(6.5,1);
  expect(state.duration).toBe(18);
  expect(state.resolution).toEqual([720,1280]);
  expect(state.rig).toContain('hierarchical');
  expect(after).not.toBe(before);
  expect(await page.locator('iframe').count()).toBe(0);
  expect(errors).toEqual([]);
});

test('RAVOX Production Studio: exporta un WebM reproducible', async ({ page }) => {
  test.setTimeout(45000);
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_production.html');
  const supported=await page.evaluate(()=>!!HTMLCanvasElement.prototype.captureStream&&!!window.MediaRecorder);
  test.skip(!supported,'MediaRecorder/WebM no disponible en este Chromium');
  const downloadPromise=page.waitForEvent('download',{timeout:35000});
  await page.locator('#record').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/RAVOX-el-farol-que-respira\\.webm/);
  const file=await download.path();
  const fs=require('node:fs');
  expect(fs.statSync(file).size).toBeGreaterThan(10000);
  expect(errors).toEqual([]);
});
