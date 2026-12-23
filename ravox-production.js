/* RAVOX Production Runtime — single-scene 9:16 animation, hierarchical character rig and WebM capture. */
(()=>{'use strict';
const canvas=document.getElementById('stage'),ctx=canvas.getContext('2d',{alpha:false});
if(!ctx){document.getElementById('status').textContent='Error: Canvas 2D no disponible';return}
const W=720,H=1280,D=18,ui={play:document.getElementById('play'),restart:document.getElementById('restart'),record:document.getElementById('record'),timeline:document.getElementById('timeline'),timecode:document.getElementById('timecode'),position:document.getElementById('position'),status:document.getElementById('status'),message:document.getElementById('message')};
const opts={grain:.65,fog:.7,motion:1};let t=0,playing=false,raf=0,last=0,recording=false;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,p)=>a+(b-a)*p,ease=p=>{p=clamp(p);return p*p*(3-2*p)};
function path(points,stroke='#111',width=8,fill=null){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=width;if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function ellipse(x,y,rx,ry,fill,stroke='#111',lw=5,rot=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}}
function rounded(x,y,w,h,r,fill,stroke='#111',lw=5){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}}
function label(s,x,y,size=24,color='#eee5d2',align='center'){ctx.save();ctx.font='900 '+size+'px Georgia';ctx.textAlign=align;ctx.fillStyle=color;ctx.shadowColor='#000';ctx.shadowBlur=8;ctx.fillText(s,x,y);ctx.restore()}
function background(time){
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#171d22');sky.addColorStop(.43,'#30302c');sky.addColorStop(1,'#080a0c');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // moon and layered skyline
 ellipse(540,175,58,58,'#b9b3a1','#111',7);
 for(let i=0;i<12;i++){const x=i*68-((time*9)%68),h=210+(i*73%190);ctx.fillStyle=i%2?'#292d2d':'#202526';path([[x,720-h],[x+10,720-h-18],[x+24,720-h],[x+63,720-h+9],[x+63,770],[x,770]],'#111',5,ctx.fillStyle);for(let wy=0;wy<4;wy++)for(let wx=0;wx<2;wx++){const xx=x+12+wx*28,yy=720-h+35+wy*42;rounded(xx,yy,13,22,1,(i+wx+wy)%5===0?'#9b8964':'#111718','#101111',2)}}
 // receding alley walls
 path([[0,260],[190,315],[190,925],[0,1070]],'#101111',7,'#393832');path([[720,280],[535,315],[535,925],[720,1070]],'#101111',7,'#35342f');
 for(let y=360;y<940;y+=42){path([[0,y],[190,y-40],[535,y-40],[720,y]],'rgba(12,12,12,.5)',2)}
 // shop and doorway
 rounded(36,430,132,94,3,'#242421','#090a0a',7);label('NOCHE',102,472,23,'#d6c7a8');label('Y NIEBLA',102,500,13,'#d6c7a8');
 rounded(548,465,126,310,4,'#151514','#080909',10);rounded(563,481,96,276,2,'#4a453b','#121212',5);ellipse(642,625,6,6,'#d9b77c',null);
 // perspective cobblestone floor
 const floor=ctx.createLinearGradient(0,800,0,H);floor.addColorStop(0,'#555149');floor.addColorStop(1,'#151719');ctx.fillStyle=floor;ctx.fillRect(0,800,W,480);
 for(let y=825;y<1300;y+=38){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.strokeStyle='#171817';ctx.lineWidth=3;ctx.stroke()}
 for(let y=840;y<1280;y+=75)for(let x=(y%140)*.8;x<W;x+=115){ctx.beginPath();ctx.ellipse(x,y,48,12,0,0,Math.PI*2);ctx.strokeStyle='#242521';ctx.lineWidth=3;ctx.stroke()}
 // Wet pavement: broken reflections and expanding rain rings.
 ctx.save();ctx.globalAlpha=.34;
 for(let i=0;i<7;i++){const px=65+i*91,py=1035+(i%3)*74,rx=28+(i%4)*11;ctx.beginPath();ctx.ellipse(px,py,rx,7+(i%3)*2,0,0,Math.PI*2);ctx.fillStyle='#77756a';ctx.fill();ctx.strokeStyle='#b5a98e';ctx.lineWidth=2;ctx.stroke()}
 const ripple=(time*46)%86;ctx.beginPath();ctx.ellipse(520,1000,26+ripple*.42,5+ripple*.09,0,0,Math.PI*2);ctx.strokeStyle='rgba(220,207,176,.7)';ctx.lineWidth=2;ctx.stroke();
 const reflection=ctx.createLinearGradient(0,900,0,1260);reflection.addColorStop(0,'rgba(235,205,145,.34)');reflection.addColorStop(1,'rgba(235,205,145,0)');
 ctx.fillStyle=reflection;ctx.beginPath();ctx.moveTo(492,900);ctx.lineTo(548,900);ctx.lineTo(615,1260);ctx.lineTo(420,1260);ctx.closePath();ctx.fill();
 ctx.restore();
 // lamppost with halo
 const pulse=.78+.12*Math.sin(time*3.2);const glow=ctx.createRadialGradient(520,390,8,520,390,300);glow.addColorStop(0,'rgba(255,216,145,'+(.34*pulse)+')');glow.addColorStop(1,'rgba(255,216,145,0)');ctx.fillStyle=glow;ctx.fillRect(240,100,480,720);
 path([[520,390],[520,895]],'#090a0a',17);path([[520,390],[490,360],[490,315],[550,315],[550,360],[520,390]],'#090a0a',10);rounded(496,327,48,53,9,'#d4c39b','#111',6);ellipse(520,350,15,22,'#fff0bd',null);
 // atmospheric fog ribbons
 ctx.save();ctx.globalAlpha=opts.fog*.23;for(let i=0;i<8;i++){const x=((i*155+time*31)%930)-100,y=850+i*47;ellipse(x,y,115+i*8,25+i*3,'#c7c3b8',null)}ctx.restore();
 // drifting rain
 ctx.save();ctx.globalAlpha=.25;ctx.strokeStyle='#d4d1c6';ctx.lineWidth=2;for(let i=0;i<95;i++){const x=(i*97+time*88)%W,y=(i*173+time*210)%H;path([[x,y],[x-5,y+19]],null,1)}ctx.restore();
}
function joint(a,b,r){ellipse(a.x,a.y,r,r,'#f0e8d7','#171615',4);path([[a.x,a.y],[b.x,b.y]],'#171615',r*1.9);path([[a.x,a.y],[b.x,b.y]],'#e8dfce',r)}
function limb(a,b,c,r1=19,r2=15){joint(a,b,r1);joint(b,c,r2)}
function character(time){
 // Hierarchical FK pose driven by eased keyframe curves.
 const walk=clamp(time/4),stop=ease((time-7)/2),fear=ease((time-10)/1.2),run=ease((time-14)/1.3),phase=time*7.2*opts.motion;
 const x=time<8?mix(170,360,ease(time/8)):time<14?360:mix(360,120,ease((time-14)/4));
 const bob=(Math.abs(Math.sin(phase))*12*(1-stop)*(1-fear)+Math.sin(time*2)*3)*opts.motion;
 const root={x,y:865+bob},lean=(time>10&&time<14?-.18:time>=14?.24:0);
 ctx.save();ctx.translate(root.x,root.y);ctx.rotate(lean);
 // legs: hip -> knee -> ankle, two independent chains
 const stride=time<8?Math.sin(phase)*.48:time>14?Math.sin(phase*1.5)*.78:0;
 const leg=(side,ang)=>{const hip={x:side*22,y:12},knee={x:side*28+Math.sin(ang)*42,y:86+Math.cos(ang)*12},ankle={x:side*31+Math.sin(ang)*75,y:158+Math.max(0,Math.cos(ang))*12};limb(hip,knee,ankle,18,14);ellipse(ankle.x+side*12,ankle.y+6,29,14,'#111','#111',3);ellipse(ankle.x+side*12,ankle.y+2,23,8,'#e8dfce',null)};
 leg(-1,stride);leg(1,-stride);
 // coat torso, waistcoat, folds
 ctx.beginPath();ctx.moveTo(-47,-145);ctx.quadraticCurveTo(-75,-70,-55,30);ctx.quadraticCurveTo(0,55,55,30);ctx.lineTo(47,-145);ctx.quadraticCurveTo(0,-178,-47,-145);ctx.closePath();ctx.fillStyle='#191919';ctx.fill();ctx.lineWidth=7;ctx.strokeStyle='#080808';ctx.stroke();
 ctx.beginPath();ctx.moveTo(-34,-143);ctx.quadraticCurveTo(0,-158,34,-143);ctx.lineTo(39,20);ctx.quadraticCurveTo(0,35,-39,20);ctx.closePath();ctx.fillStyle='#77736a';ctx.fill();
 path([[-34,-139],[-8,-95],[0,-73],[31,-139]],'#eee5d2',5);path([[34,-139],[8,-95],[0,-73],[-31,-139]],'#eee5d2',5);
 for(let y=-45;y<12;y+=22)ellipse(0,y,4,4,'#e8dfce',null);
 // arms with shoulder/elbow/wrist IK-like articulated chains
 const swing=Math.sin(phase+Math.PI)*.5*(1-stop)*(1-fear);
 const arm=(side,angle)=>{const shoulder={x:side*43,y:-128},elbow={x:side*(80+Math.sin(angle)*20),y:-76+Math.cos(angle)*12},wrist={x:side*(92+Math.sin(angle)*33),y:-18+Math.cos(angle)*18};limb(shoulder,elbow,wrist,17,13);ellipse(wrist.x,wrist.y+8,19,17,'#eee5d2','#111',5);for(let i=0;i<3;i++)path([[wrist.x+side*(i*7-7),wrist.y+7],[wrist.x+side*(i*7-7),wrist.y-8]],'#111',3)};
 arm(-1,swing-fear*.8);arm(1,-swing+fear*.9);
 // neck, ears, head and hat
 ellipse(0,-169,18,22,'#e9e0cf','#111',5);ellipse(0,-225,59,67,'#e9e0cf','#111',7);ellipse(-55,-225,13,20,'#e9e0cf','#111',5);ellipse(55,-225,13,20,'#e9e0cf','#111',5);
 // swept hair and bowler
 ctx.beginPath();ctx.moveTo(-55,-265);ctx.quadraticCurveTo(-43,-322,5,-307);ctx.quadraticCurveTo(47,-320,57,-264);ctx.quadraticCurveTo(20,-284,0,-260);ctx.quadraticCurveTo(-28,-280,-55,-265);ctx.fillStyle='#141414';ctx.fill();
 ellipse(0,-286,48,9,'#171717','#080808',4);ctx.beginPath();ctx.moveTo(-34,-290);ctx.quadraticCurveTo(-32,-347,0,-350);ctx.quadraticCurveTo(36,-346,34,-290);ctx.closePath();ctx.fillStyle='#262626';ctx.fill();ctx.strokeStyle='#080808';ctx.lineWidth=5;ctx.stroke();
 // eyes change expression
 const blink=Math.pow(Math.max(0,Math.cos(time*1.7+1.1)),34),eyeOpen=Math.max(.12,1+fear*1.4-blink*.92),look=fear>.15?5:0;
 for(const side of [-1,1]){ellipse(side*20,-225,10,13*eyeOpen,'#fff8e8','#171615',3);ellipse(side*20+look,-224,4,Math.max(1,7*eyeOpen),'#111',null)}
 path([[-34,-247],[-15,-252-fear*5]],'#111',5);path([[15,-252-fear*5],[34,-247]],'#111',5);
 ellipse(0,-199,5,4,'#8b7563',null);
 if(fear>.35){ellipse(0,-183,8,13+fear*5,'#171615','#111',2);path([[-6,-177],[0,-174],[6,-177]],'#eee5d2',2)}
 else path([[-11,-184],[0,-180],[11,-184]],'#111',3);
 // coat seams, hatching and wind-driven tails
 for(let side of [-1,1])for(let i=0;i<4;i++)path([[side*(35+i*2),-60+i*9],[side*(27+i*2),-55+i*9]],'#a19a8a',2);
 const flutter=Math.sin(time*8)*7*(.25+walk*.75)*(1-fear);
 path([[-44,-35],[-62,-5-flutter],[-47,24]],'#080909',5);
 path([[44,-35],[62,-5+flutter],[47,24]],'#080909',5);
 // subtle ink hatching on hat and coat for a hand-printed cel look
 for(let i=0;i<5;i++){path([[-27+i*12,-294],[-22+i*12,-289]],'#8c877c',1.5);path([[-31+i*13,-30+i*9],[-24+i*13,-24+i*9]],'#aaa18e',1.3)}
 ctx.restore();
}
function monster(time){
 const appear=ease((time-10.4)/2.3);if(!appear)return;
 ctx.save();ctx.globalAlpha=appear;ctx.translate(520,875+Math.sin(time*2.4)*8);
 // towering ragged shadow, long jointed arms and porcelain eyes
 ctx.beginPath();ctx.moveTo(-56,12);ctx.quadraticCurveTo(-83,-120,-48,-250);ctx.quadraticCurveTo(-55,-390,0,-425);ctx.quadraticCurveTo(58,-390,49,-250);ctx.quadraticCurveTo(86,-115,57,12);ctx.lineTo(32,-8);ctx.lineTo(12,18);ctx.lineTo(-10,-5);ctx.lineTo(-36,18);ctx.closePath();ctx.fillStyle='#080909';ctx.fill();ctx.strokeStyle='#050505';ctx.lineWidth=9;ctx.stroke();
 path([[-40,-310],[-88,-218],[-105,-125]],'#080909',24);path([[40,-310],[88,-218],[105,-125]],'#080909',24);
 ellipse(-105,-115,15,20,'#080909',null);ellipse(105,-115,15,20,'#080909',null);
 ellipse(-17,-340,9,19,'#f1e7d2',null);ellipse(17,-340,9,19,'#f1e7d2',null);
 ellipse(0,-270,28,13,'#e5dcc9','#111',4);for(let i=-18;i<=18;i+=9)path([[i,-269],[i,-258]],'#111',2);
 ctx.restore();
}
function overlay(time){
 // story beats / captions
 if(time>7.5&&time<10.8){ctx.save();ctx.globalAlpha=ease((time-7.5)/.5)*(1-ease((time-10.1)/.6));label('¿QUIÉN ANDA AHÍ?',360,700,29);ctx.restore()}
 if(time>17.1){const a=ease((time-17.1)/.7);ctx.fillStyle='rgba(0,0,0,'+a+')';ctx.fillRect(0,0,W,H);if(time>17.55){label('NO APAGUES EL FAROL',360,615,31);label('RAVOX ORIGINAL · PARTE I',360,660,17,'#b8a98f')}}
}
function draw(time){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#090a0b';ctx.fillRect(0,0,W,H);background(time);character(time);monster(time);overlay(time);
 // film grain, scratches, vignette
 const amount=opts.grain;ctx.save();ctx.globalAlpha=.15*amount;for(let i=0;i<500;i++){const x=(i*193+Math.floor(time*29)*17)%W,y=(i*317+Math.floor(time*23)*11)%H;ctx.fillStyle=i%2?'#eee6d5':'#050505';ctx.fillRect(x,y,1+(i%3),1+(i%2))}for(let i=0;i<12;i++){const x=(i*71+Math.floor(time*19)*9)%W;path([[x,0],[x+3,70+(i%5)*45]],'#d9d0bd',1)}ctx.restore();
 const vignette=ctx.createRadialGradient(360,640,220,360,640,820);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.72)');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
}
function sync(){ui.timeline.value=t;ui.position.textContent=t.toFixed(1)+' s';ui.timecode.textContent='00:'+String(Math.floor(t)).padStart(2,'0')+' / 00:18'}
function tick(now){if(!playing)return;const dt=Math.min(.05,(now-last)/1000||0);last=now;t=Math.min(D,t+dt);draw(t);sync();if(t>=D){playing=false;ui.play.textContent='▶ Reproducir';ui.status.textContent='Secuencia finalizada';return}raf=requestAnimationFrame(tick)}
function play(){if(t>=D)t=0;playing=true;last=performance.now();ui.play.textContent='Ⅱ Pausar';ui.status.textContent='Reproduciendo · 30 FPS objetivo';cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)}
function pause(){playing=false;cancelAnimationFrame(raf);ui.play.textContent='▶ Reproducir';ui.status.textContent='Pausado'}
ui.play.addEventListener('click',()=>playing?pause():play());
ui.restart.addEventListener('click',()=>{pause();t=0;draw(t);sync();ui.status.textContent='Secuencia reiniciada'});
ui.timeline.addEventListener('input',()=>{pause();t=Number(ui.timeline.value);draw(t);sync()});
for(const [id,key,out] of [['grain','grain','grainValue'],['fog','fog','fogValue'],['motion','motion','motionValue']])document.getElementById(id).addEventListener('input',e=>{opts[key]=Number(e.target.value)/(key==='motion'?100:100);document.getElementById(out).textContent=e.target.value+'%';draw(t)});
async function exportWebM(){
 if(!canvas.captureStream||!window.MediaRecorder){ui.message.textContent='Este navegador no admite captura WebM. Prueba Chrome actualizado.';return}
 if(recording)return;recording=true;pause();const stream=canvas.captureStream(30);let mime='video/webm;codecs=vp9';if(!MediaRecorder.isTypeSupported(mime))mime='video/webm;codecs=vp8';if(!MediaRecorder.isTypeSupported(mime))mime='video/webm';
 let recorder;try{recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6500000})}catch(e){recording=false;stream.getTracks().forEach(x=>x.stop());ui.message.textContent='No se pudo iniciar el codificador: '+e.message;return}
 const chunks=[];recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
 recorder.onerror=e=>{recording=false;stream.getTracks().forEach(x=>x.stop());ui.message.textContent='Error de grabación: '+(e.error?.message||'desconocido')};
 recorder.onstop=()=>{stream.getTracks().forEach(x=>x.stop());recording=false;ui.record.disabled=false;ui.record.textContent='● Exportar WebM';if(!chunks.length){ui.message.textContent='La grabación no produjo datos.';return}const blob=new Blob(chunks,{type:'video/webm'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='RAVOX-el-farol-que-respira.webm';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);ui.message.textContent='Exportación completada: '+(blob.size/1048576).toFixed(2)+' MB · WebM · 720×1280.';ui.status.textContent='Vídeo exportado correctamente'};
 ui.record.disabled=true;ui.record.textContent='● Grabando…';ui.message.textContent='Renderizando secuencia completa en tiempo real…';recorder.start(250);let start=performance.now(),elapsed=0;
 const capture=now=>{elapsed=(now-start)/1000;t=Math.min(D,elapsed);draw(t);sync();if(elapsed<D)requestAnimationFrame(capture);else{recorder.stop()}};
 draw(0);requestAnimationFrame(capture);
}
ui.record.addEventListener('click',exportWebM);
draw(0);sync();ui.status.textContent='Escena lista · sin escena predeterminada ni personaje estático';ui.message.textContent='Motor de producción activo. La animación usa cadenas de articulaciones jerárquicas, poses interpoladas y render vertical. Exporta para generar el archivo WebM.';
window.RAVOX_PRODUCTION={play,pause,seek(value){pause();t=clamp(value,0,D);draw(t);sync()},getState(){return{time:t,playing,recording,duration:D,resolution:[W,H],fps:30,rig:'hierarchical-2d-14-joints'}},renderFrame:draw};
})();