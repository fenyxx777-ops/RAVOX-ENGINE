/* RAVOX ENGINE · Rigby2D adapter
 * Rigby2D runtime source: https://github.com/jaisurya-dev-art/rigby2d
 * Pinned upstream revision: 681c1a4847bde7da05cb369350052c99d261dd99
 * SPDX-License-Identifier: MIT OR Apache-2.0 (upstream runtime).
 */
(() => {
  'use strict';
  if (window.RAVOX_RIGBY2D) return;

  const UPSTREAM = 'https://cdn.jsdelivr.net/gh/jaisurya-dev-art/rigby2d@681c1a4847bde7da05cb369350052c99d261dd99/src';
  const state = {
    status: 'idle', runtime: null, skeleton: null, pose: null, player: null,
    renderer: null, textures: null, raf: 0, last: 0, images: [],
    camera: { x: 0, y: 0, zoom: 1.25 }, error: ''
  };
  const api = window.RAVOX_RIGBY2D = {
    name: 'Rigby2D', version: '0.6-beta', upstreamRevision: '681c1a4847bde7da05cb369350052c99d261dd99',
    status: 'idle', getState: () => ({ status: state.status, skeleton: state.skeleton?.name || null,
      bones: state.skeleton?.bones?.length || 0, animations: state.skeleton?.animations?.map(a => a.name) || [],
      error: state.error }),
    loadRuntime, loadFiles, play, stop
  };

  const style = document.createElement('style');
  style.textContent = `
    #ravoxRigbyBtn{position:fixed;right:16px;bottom:16px;z-index:9000;border:1px solid #7c9dce;border-radius:8px;padding:10px 14px;background:#17263a;color:#eaf2ff;font:700 12px system-ui;box-shadow:0 8px 28px #0008}
    #ravoxRigbyPanel{display:none;position:fixed;inset:0;z-index:11000;background:#050910eF;align-items:center;justify-content:center;padding:14px;font:13px system-ui;color:#e8eef7}
    #ravoxRigbyPanel.open{display:flex}
    #ravoxRigbyPanel .rb-window{width:min(1040px,98vw);max-height:94vh;overflow:auto;background:#101a28;border:1px solid #4d6584;border-radius:12px;box-shadow:0 24px 90px #000c}
    #ravoxRigbyPanel .rb-head{display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid #34445a}
    #ravoxRigbyPanel .rb-head strong{color:#a9d5ff;letter-spacing:.08em}
    #ravoxRigbyPanel .rb-body{padding:16px;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(240px,.7fr);gap:14px}
    #ravoxRigbyPanel canvas{width:100%;height:auto;aspect-ratio:9/6.5;background:#080e18;border:1px solid #34445a;border-radius:8px;display:block}
    #ravoxRigbyPanel button,#ravoxRigbyPanel select,#ravoxRigbyPanel input{font:inherit}
    #ravoxRigbyPanel button{border:1px solid #536982;border-radius:6px;background:#22334a;color:#eef5ff;padding:8px 10px}
    #ravoxRigbyPanel button.primary{background:#315b83;border-color:#78a8d5}
    #ravoxRigbyPanel .rb-controls{display:grid;gap:9px;align-content:start}
    #ravoxRigbyPanel .rb-controls label{display:grid;gap:5px;color:#b7c8dc}
    #ravoxRigbyPanel input[type=file],#ravoxRigbyPanel select{width:100%;padding:7px;background:#0a1320;color:#eef5ff;border:1px solid #40536b;border-radius:6px}
    #ravoxRigbyPanel .rb-status{padding:9px;border-radius:6px;background:#0a1320;color:#a8d5bd;line-height:1.5;overflow-wrap:anywhere}
    #ravoxRigbyPanel .rb-muted{color:#9cacc0;line-height:1.5;font-size:12px}
    @media(max-width:720px){#ravoxRigbyPanel .rb-body{grid-template-columns:1fr}#ravoxRigbyPanel .rb-window{max-height:96vh}}
  `;
  document.head.appendChild(style);

  const button = document.createElement('button');
  button.id = 'ravoxRigbyBtn';
  button.type = 'button';
  button.textContent = '✦ Rigby2D';
  button.title = 'Abrir runtime de animación esquelética Rigby2D';
  document.body.appendChild(button);

  const panel = document.createElement('div');
  panel.id = 'ravoxRigbyPanel';
  panel.setAttribute('aria-hidden', 'true');
  panel.innerHTML = `
    <div class="rb-window" role="dialog" aria-modal="true" aria-label="Integración Rigby2D">
      <div class="rb-head"><div><strong>RAVOX × RIGBY2D</strong><div class="rb-muted">Runtime 2D esquelético · huesos · mallas · IK · pistas de animación</div></div><button id="rbClose" type="button">Cerrar ✕</button></div>
      <div class="rb-body">
        <section><canvas id="rbCanvas" width="900" height="650" aria-label="Vista previa de Rigby2D"></canvas><p class="rb-muted">Vista previa del runtime oficial JavaScript de Rigby2D. Carga un esqueleto exportado en JSON, su atlas y las imágenes de página.</p></section>
        <section class="rb-controls">
          <div id="rbStatus" class="rb-status" role="status">Runtime pendiente de inicializar. Pulsa «Inicializar Rigby2D» para cargar el motor.</div>
          <button id="rbInit" class="primary" type="button">Inicializar Rigby2D</button>
          <label>Esqueleto (.json)<input id="rbJson" type="file" accept=".json,application/json"></label>
          <label>Atlas (.atlas)<input id="rbAtlas" type="file" accept=".atlas,.txt,text/plain"></label>
          <label>Imágenes de atlas (.png)<input id="rbImages" type="file" accept="image/png,image/webp" multiple></label>
          <button id="rbLoad" type="button">Cargar personaje</button>
          <label>Animación<select id="rbAnimation" disabled><option value="">Sin animación</option></select></label>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button id="rbPlay" type="button" disabled>▶ Reproducir</button><button id="rbStop" type="button" disabled>■ Detener</button></div>
          <label>Zoom <input id="rbZoom" type="range" min="0.25" max="4" step="0.05" value="1.25"></label>
          <div class="rb-muted">Formatos de entrada: Skeleton JSON compatible (3.8/4.x según compatibilidad del runtime), atlas y PNG. El archivo de trabajo .rigby se abre/exporta desde el editor oficial.</div>
          <div class="rb-muted">Runtime Rigby2D 0.6 beta · código abierto MIT / Apache-2.0 · revisión fijada para reproducibilidad.</div>
        </section>
      </div>
    </div>`;
  document.body.appendChild(panel);

  const $ = id => document.getElementById(id);
  const status = (message, error = false) => {
    $('rbStatus').textContent = message;
    $('rbStatus').style.color = error ? '#ffaaa5' : '#a8d5bd';
  };
  const close = () => { panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true'); };
  button.addEventListener('click', () => { panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false'); });
  $('rbClose').addEventListener('click', close);
  panel.addEventListener('click', e => { if (e.target === panel) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
  $('rbZoom').addEventListener('input', e => { state.camera.zoom = Number(e.target.value); });

  async function loadRuntime() {
    if (state.runtime) return state.runtime;
    state.status = api.status = 'loading';
    status('Descargando runtime oficial Rigby2D…');
    try {
      const [core, webgl] = await Promise.all([
        import(UPSTREAM + '/core/index.js'),
        import(UPSTREAM + '/webgl/renderer.js')
      ]);
      for (const key of ['Pose','AnimationState','readSkeletonJson','parseAtlas']) {
        if (typeof core[key] !== 'function') throw new Error('Falta export requerido del runtime: ' + key);
      }
      if (typeof webgl.WebGLRenderer !== 'function') throw new Error('No se pudo cargar el renderer WebGL de Rigby2D.');
      state.runtime = { ...core, WebGLRenderer: webgl.WebGLRenderer };
      const canvas = $('rbCanvas');
      const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
      if (!gl) throw new Error('Este navegador no ofrece WebGL para el runtime Rigby2D.');
      state.renderer = new state.runtime.WebGLRenderer(gl);
      state.status = api.status = 'ready';
      status('Rigby2D inicializado. Selecciona JSON, atlas y las imágenes PNG del personaje.');
      return state.runtime;
    } catch (error) {
      state.status = api.status = 'error';
      state.error = error?.message || String(error);
      status('No se pudo inicializar Rigby2D: ' + state.error, true);
      throw error;
    }
  }

  async function loadFiles() {
    const runtime = await loadRuntime();
    const jsonFile = $('rbJson').files[0], atlasFile = $('rbAtlas').files[0];
    const imageFiles = [...$('rbImages').files];
    if (!jsonFile || !atlasFile || !imageFiles.length) throw new Error('Selecciona un JSON, un atlas y al menos una imagen PNG.');
    const json = JSON.parse(await jsonFile.text());
    const parsed = runtime.readSkeletonJson(json, jsonFile.name.replace(/\.json$/i, ''));
    const atlas = runtime.parseAtlas(await atlasFile.text());
    const imageMap = {};
    state.images.forEach(image => { try { URL.revokeObjectURL(image.url); } catch {} });
    state.images = [];
    for (const file of imageFiles) {
      const image = new Image();
      const url = URL.createObjectURL(file);
      state.images.push({ image, url });
      image.src = url;
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('No se pudo leer la imagen ' + file.name));
      });
      imageMap[file.name] = image;
    }
    const missing = (atlas.pages || []).filter(page => !imageMap[page.name]);
    if (missing.length) throw new Error('Faltan imágenes de atlas: ' + missing.map(page => page.name).join(', '));
    state.skeleton = parsed.skeleton;
    state.pose = new runtime.Pose(state.skeleton);
    state.player = new runtime.AnimationState();
    state.textures = state.renderer.atlasTextures(atlas, imageMap);
    const select = $('rbAnimation');
    select.innerHTML = '<option value="">Pose de reposo</option>';
    for (const animation of state.skeleton.animations || []) {
      const option = document.createElement('option');
      option.value = animation.name; option.textContent = animation.name; select.appendChild(option);
    }
    select.disabled = !(state.skeleton.animations || []).length;
    $('rbPlay').disabled = !select.options.length || select.options.length < 2;
    $('rbStop').disabled = false;
    state.status = api.status = 'loaded';
    status('Personaje cargado: ' + state.skeleton.name + ' · ' + state.skeleton.bones.length + ' huesos · ' + (state.skeleton.animations || []).length + ' animaciones.');
    startLoop();
    return api.getState();
  }

  function play(name) {
    if (!state.skeleton || !state.player) return false;
    state.player.stop();
    if (name) {
      const ok = state.player.play(state.skeleton, name, true, 0.18);
      if (!ok) throw new Error('La animación no existe: ' + name);
    }
    return true;
  }
  function stop() {
    state.player?.stop();
    if (state.pose && state.skeleton) state.pose.setToSetup(state.skeleton);
    return true;
  }
  function startLoop() {
    if (state.raf) cancelAnimationFrame(state.raf);
    const frame = now => {
      if (!state.skeleton || !state.renderer) return;
      const dt = state.last ? Math.min(0.05, (now - state.last) / 1000) : 1 / 60;
      state.last = now;
      state.player.update(state.skeleton, dt);
      state.player.apply(state.skeleton, state.pose);
      const canvas = $('rbCanvas');
      const gl = canvas.getContext('webgl');
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.025, 0.045, 0.075, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      state.renderer.begin(canvas.width, canvas.height, state.camera);
      state.renderer.drawSkeleton(state.skeleton, state.pose, state.textures);
      state.renderer.end();
      state.raf = requestAnimationFrame(frame);
    };
    state.raf = requestAnimationFrame(frame);
  }

  $('rbInit').addEventListener('click', () => loadRuntime().catch(() => {}));
  $('rbLoad').addEventListener('click', async () => {
    try { await loadFiles(); }
    catch (error) { state.error = error?.message || String(error); status(state.error, true); }
  });
  $('rbAnimation').addEventListener('change', e => {
    try { play(e.target.value); } catch (error) { status(error.message, true); }
  });
  $('rbPlay').addEventListener('click', () => {
    try { play($('rbAnimation').value); } catch (error) { status(error.message, true); }
  });
  $('rbStop').addEventListener('click', () => stop());
})();