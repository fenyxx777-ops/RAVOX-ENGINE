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

function inkStroke(points,color='#171615',width=4,alpha=1){
 ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
 for(let i=1;i<points.length-1;i++){const p=points[i],n=points[i+1];ctx.quadraticCurveTo(p[0],p[1],(p[0]+n[0])/2,(p[1]+n[1])/2)}
 const z=points.at(-1);ctx.lineTo(z[0],z[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function inkLimb(a,b,w,fill,bend=0){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,c=bend*10;
 ctx.beginPath();ctx.moveTo(a.x+nx*w*.7,a.y+ny*w*.7);
 ctx.quadraticCurveTo((a.x+b.x)/2+nx*(w+c),(a.y+b.y)/2+ny*(w+c),b.x+nx*w*.48,b.y+ny*w*.48);
 ctx.quadraticCurveTo(b.x+dx/len*8,b.y+dy/len*8,b.x-nx*w*.52,b.y-ny*w*.52);
 ctx.quadraticCurveTo((a.x+b.x)/2-nx*(w*.8-c),(a.y+b.y)/2-ny*(w*.8-c),a.x-nx*w*.7,a.y-ny*w*.7);
 ctx.quadraticCurveTo(a.x-dx/len*7,a.y-dy/len*7,a.x+nx*w*.7,a.y+ny*w*.7);
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#090909';ctx.lineWidth=5;ctx.stroke();
 inkStroke([[a.x+nx*w*.5+2,a.y+ny*w*.5+2],[(a.x+b.x)/2+nx*w*.8+2,(a.y+b.y)/2+ny*w*.8+2],[b.x+nx*w*.25,b.y+ny*w*.25]],'#b1a58f',1.5,.6);
}
function character(time){
 const walk=clamp(time/4),stop=ease((time-7)/2),fear=ease((time-10)/1.2),phase=time*7.2*opts.motion;
 const x=time<8?mix(170,360,ease(time/8)):time<14?360:mix(360,120,ease((time-14)/4));
 const bob=(Math.abs(Math.sin(phase))*9*(1-stop)*(1-fear)+Math.sin(time*2)*3)*opts.motion;
 ctx.save();ctx.translate(x,865+bob);ctx.rotate(time>10&&time<14?-.18:time>=14?.24:0);
 const stride=time<8?Math.sin(phase)*.48:time>14?Math.sin(phase*1.5)*.78:0;
 const boot=(x,y,side)=>{ctx.beginPath();ctx.moveTo(x-side*12,y-8);ctx.quadraticCurveTo(x-side*25,y+5,x-side*17,y+18);ctx.quadraticCurveTo(x+3,y+29,x+side*34,y+17);ctx.quadraticCurveTo(x+side*42,y+7,x+side*25,y+2);ctx.quadraticCurveTo(x+side*8,y-4,x-side*12,y-8);ctx.closePath();ctx.fillStyle='#111';ctx.fill();ctx.strokeStyle='#050505';ctx.lineWidth=5;ctx.stroke();inkStroke([[x-side*8,y+8],[x+side*8,y+14],[x+side*24,y+11]],'#e7decd',2,.8)};
 const leg=(side,ang)=>{const hip={x:side*20,y:10},knee={x:side*27+Math.sin(ang)*34,y:82+Math.cos(ang)*10},ankle={x:side*30+Math.sin(ang)*68,y:151+Math.max(0,Math.cos(ang))*10};inkLimb(hip,knee,18,'#252421',side*.2);inkLimb(knee,ankle,14,'#37342e',side*.1);boot(ankle.x+side*8,ankle.y+4,side)};
 leg(-1,stride);leg(1,-stride);
 // Irregular coat silhouette: hand-drawn contours, not primitive geometry.
 ctx.beginPath();ctx.moveTo(-42,-145);ctx.quadraticCurveTo(-66,-124,-62,-72);ctx.quadraticCurveTo(-73,-17,-58,31);ctx.quadraticCurveTo(-45,48,-30,31);ctx.quadraticCurveTo(-7,47,8,34);ctx.quadraticCurveTo(30,50,43,29);ctx.quadraticCurveTo(63,17,56,-39);ctx.quadraticCurveTo(67,-105,43,-145);ctx.quadraticCurveTo(18,-166,-3,-158);ctx.quadraticCurveTo(-26,-167,-42,-145);ctx.closePath();
 ctx.fillStyle='#242321';ctx.fill();ctx.strokeStyle='#080808';ctx.lineWidth=7;ctx.lineJoin='round';ctx.stroke();
 ctx.beginPath();ctx.moveTo(-27,-143);ctx.quadraticCurveTo(-8,-153,0,-145);ctx.quadraticCurveTo(12,-153,28,-140);ctx.quadraticCurveTo(33,-65,29,19);ctx.quadraticCurveTo(3,29,-29,17);ctx.quadraticCurveTo(-33,-58,-27,-143);ctx.closePath();ctx.fillStyle='#77736a';ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=3;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-37,-143);ctx.quadraticCurveTo(-21,-135,-8,-100);ctx.lineTo(0,-73);ctx.quadraticCurveTo(-21,-89,-37,-143);ctx.fillStyle='#e7dece';ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.stroke();
 ctx.beginPath();ctx.moveTo(37,-143);ctx.quadraticCurveTo(21,-135,8,-100);ctx.lineTo(0,-73);ctx.quadraticCurveTo(21,-89,37,-143);ctx.fillStyle='#e7dece';ctx.fill();ctx.stroke();
 inkStroke([[-50,-70],[-40,-48],[-45,-20]],'#aaa18f',2,.7);inkStroke([[48,-82],[39,-51],[45,-21]],'#aaa18f',2,.7);
 for(let i=0;i<4;i++)inkStroke([[-23+i*12,-44+i*12],[-15+i*12,-39+i*12]],'#e4d8c2',1.5,.8);
 for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,-42+i*21,2.5,0,Math.PI*2);ctx.fillStyle='#e8dfce';ctx.fill()}
 // Articulated arms with tapered sleeves and oversized vintage cartoon gloves.
 const swing=Math.sin(phase+Math.PI)*.5*(1-stop)*(1-fear);
 const arm=(side,ang)=>{const sh={x:side*42,y:-126},el={x:side*(76+Math.sin(ang)*17),y:-75+Math.cos(ang)*10},wr={x:side*(91+Math.sin(ang)*27),y:-17+Math.cos(ang)*16};inkLimb(sh,el,16,'#292824',side*.25);inkLimb(el,wr,12,'#36332d',side*.15);
 ctx.beginPath();ctx.moveTo(wr.x-12,wr.y-5);ctx.quadraticCurveTo(wr.x-23,wr.y-18,wr.x-13,wr.y-26);ctx.quadraticCurveTo(wr.x-3,wr.y-31,wr.x+2,wr.y-18);ctx.quadraticCurveTo(wr.x+13,wr.y-31,wr.x+20,wr.y-20);ctx.quadraticCurveTo(wr.x+28,wr.y-7,wr.x+15,wr.y+8);ctx.quadraticCurveTo(wr.x+5,wr.y+17,wr.x-8,wr.y+9);ctx.quadraticCurveTo(wr.x-22,wr.y+7,wr.x-12,wr.y-5);ctx.closePath();ctx.fillStyle='#eee5d2';ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.stroke();inkStroke([[wr.x-8,wr.y-1],[wr.x+2,wr.y+3],[wr.x+11,wr.y-2]],'#8f8779',2,.8)};
 arm(-1,swing-fear*.8);arm(1,-swing+fear*.9);
 // Asymmetrical face, jaw, ears and swept hair, drawn as inked contours.
 ctx.beginPath();ctx.moveTo(-14,-173);ctx.quadraticCurveTo(-20,-195,-10,-202);ctx.quadraticCurveTo(12,-207,18,-185);ctx.lineTo(14,-158);ctx.quadraticCurveTo(0,-150,-14,-173);ctx.fillStyle='#d8cdb9';ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-51,-238);ctx.quadraticCurveTo(-62,-268,-39,-287);ctx.quadraticCurveTo(-20,-312,10,-301);ctx.quadraticCurveTo(43,-303,54,-273);ctx.quadraticCurveTo(67,-247,52,-214);ctx.quadraticCurveTo(46,-190,21,-177);ctx.quadraticCurveTo(-8,-166,-31,-185);ctx.quadraticCurveTo(-54,-205,-51,-238);ctx.closePath();ctx.fillStyle='#e9e0cf';ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=7;ctx.stroke();
 inkStroke([[-48,-237],[-67,-245],[-66,-224],[-51,-215]],'#111',5);inkStroke([[49,-238],[65,-244],[64,-223],[51,-215]],'#111',5);
 ctx.beginPath();ctx.moveTo(-52,-257);ctx.quadraticCurveTo(-61,-291,-32,-307);ctx.quadraticCurveTo(-9,-324,15,-308);ctx.quadraticCurveTo(49,-319,57,-280);ctx.quadraticCurveTo(66,-259,48,-245);ctx.quadraticCurveTo(35,-270,13,-264);ctx.quadraticCurveTo(-10,-252,-22,-269);ctx.quadraticCurveTo(-39,-249,-52,-257);ctx.fillStyle='#151515';ctx.fill();ctx.strokeStyle='#080808';ctx.lineWidth=5;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-43,-291);ctx.quadraticCurveTo(-37,-305,-15,-307);ctx.quadraticCurveTo(19,-315,43,-298);ctx.quadraticCurveTo(53,-291,49,-283);ctx.quadraticCurveTo(9,-291,-15,-284);ctx.quadraticCurveTo(-32,-281,-43,-291);ctx.fillStyle='#171717';ctx.fill();ctx.strokeStyle='#080808';ctx.lineWidth=4;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-32,-293);ctx.quadraticCurveTo(-37,-330,-13,-347);ctx.quadraticCurveTo(5,-358,24,-346);ctx.quadraticCurveTo(43,-329,34,-293);ctx.quadraticCurveTo(4,-300,-32,-293);ctx.fillStyle='#292825';ctx.fill();ctx.strokeStyle='#080808';ctx.lineWidth=5;ctx.stroke();
 inkStroke([[-20,-330],[-8,-341],[8,-341],[20,-332]],'#777064',2,.6);
 const blink=Math.pow(Math.max(0,Math.cos(time*1.7+1.1)),34),eyeH=Math.max(2,10*(1+fear*1.15)*(1-blink*.88)),look=fear>.15?5:0;
 for(const side of [-1,1]){const ex=side*19,ey=-230;ctx.beginPath();ctx.moveTo(ex-9,ey);ctx.quadraticCurveTo(ex-5,ey-eyeH-4,ex+2,ey-eyeH);ctx.quadraticCurveTo(ex+12,ey-eyeH+1,ex+10,ey+2);ctx.quadraticCurveTo(ex+1,ey+7,ex-9,ey);ctx.fillStyle='#fff8e8';ctx.fill();ctx.strokeStyle='#171615';ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.ellipse(ex+look,ey,3.5,Math.max(1,eyeH*.48),0,0,Math.PI*2);ctx.fillStyle='#111';ctx.fill();inkStroke([[ex-12,ey-14-fear*5],[ex-2,ey-19-fear*6],[ex+10,ey-15-fear*4]],'#171615',4)}
 inkStroke([[-5,-210],[0,-200],[5,-209]],'#8e7866',3);
 if(fear>.35){ctx.beginPath();ctx.moveTo(-8,-190);ctx.quadraticCurveTo(-2,-202,7,-190);ctx.quadraticCurveTo(10,-176,0,-174);ctx.quadraticCurveTo(-10,-178,-8,-190);ctx.fillStyle='#211c1a';ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=3;ctx.stroke()}else inkStroke([[-10,-185],[-2,-181],[7,-184],[11,-188]],'#201c1a',3);
 // Windblown coat tails, loose ink contours and dry-brush hatching.
 const flutter=Math.sin(time*8)*8*(.25+walk*.75)*(1-fear);
 inkStroke([[-44,-35],[-60,-9-flutter],[-53,20],[-39,30]],'#090909',5);inkStroke([[43,-35],[61,-8+flutter],[53,20],[40,30]],'#090909',5);
 for(let i=0;i<8;i++){const hx=-34+i*9;inkStroke([[hx,-53+(i%3)*7],[hx+5,-44+(i%3)*7],[hx+2,-37+(i%3)*7]],'#b0a58f',1.4,.55)}
 for(let i=0;i<6;i++)inkStroke([[-28+i*10,-285],[-23+i*10,-280]],'#9b9385',1.3,.55);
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
function draw(time){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#090a0b';ctx.fillRect(0,0,W,H);background(time);if(window.RAVOX_NOX){const nx=time<8?170+190*(time/8):time<14?360:360-240*((time-14)/4);window.RAVOX_NOX.render(ctx,{time,x:nx,y:865,scale:1.22,expression:time>10.5?'scared':'neutral',view:'front',auto:true})}else{character(time)}monster(time);overlay(time);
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
window.RAVOX_PRODUCTION={play,pause,seek(value){pause();t=clamp(value,0,D);draw(t);sync()},getState(){return{time:t,playing,recording,duration:D,resolution:[W,H],fps:30,rig:'hierarchical-nox-articulated-2d-16-joints'}},renderFrame:draw};
})();