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
    <div class="hs-head"><div><strong>RAVOX · HORROR SHORT</strong><div class="hs-muted">RUBBER HOSE 1930s · TINTA Y CELULOIDE · 9:16 · 60 segundos</div></div><button id="hsClose">Cerrar ✕</button></div>
    <div class="hs-body"><section><canvas id="ravoxHorrorCanvas" width="720" height="1280"></canvas><div class="hs-muted">Dirección RAVOX: Rubber Hose 1930s · dibujo entintado · fondos pintados · celuloide envejecido</div></section>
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
    // RAVOX ART DIRECTION: hand-inked 1930s Rubber Hose, dark fairy-tale horror.
    const g=ctx.createLinearGradient(0,0,0,1280);g.addColorStop(0,'#77736b');g.addColorStop(.42,'#4d4a46');g.addColorStop(1,'#171719');ctx.fillStyle=g;ctx.fillRect(0,0,720,1280);
    // wallpaper, irregular inked damask pattern
    ctx.fillStyle='#77716a';ctx.fillRect(0,0,720,760);ctx.strokeStyle='rgba(20,19,19,.28)';ctx.lineWidth=2;
    for(let y=24;y<760;y+=62)for(let x=24+(Math.floor(y/62)%2)*31;x<720;x+=62){ctx.beginPath();ctx.moveTo(x,y-15);ctx.bezierCurveTo(x+20,y-2,x+18,y+20,x,y+28);ctx.bezierCurveTo(x-18,y+15,x-20,y-2,x,y-15);ctx.stroke();ctx.beginPath();ctx.arc(x,y+4,5,0,Math.PI*2);ctx.stroke()}
    // skirting board and old floorboards with perspective
    ctx.fillStyle='#302d2b';ctx.fillRect(0,744,720,26);ctx.strokeStyle='#0c0c0d';ctx.lineWidth=6;ctx.strokeRect(0,0,720,1280);
    ctx.fillStyle='#373431';ctx.beginPath();ctx.moveTo(0,770);ctx.lineTo(720,770);ctx.lineTo(720,1280);ctx.lineTo(0,1280);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#171617';ctx.lineWidth=3;for(let i=0;i<9;i++){const y=790+i*i*6;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(720,y);ctx.stroke()}for(let x=0;x<720;x+=120){ctx.beginPath();ctx.moveTo(360,770);ctx.lineTo(x,1280);ctx.stroke()}
    // moonlit window, heavy wood frame, rain and distant crooked rooftops
    rounded(58,92,220,340,5,'#191a1b','#101011');rounded(70,104,196,316,2,'#9a9990','#171717');
    const moon=ctx.createRadialGradient(165,220,12,165,220,170);moon.addColorStop(0,'#d7d4c8');moon.addColorStop(.45,'#a8aaa5');moon.addColorStop(1,'#4b5358');ctx.fillStyle=moon;ctx.fillRect(74,108,188,308);
    ctx.fillStyle='#343b42';ctx.beginPath();ctx.moveTo(74,332);ctx.lineTo(112,280);ctx.lineTo(143,315);ctx.lineTo(184,256);ctx.lineTo(262,340);ctx.lineTo(262,416);ctx.lineTo(74,416);ctx.fill();
    ctx.fillStyle='#c9c6b9';ctx.beginPath();ctx.arc(210,165,29,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#171718';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(168,105);ctx.lineTo(168,420);ctx.moveTo(72,260);ctx.lineTo(265,260);ctx.stroke();
    for(let i=0;i<28;i++){let x=76+(i*43+t*30)%185,y=110+(i*71+t*130)%300;ctx.strokeStyle='rgba(238,236,220,.45)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-8,y+27);ctx.stroke()}
    // crooked framed portrait on the wall
    ctx.save();ctx.translate(540,215);ctx.rotate(.055);rounded(-65,-92,130,185,3,'#211e1d','#0b0b0c');rounded(-54,-80,108,160,1,'#aaa49a','#171616');
    ctx.fillStyle='#46423e';ctx.beginPath();ctx.ellipse(0,-20,30,38,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#171718';ctx.beginPath();ctx.arc(0,-42,31,Math.PI,Math.PI*2);ctx.lineTo(28,-4);ctx.lineTo(-28,-4);ctx.fill();ctx.fillRect(-36,22,72,50);ctx.restore();
    // nightstand, drawer handles, lamp and paper clutter
    rounded(480,468,184,260,7,'#4b403a','#111');ctx.fillStyle='#282321';ctx.fillRect(492,486,160,8);ctx.fillRect(492,585,160,8);ctx.fillRect(492,686,160,8);
    for(const y of [540,640]){rounded(545,y,55,31,4,'#62564c','#171514');ctx.fillStyle='#141313';ctx.beginPath();ctx.arc(573,y+15,4,0,Math.PI*2);ctx.fill()}
    ctx.fillStyle='#ded8c7';ctx.beginPath();ctx.moveTo(512,463);ctx.lineTo(525,426);ctx.lineTo(615,426);ctx.lineTo(632,463);ctx.closePath();ctx.fill();ctx.strokeStyle='#171616';ctx.lineWidth=5;ctx.stroke();
    ctx.fillStyle='#252322';ctx.fillRect(565,463,14,34);ctx.beginPath();ctx.ellipse(572,500,34,7,0,0,Math.PI*2);ctx.fill();
    const glow=ctx.createRadialGradient(572,460,8,572,460,260);glow.addColorStop(0,'rgba(238,215,166,.24)');glow.addColorStop(1,'rgba(238,215,166,0)');ctx.fillStyle=glow;ctx.fillRect(310,210,410,520);
    // bed: carved iron headboard, layered quilt, piping, folds and cast shadow
    ctx.strokeStyle='#171718';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(86,690);ctx.lineTo(86,615);ctx.quadraticCurveTo(90,575,130,575);ctx.lineTo(590,575);ctx.quadraticCurveTo(634,575,634,615);ctx.lineTo(634,690);ctx.stroke();
    for(let x=130;x<620;x+=62){ctx.beginPath();ctx.arc(x,614,18,Math.PI,Math.PI*2);ctx.stroke()}
    rounded(76,686,570,360,25,'#2c292b','#090909');rounded(91,682,538,252,25,'#b2aaa0','#171515');
    // quilt scallops and stitched diamond pattern
    ctx.save();ctx.beginPath();ctx.roundRect(91,682,538,252,25);ctx.clip();
    const quilt=ctx.createLinearGradient(90,690,620,940);quilt.addColorStop(0,'#c6beb1');quilt.addColorStop(.5,'#817c77');quilt.addColorStop(1,'#b9b0a4');ctx.fillStyle=quilt;ctx.fillRect(91,682,538,252);
    ctx.strokeStyle='rgba(28,26,25,.52)';ctx.lineWidth=2;for(let x=75;x<700;x+=55){ctx.beginPath();ctx.moveTo(x,680);ctx.lineTo(x+130,950);ctx.moveTo(x+130,680);ctx.lineTo(x,950);ctx.stroke()}
    for(let x=110;x<640;x+=35)for(let y=710;y<930;y+=35){ctx.fillStyle='rgba(239,231,216,.35)';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill()}
    ctx.restore();ctx.strokeStyle='#171616';ctx.lineWidth=7;ctx.strokeRect(91,682,538,252);
    // pillows with heavy ink outlines
    rounded(118,660,218,112,24,'#d0c9bc','#181717');rounded(380,660,218,112,24,'#bdb5aa','#181717');
    ctx.strokeStyle='rgba(37,34,33,.6)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(140,700);ctx.quadraticCurveTo(220,745,315,692);ctx.moveTo(402,694);ctx.quadraticCurveTo(480,742,576,690);ctx.stroke();
    // bed legs and dark negative space underneath
    ctx.fillStyle='#171616';ctx.fillRect(100,1030,24,90);ctx.fillRect(610,1030,24,90);
    const under=ctx.createLinearGradient(0,930,0,1120);under.addColorStop(0,'rgba(0,0,0,.94)');under.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=under;ctx.fillRect(100,930,520,190);
    // hand-painted scratches, flecks and paper grain
    ctx.globalAlpha=.16;ctx.strokeStyle='#eee7d9';ctx.lineWidth=1;for(let i=0;i<70;i++){const x=(i*83)%720,y=(i*197)%1280;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+((i%5)-2)*3,y+12+(i%17));ctx.stroke()}ctx.globalAlpha=1;
  }
  function drawBoy(t,back=false){
    const bob=Math.sin(t*5)*5,lean=t>35&&t<51?Math.min(1,(t-35)/5):0;
    ctx.save();ctx.translate(355,575+bob);ctx.rotate(lean*.18+(t>53?-.16:0));
    // 1930s rubber-hose silhouette: pear-shaped body, elastic limbs, white gloves.
    const ink='#101011',skin='#e1d8c8',cloth='#353536';
    // elastic legs with tapered inked joints
    ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=ink;ctx.lineWidth=35;ctx.beginPath();ctx.moveTo(-23,130);ctx.quadraticCurveTo(-52,190,-64+Math.sin(t*3)*12,238);ctx.moveTo(24,130);ctx.quadraticCurveTo(53,185,62-Math.sin(t*3)*12,238);ctx.stroke();
    ctx.strokeStyle='#c7c0b4';ctx.lineWidth=23;ctx.beginPath();ctx.moveTo(-23,130);ctx.quadraticCurveTo(-52,190,-64+Math.sin(t*3)*12,238);ctx.moveTo(24,130);ctx.quadraticCurveTo(53,185,62-Math.sin(t*3)*12,238);ctx.stroke();
    // oversized polished cartoon shoes
    ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(-75,249,42,20,-.12,0,Math.PI*2);ctx.ellipse(72,249,42,20,.12,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e5ded0';ctx.beginPath();ctx.ellipse(-77,243,32,12,-.12,0,Math.PI*2);ctx.ellipse(70,243,32,12,.12,0,Math.PI*2);ctx.fill();
    // torso, jacket lapels, buttons and collar
    ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(-56,18);ctx.quadraticCurveTo(-78,45,-66,147);ctx.quadraticCurveTo(0,177,68,145);ctx.lineTo(56,25);ctx.quadraticCurveTo(0,-5,-56,18);ctx.fill();
    ctx.fillStyle=cloth;ctx.beginPath();ctx.moveTo(-49,23);ctx.quadraticCurveTo(0,0,49,23);ctx.lineTo(58,139);ctx.quadraticCurveTo(0,158,-58,139);ctx.closePath();ctx.fill();
    ctx.fillStyle='#d7d0c3';ctx.beginPath();ctx.moveTo(-27,14);ctx.lineTo(0,42);ctx.lineTo(27,14);ctx.lineTo(12,62);ctx.lineTo(-12,62);ctx.closePath();ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.stroke();
    ctx.fillStyle='#d8d0c4';ctx.beginPath();ctx.moveTo(-9,61);ctx.lineTo(0,76);ctx.lineTo(9,61);ctx.fill();
    ctx.strokeStyle='#aaa397';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,79);ctx.lineTo(0,137);ctx.stroke();for(let y=87;y<133;y+=18){ctx.fillStyle='#e7dfd1';ctx.beginPath();ctx.arc(0,y,3,0,Math.PI*2);ctx.fill()}
    // long elastic arms, rolled cuffs, white gloves with separated fingers
    function arm(points){ctx.strokeStyle=ink;ctx.lineWidth=24;ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.stroke();ctx.strokeStyle=skin;ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.stroke()}
    arm([[-48,43],[-86,83],[-105,132]]);arm([[48,43],[86,74],[108,28],[110,-32]]);
    ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(-108,143,23,18,-.2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#eee8db';ctx.beginPath();ctx.ellipse(-108,140,18,13,-.2,0,Math.PI*2);ctx.fill();
    // phone held in the raised glove
    ctx.save();ctx.translate(111,-82);ctx.rotate(-.08);rounded(-20,-42,40,74,7,ink,'#080808');rounded(-15,-36,30,59,4,'#c7d1ce','#f1e9d9');ctx.fillStyle='#fff7df';ctx.beginPath();ctx.arc(0,24,3,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.fillStyle='#f1ebdf';ctx.beginPath();ctx.ellipse(111,-35,23,17,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.stroke();
    for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(96+i*8,-45);ctx.quadraticCurveTo(88+i*10,-56,91+i*10,-62);ctx.stroke()}
    // head and ears, expressive inked face
    ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(0,-32,64,73,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(0,-34,57,66,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(0,-65,61,Math.PI,Math.PI*2);ctx.quadraticCurveTo(61,-44,42,-17);ctx.quadraticCurveTo(31,-46,5,-45);ctx.quadraticCurveTo(-27,-41,-48,-16);ctx.quadraticCurveTo(-65,-43,-61,-65);ctx.fill();
    // hair curls and sideburn
    for(const [hx,hy,hr] of [[-42,-72,16],[-22,-87,18],[2,-91,18],[27,-83,17],[45,-62,14]]){ctx.beginPath();ctx.arc(hx,hy,hr,0,Math.PI*2);ctx.fill()}
    // huge ivory eyes with pupils that track the horror
    const look=t>35&&t<52?10:t>52?-12:0;
    for(const ex of [-21,21]){ctx.fillStyle='#f6f0e3';ctx.beginPath();ctx.ellipse(ex,-35,16,23,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.stroke();ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(ex+look*.45,-31,6,11,0,0,Math.PI*2);ctx.fill()}
    ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-37,-64);ctx.quadraticCurveTo(-22,-76,-7,-65);ctx.moveTo(8,-65);ctx.quadraticCurveTo(24,-77,39,-62);ctx.stroke();
    // nose and mouth change with fear
    ctx.fillStyle='#b5a99a';ctx.beginPath();ctx.ellipse(0,-12,8,5,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.beginPath();if(t>27&&t<52){ctx.ellipse(0,7,12,16,0,0,Math.PI*2)}else{ctx.moveTo(-12,9);ctx.quadraticCurveTo(0,15,12,8)}ctx.stroke();
    if(t>27&&t<52){ctx.fillStyle='#f5eee0';ctx.fillRect(-7,5,14,5)}
    // ink contour accents and cheek hatching
    ctx.strokeStyle='rgba(20,18,17,.5)';ctx.lineWidth=2;for(const x of [-39,39])for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x-4,-4+i*6);ctx.lineTo(x+4,-1+i*6);ctx.stroke()}
    ctx.restore();
  }
  function drawPhone(t){
    const pulse=.5+.5*Math.sin(t*8);
    // graphic insert shot, vintage monochrome telephone screen
    rounded(112,145,496,390,22,'#111112','#ddd5c5');rounded(126,159,468,362,12,'#c8c2b6','#090909');
    ctx.fillStyle='#353536';ctx.fillRect(126,159,468,44);text('MENSAJES  •  03:17',360,188,18,'#eee8dc');
    ctx.fillStyle='#3d3c3a';ctx.font='600 17px system-ui';ctx.textAlign='left';ctx.fillText('NÚMERO DESCONOCIDO',154,231);
    const msg=t<11?'NO MIRES DEBAJO DE TU CAMA':t<22?'YA SÉ QUE ESTÁS DESPIERTO':t<34?'NO RESPONDAS CUANDO TE LLAME':t<48?'¿POR QUÉ ESTÁS MIRANDO DEBAJO?':'TE DIJE QUE NO MIRARAS';
    rounded(151,252,410,132,17,'#e5dfd2','#1a1918');ctx.save();ctx.fillStyle='#171717';ctx.font='900 25px Georgia';ctx.textAlign='center';const words=msg.split(' ');let line='',yy=294;for(const w of words){const test=line+w+' ';if(ctx.measureText(test).width>355){ctx.fillText(line,356,yy);line=w+' ';yy+=34}else line=test}ctx.fillText(line,356,yy);ctx.restore();
    ctx.fillStyle='#484642';ctx.font='italic 15px Georgia';ctx.textAlign='center';ctx.fillText('— remitente oculto —',356,421);
    ctx.strokeStyle='#171717';ctx.lineWidth=3;ctx.beginPath();ctx.arc(360,476,13,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#242321';ctx.beginPath();ctx.arc(360,476,4,0,Math.PI*2);ctx.fill();
    if(t>14&&t<35){ctx.save();ctx.globalAlpha=.35+.65*pulse;ctx.strokeStyle='#171717';ctx.lineWidth=7;ctx.beginPath();ctx.arc(360,1010,105+pulse*20,0,Math.PI*2);ctx.stroke();ctx.restore()}
  }
  function drawUnderBed(t){
    const reveal=Math.max(0,Math.min(1,(t-25)/9));ctx.save();ctx.globalAlpha=reveal;
    // creature is a small ink-black rubber-hose silhouette, not two floating dots
    const pulse=Math.sin(t*3)*3;ctx.fillStyle='#050505';ctx.beginPath();ctx.ellipse(360,1012,205,83,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#111';ctx.beginPath();ctx.ellipse(360,1000,74,48,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#080808';ctx.lineWidth=19;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(312,1025);ctx.quadraticCurveTo(245,1050,215,1090);ctx.moveTo(410,1022);ctx.quadraticCurveTo(472,1045,508,1090);ctx.stroke();
    ctx.fillStyle='#090909';ctx.beginPath();ctx.ellipse(360,974+pulse,61,53,0,0,Math.PI*2);ctx.fill();
    // crescent grin with individually inked teeth
    ctx.fillStyle='#d8d0c2';ctx.beginPath();ctx.ellipse(360,994+pulse,36,12,0,0,Math.PI);ctx.fill();ctx.strokeStyle='#050505';ctx.lineWidth=3;ctx.stroke();
    for(let x=337;x<=383;x+=11){ctx.beginPath();ctx.moveTo(x,994+pulse);ctx.lineTo(x,1002+pulse);ctx.stroke()}
    const blink=Math.sin(t*2.8)>0.91?0:1;
    for(const x of [337,383]){ctx.fillStyle='#eee5d3';ctx.shadowColor='#fff';ctx.shadowBlur=12;ctx.beginPath();ctx.ellipse(x,968+pulse,10,15*blink,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#080808';ctx.beginPath();ctx.arc(x,970+pulse,4,0,Math.PI*2);ctx.fill()}
    ctx.restore();
  }
  function drawBehind(t){
    if(t<52)return;const a=Math.min(1,(t-52)/3);ctx.save();ctx.globalAlpha=a;
    // Tall, looming second figure in the same vintage cartoon ink language.
    const x=360+Math.sin(t*1.7)*3,breath=Math.sin(t*2)*5;
    ctx.fillStyle='#090909';ctx.beginPath();ctx.moveTo(x-90,720);ctx.quadraticCurveTo(x-130,540,x-82,380);ctx.quadraticCurveTo(x-72,220,x,200);ctx.quadraticCurveTo(x+90,220,x+85,390);ctx.quadraticCurveTo(x+130,560,x+90,720);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#050505';ctx.lineWidth=26;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-65,480);ctx.quadraticCurveTo(x-155,600,x-135,755);ctx.moveTo(x+65,480);ctx.quadraticCurveTo(x+150,590,x+135,755);ctx.stroke();
    ctx.fillStyle='#050505';ctx.beginPath();ctx.ellipse(x,300+breath,91,116,0,0,Math.PI*2);ctx.fill();
    // rubber-hose crescent grin and glaring eyes
    for(const dx of [-32,32]){ctx.fillStyle='#eee6d7';ctx.shadowColor='#fff';ctx.shadowBlur=22;ctx.beginPath();ctx.ellipse(x+dx,278,12,19,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(x+dx,281,5,0,Math.PI*2);ctx.fill()}
    ctx.fillStyle='#d7cdbd';ctx.beginPath();ctx.ellipse(x,337,43,20,0,0,Math.PI);ctx.fill();ctx.strokeStyle='#050505';ctx.lineWidth=4;ctx.stroke();for(let dx=-29;dx<=29;dx+=12){ctx.beginPath();ctx.moveTo(x+dx,337);ctx.lineTo(x+dx,347);ctx.stroke()}
    ctx.restore();
  }
  function draw(t){
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    // Subtle camera drift and animated hand-drawn jitter for a photographed-cel feel.
    const shake=(t>14&&t<17||t>26&&t<30||t>50&&t<54)?(Math.sin(t*48)*5):Math.sin(t*.7)*1.2;
    ctx.translate(shake,Math.sin(t*1.1)*1.5);
    drawRoom(t);
    if(t<15){drawBoy(t);drawPhone(t)}else if(t<35){drawBoy(t);drawUnderBed(t);if(t>26)text('TOC... TOC... TOC...',360,1160,30,'#eee6d7')}else{drawBoy(t);drawUnderBed(t);drawBehind(t)}
    // Filmic moonlight, paper grain, ink specks, gate weave and scratches.
    const moon=ctx.createRadialGradient(160,230,10,180,360,610);moon.addColorStop(0,'rgba(245,239,218,.16)');moon.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=moon;ctx.fillRect(0,0,720,1280);
    const vign=ctx.createRadialGradient(360,620,220,360,640,800);vign.addColorStop(0,'rgba(0,0,0,0)');vign.addColorStop(1,'rgba(0,0,0,.78)');ctx.fillStyle=vign;ctx.fillRect(0,0,720,1280);
    ctx.fillStyle='rgba(255,255,255,.045)';for(let i=0;i<180;i++){const x=(i*97+Math.floor(t*23)*13)%720,y=(i*193+Math.floor(t*37)*17)%1280;ctx.fillRect(x,y,1+(i%2),1+(i%3))}
    ctx.strokeStyle='rgba(244,236,219,.22)';ctx.lineWidth=1;for(let i=0;i<12;i++){const x=(i*131+Math.floor(t*9)*7)%720,y=(i*211+Math.floor(t*5)*11)%1280;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3+(i%4),y+28+(i%17));ctx.stroke()}
    // Black-and-ivory flash frames like damaged 1930s film.
    if(t>14&&t<16||t>26&&t<29||t>50&&t<52){ctx.fillStyle='rgba(235,229,211,.13)';ctx.fillRect(0,0,720,1280);ctx.fillStyle='rgba(0,0,0,.13)';for(let y=0;y<1280;y+=8)ctx.fillRect(0,y,720,2)}
    if(t>57.5){ctx.fillStyle='rgba(0,0,0,'+Math.min(.94,(t-57.5)*.4)+')';ctx.fillRect(0,0,720,1280)}
    if(t>58.4){ctx.save();ctx.fillStyle='#eee6d7';ctx.strokeStyle='#111';ctx.lineWidth=3;ctx.font='900 28px Georgia';ctx.textAlign='center';ctx.shadowColor='#000';ctx.shadowBlur=9;ctx.fillText('¿Y TÚ? ¿HABRÍAS MIRADO?',360,1090);ctx.restore()}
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
  window.RAVOX_HORROR_SHORT={title:'No mires debajo de la cama',duration:60,format:'9:16',artDirection:'RAVOX Rubber Hose 1930s / dark inked cartoon',getState:()=>({time:state.time,playing:state.playing,open:state.open}),play,pause,seek:t=>{pause();state.time=Math.max(0,Math.min(60,Number(t)||0));draw(state.time)},renderFrame:draw,exportVideo};
})();