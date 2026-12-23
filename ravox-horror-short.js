/* RAVOX ENGINE · Short de terror: NO MIRES DEBAJO DE LA CAMA
 * Escena 2D animada proceduralmente, subtítulos sincronizados y captura WebM.
 * No usa imágenes estáticas ni recursos externos.\n * Secuencia integrada en el pipeline RAVOX.
 */
(() => {
  'use strict';
  if (window.RAVOX_HORROR_SHORT) return;
  const state = { open:false, playing:false, time:0, duration:60, raf:0, last:0, recorder:null, chunks:[], stream:null, audio:null, audioOn:false };
  const $ = id => document.getElementById(id);
  const style = document.createElement('style');
  style.textContent = `
    #ravoxHorrorBtn{position:fixed;right:16px;bottom:62px;z-index:9001;background:#401c28;color:#ffe8e8;border:1px solid #a75b68;border-radius:8px;padding:10px 14px;font:700 12px system-ui;box-shadow:0 8px 28px #0009}
    #ravoxHorrorPanel{display:none;position:fixed;inset:0;z-index:12000;background:#050409f2;color:#f5e9eb;font:13px system-ui;align-items:center;justify-content:center;padding:10px}
    #ravoxHorrorPanel.open{display:flex}
    #ravoxHorrorPanel .hs-window{width:min(1080px,98vw);max-height:96vh;overflow:auto;background:#130f16;border:1px solid #633c49;border-radius:12px;box-shadow:0 24px 90px #000}
    #ravoxHorrorPanel .hs-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #49313a}
    #ravoxHorrorPanel .hs-head strong{letter-spacing:.1em;color:#ffb8c1}
    #ravoxHorrorPanel .hs-body{padding:12px;display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:12px}
    #ravoxHorrorCanvas{width:100%;height:auto;aspect-ratio:9/16;background:#09080d;display:block;border:1px solid #50313a;border-radius:8px}
    #ravoxHorrorPanel .hs-controls{display:grid;align-content:start;gap:9px}
    #ravoxHorrorPanel button{border:1px solid #80505d;background:#34212a;color:#fff0f2;border-radius:6px;padding:9px;font:inherit}
    #ravoxHorrorPanel button.primary{background:#762e40}
    #ravoxHorrorPanel input{width:100%;accent-color:#d45b73}
    #ravoxHorrorPanel .hs-caption{color:#f5cbd1;line-height:1.5;min-height:58px;background:#21161d;padding:10px;border-radius:6px}
    #ravoxHorrorPanel .hs-muted{font-size:11px;color:#bdaab0;line-height:1.5}
    @media(max-width:700px){#ravoxHorrorPanel .hs-body{grid-template-columns:1fr}#ravoxHorrorPanel .hs-controls{grid-template-columns:repeat(2,minmax(0,1fr))}#ravoxHorrorPanel .hs-caption,#ravoxHorrorPanel .hs-muted{grid-column:1/-1}}
  `;
  document.head.appendChild(style);
  const btn=document.createElement('button');btn.id='ravoxHorrorBtn';btn.textContent='▶ Crear Short de terror';btn.type='button';document.body.appendChild(btn);
  const panel=document.createElement('div');panel.id='ravoxHorrorPanel';panel.setAttribute('aria-hidden','true');
  panel.innerHTML=`<div class="hs-window" role="dialog" aria-modal="true" aria-label="Creador de short de terror">
    <div class="hs-head"><div><strong>RAVOX · HORROR SHORT</strong><div class="hs-muted">NO MIRES DEBAJO DE LA CAMA · 9:16 · 60 segundos</div></div><button id="hsClose">Cerrar ✕</button></div>
    <div class="hs-body"><section><canvas id="ravoxHorrorCanvas" width="720" height="1280"></canvas><div class="hs-muted">Animación procedural original · personaje articulado · cámara · iluminación · interferencia analógica</div></section>
    <section class="hs-controls"><div id="hsCaption" class="hs-caption">Pulsa reproducir para ver la historia completa.</div>
    <button id="hsPlay" class="primary">▶ Reproducir historia</button><button id="hsPause">Ⅱ Pausar</button><button id="hsRestart">↺ Reiniciar</button>
    <label>Tiempo <input id="hsTime" type="range" min="0" max="60" step=".05" value="0"></label><output id="hsClock">00:00 / 01:00</output>
    <button id="hsAudio">♫ Activar ambiente sonoro</button><button id="hsExport" class="primary">● Exportar vídeo WebM</button>
    <div id="hsStatus" class="hs-muted" role="status">Listo para reproducir. El audio sintético es opcional.</div>
    <div class="hs-muted">La exportación graba la animación en tiempo real. Mantén esta ventana abierta hasta que finalice.</div></section></div></div>`;
  document.body.appendChild(panel);
  const canvas=$('ravoxHorrorCanvas'),ctx=canvas.getContext('2d');
  const captions=[
    [0,'3:17 A. M. Una notificación ilumina la habitación. «No mires debajo de tu cama».'],
    [6,'JOVEN: «¿Quién demonios envía mensajes a esta hora?»'],
    [11,'«Ya sé que estás despierto».'],
    [15,'Toc... Toc... Toc... Tres golpes vienen de debajo de la cama.'],
    [23,'«No respondas cuando te llame».'],
    [28,'VOZ BAJA: «Oye... ¿puedes ayudarme?»'],
    [35,'El joven ilumina el suelo con la cámara de su teléfono.'],
    [41,'No hay nada debajo de la cama. Por un instante, todo parece normal.'],
    [47,'«¿Por qué estás mirando debajo de la cama?»'],
    [51,'«TE DIJE QUE NO MIRARAS DEBAJO DE LA CAMA».'],
    [55,'VOZ DETRÁS DE ÉL: «Ahora mira detrás de ti...»'],
    [59,'¿Y TÚ? ¿HABRÍAS MIRADO?']
  ];
  function segment(t){return t<15?0:t<35?1:2;}
  function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
  function text(str,x,y,size=22,color='#f6e9e9',align='center'){ctx.save();ctx.font='700 '+size+'px system-ui';ctx.textAlign=align;ctx.fillStyle=color;ctx.shadowColor='#000';ctx.shadowBlur=8;ctx.fillText(str,x,y);ctx.restore()}
  function drawRoom(t){
    const g=ctx.createLinearGradient(0,0,0,1280);g.addColorStop(0,'#171522');g.addColorStop(.65,'#090a12');g.addColorStop(1,'#030408');ctx.fillStyle=g;ctx.fillRect(0,0,720,1280);
    ctx.fillStyle='#24202c';ctx.fillRect(0,0,720,680);ctx.strokeStyle='#39313e';ctx.lineWidth=5;
    for(let x=0;x<720;x+=120){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,680);ctx.stroke()}
    ctx.fillStyle='#0a0a10';ctx.fillRect(0,680,720,600);
    // ventana lluviosa
    rounded(60,110,190,280,8,'#090d18','#514454');ctx.fillStyle='#1b2333';ctx.fillRect(72,122,166,256);
    ctx.strokeStyle='#607084';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(155,122);ctx.lineTo(155,378);ctx.moveTo(72,250);ctx.lineTo(238,250);ctx.stroke();
    for(let i=0;i<24;i++){const x=75+(i*37+t*38)%160,y=(i*61+t*145)%250+125;ctx.strokeStyle='rgba(160,190,215,.32)';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-5,y+24);ctx.stroke()}
    // mesita y lámpara
    rounded(480,420,170,220,8,'#241d28','#51404b');ctx.fillStyle='#15121a';ctx.fillRect(495,435,140,18);ctx.fillStyle='#5a3e4a';ctx.fillRect(510,450,110,8);
    ctx.fillStyle='#3a2d39';ctx.beginPath();ctx.moveTo(520,420);ctx.lineTo(550,350);ctx.lineTo(605,350);ctx.lineTo(630,420);ctx.closePath();ctx.fill();
    const lamp=ctx.createRadialGradient(570,405,10,570,405,210);lamp.addColorStop(0,'rgba(218,157,112,.18)');lamp.addColorStop(1,'rgba(218,157,112,0)');ctx.fillStyle=lamp;ctx.fillRect(340,190,380,450);
    // cama
    rounded(95,690,550,300,20,'#302735','#65505e');ctx.fillStyle='#17141e';ctx.fillRect(110,850,520,170);
    rounded(110,650,520,210,28,'#504252','#786176');rounded(130,670,220,115,18,'#8a7888');rounded(365,670,245,115,18,'#79677b');
    ctx.fillStyle='#1c1721';ctx.fillRect(90,960,570,26);ctx.fillStyle='#312331';ctx.fillRect(120,985,28,85);ctx.fillRect(600,985,28,85);
    // sombra debajo
    const sh=ctx.createRadialGradient(360,1000,15,360,1000,300);sh.addColorStop(0,'rgba(0,0,0,.98)');sh.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=sh;ctx.fillRect(70,860,580,270);
  }
  function drawBoy(t,back=false){
    const bob=Math.sin(t*5)*3, x=360+(t>50?Math.sin(t*2)*2:0), y=570+bob;
    ctx.save();ctx.translate(x,y);ctx.rotate(t>53?-.08:0);
    // piernas / cuerpo articulados
    ctx.strokeStyle='#171923';ctx.lineWidth=32;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-28,145);ctx.lineTo(-38+Math.sin(t*3)*7,245);ctx.moveTo(28,145);ctx.lineTo(42-Math.sin(t*3)*7,245);ctx.stroke();
    ctx.fillStyle='#10131d';ctx.fillRect(-65,235,55,22);ctx.fillRect(18,235,55,22);
    ctx.fillStyle='#34303c';ctx.beginPath();ctx.moveTo(-65,30);ctx.lineTo(65,30);ctx.lineTo(82,165);ctx.lineTo(-80,165);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#bd8d7b';ctx.lineWidth=23;ctx.beginPath();ctx.moveTo(-57,55);ctx.lineTo(-95,125);ctx.moveTo(57,55);ctx.lineTo(85,115);ctx.stroke();
    // brazo con teléfono
    ctx.strokeStyle='#bd8d7b';ctx.lineWidth=19;ctx.beginPath();ctx.moveTo(55,55);ctx.lineTo(105,5);ctx.lineTo(110,-45);ctx.stroke();
    rounded(94,-115,35,66,7,'#111722','#7c8da5');ctx.fillStyle='#8eb8d2';ctx.fillRect(100,-107,23,42);ctx.fillStyle='rgba(139,193,229,.12)';ctx.beginPath();ctx.arc(112,-80,110,0,Math.PI*2);ctx.fill();
    // cabeza
    ctx.fillStyle='#c99a88';ctx.beginPath();ctx.ellipse(0,-18,57,68,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#1a1922';ctx.beginPath();ctx.arc(0,-48,59,Math.PI,Math.PI*2);ctx.lineTo(48,-10);ctx.quadraticCurveTo(12,-37,-45,-8);ctx.closePath();ctx.fill();
    ctx.fillStyle='#211d28';ctx.beginPath();ctx.arc(-20,-16,5,0,Math.PI*2);ctx.arc(20,-16,5,0,Math.PI*2);ctx.fill();
    if(t>28&&t<48){ctx.strokeStyle='#f5d5c9';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,7,11,0,Math.PI);ctx.stroke()}
    ctx.restore();
  }
  function drawPhone(t){
    const pulse=.5+.5*Math.sin(t*8);rounded(155,180,410,300,18,'#111722','#687589');
    rounded(173,198,374,264,10,'#d9dce0');text('MENSAJES',360,235,22,'#293340');
    const msg=t<11?'No mires debajo de tu cama':t<22?'Ya sé que estás despierto':t<34?'No respondas cuando te llame':t<48?'¿Por qué estás mirando debajo de la cama?':'TE DIJE QUE NO MIRARAS DEBAJO DE LA CAMA';
    rounded(195,270,320,95,16,'#b9c9d4');ctx.save();ctx.font='600 22px system-ui';ctx.fillStyle='#17212a';ctx.textAlign='center';const words=msg.split(' ');let line='',yy=305;for(const w of words){const test=line+w+' ';if(ctx.measureText(test).width>270){ctx.fillText(line,355,yy);line=w+' ';yy+=28}else line=test}ctx.fillText(line,355,yy);ctx.restore();
    text('Número desconocido',360,430,15,'#667583');
    if(t>14&&t<35){ctx.save();ctx.globalAlpha=.5+.5*pulse;ctx.strokeStyle='#b34d60';ctx.lineWidth=5;ctx.beginPath();ctx.arc(360,1010,100+ pulse*14,0,Math.PI*2);ctx.stroke();ctx.restore()}
  }
  function drawUnderBed(t){
    const reveal=Math.max(0,Math.min(1,(t-25)/9));ctx.save();ctx.globalAlpha=reveal;
    ctx.fillStyle='#010105';ctx.beginPath();ctx.ellipse(360,1005,185,74,0,0,Math.PI*2);ctx.fill();
    const blink=Math.sin(t*2.8)>0.91?0:1;for(const x of [300,420]){ctx.fillStyle='#d8c5b2';ctx.shadowColor='#d44b5c';ctx.shadowBlur=24;ctx.beginPath();ctx.ellipse(x,990,15,7*blink,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#08080c';ctx.beginPath();ctx.arc(x,990,4,0,Math.PI*2);ctx.fill()}
    ctx.restore();
  }
  function drawBehind(t){
    if(t<52)return;const a=Math.min(1,(t-52)/3);ctx.save();ctx.globalAlpha=a;
    const x=360+Math.sin(t*2)*4;ctx.fillStyle='#030307';ctx.beginPath();ctx.ellipse(x,400,105,190,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#09070d';ctx.beginPath();ctx.ellipse(x,280,84,100,0,0,Math.PI*2);ctx.fill();
    for(const dx of [-30,30]){ctx.fillStyle='#e9d6c7';ctx.shadowColor='#d23b55';ctx.shadowBlur=20;ctx.beginPath();ctx.ellipse(x+dx,275,10,4,0,0,Math.PI*2);ctx.fill()}
    ctx.restore();
  }
  function draw(t){
    ctx.save();ctx.setTransform(1,0,0,1,0,0);drawRoom(t);
    if(t<15){drawBoy(t);drawPhone(t)}else if(t<35){drawBoy(t);drawUnderBed(t);if(t>26)text('TOC... TOC... TOC...',360,1120,30,'#e2b7bd')}else{drawBoy(t);drawUnderBed(t);drawBehind(t)}
    // cinematic lighting and analogue film
    const vign=ctx.createRadialGradient(360,620,220,360,640,800);vign.addColorStop(0,'rgba(0,0,0,0)');vign.addColorStop(1,'rgba(0,0,0,.78)');ctx.fillStyle=vign;ctx.fillRect(0,0,720,1280);
    const grain=(Math.sin(t*73)*.5+.5);ctx.fillStyle='rgba(255,255,255,'+(0.015+grain*.012)+')';for(let i=0;i<90;i++){const x=(i*97+Math.floor(t*23)*13)%720,y=(i*193+Math.floor(t*37)*17)%1280;ctx.fillRect(x,y,2,2)}
    if(t>57.5){ctx.fillStyle='rgba(0,0,0,'+Math.min(.92,(t-57.5)*.38)+')';ctx.fillRect(0,0,720,1280)}
    if(t>58.4)text('¿Y TÚ? ¿HABRÍAS MIRADO?',360,1090,28,'#fff');
    if(t>14&&t<16||t>26&&t<29||t>50&&t<52){ctx.fillStyle='rgba(190,35,57,.10)';ctx.fillRect(0,0,720,1280)}
    ctx.restore();
    let cap=captions[0][1];for(const [at,line] of captions)if(t>=at)cap=line;
    $('hsCaption').textContent=cap;$('hsTime').value=t;$('hsClock').textContent=clock(t)+' / 01:00';
  }
  function clock(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')}
  function tick(now){if(!state.playing)return;const dt=Math.min(.08,(now-state.last)/1000||0);state.last=now;state.time=Math.min(60,state.time+dt);draw(state.time);if(state.time>=60){pause();if(state.recorder&&state.recorder.state==='recording')state.recorder.stop();return}state.raf=requestAnimationFrame(tick)}
  function play(){if(state.time>=60)state.time=0;state.playing=true;state.last=performance.now();$('hsStatus').textContent='Reproduciendo animación…';cancelAnimationFrame(state.raf);state.raf=requestAnimationFrame(tick)}
  function pause(){state.playing=false;cancelAnimationFrame(state.raf);$('hsStatus').textContent='Reproducción pausada.'}
  function tone(freq,dur,vol=.025){if(!state.audioOn)return;try{if(!state.audio)state.audio=new(window.AudioContext||window.webkitAudioContext)();const o=state.audio.createOscillator(),g=state.audio.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(vol,state.audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,state.audio.currentTime+dur);o.connect(g);g.connect(state.audio.destination);o.start();o.stop(state.audio.currentTime+dur)}catch(e){}}
  function exportVideo(){if(!canvas.captureStream||!window.MediaRecorder){$('hsStatus').textContent='Este navegador no admite captura WebM.';return}
    pause();state.time=0;draw(0);state.chunks=[];state.stream=canvas.captureStream(30);
    const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))||'';
    try{state.recorder=new MediaRecorder(state.stream,mime?{mimeType:mime}:undefined);state.recorder.ondataavailable=e=>{if(e.data.size)state.chunks.push(e.data)};state.recorder.onstop=()=>{const blob=new Blob(state.chunks,{type:'video/webm'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ravox-no-mires-debajo-de-la-cama.webm';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);state.stream.getTracks().forEach(x=>x.stop());$('hsStatus').textContent='Vídeo WebM exportado ('+Math.round(blob.size/1024)+' KB).';};state.recorder.start(500);$('hsStatus').textContent='Grabando los 60 segundos. No cierres el panel…';play();}
    catch(e){$('hsStatus').textContent='No se pudo iniciar la grabación: '+e.message;}}
  btn.addEventListener('click',()=>{state.open=true;panel.classList.add('open');panel.setAttribute('aria-hidden','false');draw(state.time)});
  $('hsClose').addEventListener('click',()=>{pause();panel.classList.remove('open');panel.setAttribute('aria-hidden','true');});
  $('hsPlay').addEventListener('click',play);$('hsPause').addEventListener('click',pause);
  $('hsRestart').addEventListener('click',()=>{pause();state.time=0;draw(0)});
  $('hsTime').addEventListener('input',e=>{pause();state.time=Number(e.target.value);draw(state.time)});
  $('hsAudio').addEventListener('click',()=>{state.audioOn=!state.audioOn;$('hsAudio').textContent=state.audioOn?'♫ Ambiente sonoro activado':'♫ Activar ambiente sonoro';if(state.audioOn){tone(58,.7,.04);$('hsStatus').textContent='Audio sintético activado. Pulsa reproducir.'}});
  $('hsExport').addEventListener('click',exportVideo);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.open){pause();panel.classList.remove('open');panel.setAttribute('aria-hidden','true')}});
  draw(0);
  window.RAVOX_HORROR_SHORT={title:'No mires debajo de la cama',duration:60,format:'9:16',getState:()=>({time:state.time,playing:state.playing,open:state.open}),play,pause,seek:t=>{pause();state.time=Math.max(0,Math.min(60,Number(t)||0));draw(state.time)},renderFrame:draw,exportVideo};
})();