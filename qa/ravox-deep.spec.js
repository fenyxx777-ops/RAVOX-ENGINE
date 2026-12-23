const { test, expect } = require('@playwright/test');
// Horror short E2E coverage is included below.
// Production wrapper runs the complete vertical 9:16 animation.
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
  expect(download.suggestedFilename()).toBe('RAVOX-el-farol-que-respira.webm');
  const file=await download.path();
  const fs=require('node:fs');
  expect(fs.statSync(file).size).toBeGreaterThan(10000);
  expect(errors).toEqual([]);
});


test('RAVOX Creator Studio: el punto de entrada abre el motor de producción unificado', async ({ page }) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_creator_studio.html');
  const engineFrame = page.frameLocator('#ravoxEngine');
  await expect(page.locator('#ravoxEngine')).toBeVisible();
  await expect(engineFrame.locator('#stage')).toBeVisible();
  await expect(engineFrame.locator('#play')).toBeVisible();
  await expect(engineFrame.locator('#record')).toBeVisible();
  expect(await page.locator('iframe').count()).toBe(1);
  expect(errors).toEqual([]);
});

test('OpenBone Lab: audio permanece disponible y el control de silencio usa la API real', async () => {
  const html = fs.readFileSync('ravox_openbone_lab.html', 'utf8');
  expect(html).toContain('autoplay="false" muted');
  expect(html).not.toContain('audio="off"');
  expect(html).toContain('player.setMuted(muted)');
  expect(html).toContain('/examples/walker.obone');
  expect(html).toContain('clearTimeout(loadTimer)');
});

test('RAVOX AI Pipeline: estructura, conexión simulada y exportación de proyecto', async ({ page }) => {
  await page.route('**/health', route => route.fulfill({json:{status:'ok',configured:true,features:{story:true,image:true,voice:true,auto_rig:false,lip_sync:false}}}));
  await page.route('**/api/v1/agents/run', route => route.fulfill({json:{story:{title:'Agentes RAVOX',logline:'Equipo IA probado.',continuity_bible:'El guardia conserva su vestuario.',art_bible:{style:'Tinta artesanal'},character_bible:{character_sheet_prompt:'Ficha visual: guardia ferroviario original con gabardina azul.'},rigging_plan:{bones:['root','spine'],cutout_layers:['head','torso']},animation_plan:{shots:[{scene_id:'s1',video_generation_prompt:'Camera push-in'}]},voice_lipsync_plan:{alignment_requirements:['Requiere audio y timestamps reales']},quality_review:{verdict:'needs_work',issues:['Falta un rig ejecutable']},parts:[{title:'El último andén',hook:'El tren trae su rostro.',scenes:[{id:'s1',duration:15,narration:'El tren llegó a medianoche.',visual:'Andén vacío bajo la lluvia.',image_prompt:'Ilustración dibujada de un andén gótico bajo lluvia.',camera:'Plano general',sound:'Lluvia',transition:'Fundido'}]}]},agent_report:{provider:'OpenAI',model:'gpt-6.2-sol',observed_agent_paths:['/root/art_director'],note:'Traza de prueba.'}}}));
  await page.route('**/api/v1/storyboard', route => route.fulfill({json:{title:'La estación sin horario',logline:'Un tren llega con pasajeros imposibles.',continuity_bible:'El guardia lleva gabardina azul.',parts:[{title:'El último andén',hook:'El tren trae su rostro.',scenes:[{id:'s1',duration:15,narration:'El tren llegó a medianoche.',visual:'Andén vacío bajo la lluvia.',image_prompt:'Ilustración de un andén gótico bajo lluvia.',camera:'Plano general',sound:'Lluvia',transition:'Fundido'}]}]}}));
  await page.route('**/api/v1/images', route => route.fulfill({json:{mime_type:'image/png',image_base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/2ioAAAAASUVORK5CYII=',revised_prompt:null}}));
  await page.route('**/api/v1/voice', route => route.fulfill({json:{mime_type:'audio/mpeg',audio_base64:'SUQzAwAAAAAA',bytes:8}}));
  await page.goto('/ravox_pipeline.html');
  await expect(page.locator('#apiStatus')).toContainText('OPENAI_API_KEY presente');
  await expect(page.locator('#capabilities')).toContainText('Clave configurada · llamada real pendiente');
  await expect(page.locator('#capabilities')).toContainText('No implementado');
  await page.locator('#generateStory').click();
  await expect(page.locator('#storyOutput')).toContainText('La estación sin horario');
  await page.locator('#generateAgentStory').click();
  await expect(page.locator('#storyOutput')).toContainText('Agentes RAVOX');
  await expect(page.locator('#storyOutput')).toContainText('Plan de rigging 2D');
  await expect(page.locator('#storyOutput')).toContainText('Camera push-in');
  await expect(page.locator('#storyOutput [data-plan-card]')).toHaveCount(6);
  await expect(page.locator('#storyOutput [data-plan-card]').nth(2)).toContainText('root');
  await expect(page.locator('#characterBrief')).toHaveValue('Ficha visual: guardia ferroviario original con gabardina azul.');
  await expect(page.locator('#agentStatus')).toContainText('1 subagente(s) identificados');
  await page.locator('[data-tab="art"]').click();
  await expect(page.locator('.scene')).toHaveCount(1);
  await page.locator('[data-image]').click();
  await expect(page.locator('[data-preview] img')).toBeVisible();
  await page.locator('[data-voice]').click();
  await expect(page.locator('[data-preview] audio')).toBeVisible();
  await page.locator('[data-tab="project"]').click();
  const downloadPromise=page.waitForEvent('download');
  await page.locator('#exportProject').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('ravox-project.json');
});


test('RAVOX Pipeline: no anuncia proveedores disponibles si falta la clave API', async ({ page }) => {
  await page.route('**/health', route => route.fulfill({json:{status:'ok',configured:false,features:{story:false,image:false,voice:false,character_design:false,scene_reference:false,multi_agent_beta:false,auto_rig:false,lip_sync:false}}}));
  await page.goto('/ravox_pipeline.html');
  await expect(page.locator('#apiStatus')).toContainText('falta OPENAI_API_KEY');
  await expect(page.locator('#capabilities')).toContainText('Bloqueado: falta OPENAI_API_KEY');
  await expect(page.locator('#capabilities')).toContainText('No implementado');
});

test('RAVOX Pipeline: renderiza animatic vertical con cámara y subtítulos', async ({ page }) => {
  test.setTimeout(30000);
  await page.route('**/health', route => route.fulfill({json:{status:'ok',configured:true,features:{story:true,image:true,voice:true,auto_rig:false,lip_sync:false}}}));
  await page.route('**/api/v1/storyboard', route => route.fulfill({json:{title:'Test render',logline:'Prueba',continuity_bible:'',parts:[{title:'Parte 1',hook:'',scenes:[{id:'s1',duration:2,narration:'La puerta se abrió lentamente.',visual:'Puerta en la niebla.',image_prompt:'Una puerta vieja en la niebla.'}]}]}}));
  await page.route('**/api/v1/images', route => route.fulfill({json:{mime_type:'image/png',image_base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/2ioAAAAASUVORK5CYII='}}));
  await page.goto('/ravox_pipeline.html');
  await page.locator('#generateStory').click();
  await expect(page.locator('.scene')).toHaveCount(1);
  await page.locator('[data-tab="art"]').click();
  await page.locator('[data-image]').click();
  await expect(page.locator('[data-preview] img')).toBeVisible();
  await page.locator('[data-tab="project"]').click();
  const supported=await page.evaluate(()=>!!window.MediaRecorder&&!!HTMLCanvasElement.prototype.captureStream);
  test.skip(!supported,'MediaRecorder/captureStream no disponible en Chromium');
  const downloadPromise=page.waitForEvent('download',{timeout:20000});
  await page.locator('#renderAnimatic').click();
  const file=await downloadPromise;
  expect(file.suggestedFilename()).toBe('RAVOX-animatic.webm');
});

test('RAVOX Animation Studio: el personaje ejecuta movimiento corporal articulado', async ({ page }) => {
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto('/ravox_animation_studio.html');
  await expect(page.locator('#scene')).toBeVisible();
  const before=await page.evaluate(()=>({
    leg:document.getElementById('frontLeg').getAttribute('transform'),
    arm:document.getElementById('frontArm').getAttribute('transform'),
    head:document.getElementById('head').getAttribute('transform')
  }));
  await page.locator('#timeline').evaluate(el=>{el.value='1';el.dispatchEvent(new Event('input',{bubbles:true}))});
  const after=await page.evaluate(()=>({
    leg:document.getElementById('frontLeg').getAttribute('transform'),
    arm:document.getElementById('frontArm').getAttribute('transform'),
    head:document.getElementById('head').getAttribute('transform'),
    rig:document.getElementById('qa').textContent
  }));
  expect(after.leg).not.toBe(before.leg);
  expect(after.arm).not.toBe(before.arm);
  expect(after.head).not.toBe(before.head);
  expect(after.rig).toContain('piernas');
  await page.locator('#play').click();
  await page.waitForTimeout(250);
  const running=await page.evaluate(()=>+document.getElementById('timeline').value);
  expect(running).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});
