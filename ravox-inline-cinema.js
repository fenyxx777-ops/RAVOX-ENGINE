/* RAVOX INLINE CINEMA — animación en el viewport principal, sin panel externo. */
(()=>{'use strict';
if(window.RAVOX_INLINE_CINEMA)return;
const $=id=>document.getElementById(id);
const box=$('box2d'),base=$('view2d'),toolbar=document.querySelector('.viewport-panel .toolbar');
if(!box||!base||!toolbar)return;
const style=document.createElement('style');
style.textContent=`
#box2d{position:relative!important;overflow:hidden!important;background:#08090a!important}
#view2d,#view2dBadge,#openBoneMount{display:none!important;visibility:hidden!important}
#ravoxCinemaCanvas{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;z-index:999!important;display:none;background:#08090a;border-radius:5px;pointer-events:none}
#ravoxCinemaCanvas.active{display:block}
#ravoxCinemaPlay{border-color:#bd9258;background:#49351e;color:#fff2d7;font-weight:800}
#ravoxCinemaStop{border-color:#6e5960;background:#281d22;color:#f4dce1}
#ravoxCinemaBadge{position:absolute;z-index:9;left:12px;top:12px;display:none;padding:5px 9px;border:1px solid #d3b98b;border-radius:4px;background:#100e0ddd;color:#f4e6c9;font:700 10px system-ui;letter-spacing:.12em;pointer-events:none}
#ravoxCinemaBadge.active{display:block}
body.ravox-cinema-only #view2d,body.ravox-cinema-only #view2dBadge,body.ravox-cinema-only #openBoneMount{display:none!important;visibility:hidden!important}
body.ravox-cinema-only #ravoxCinemaCanvas{display:block!important}
`;
document.head.appendChild(style);
const canvas=document.createElement('canvas');canvas.id='ravoxCinemaCanvas';canvas.width=960;canvas.height=540;
const badge=document.createElement('div');badge.id='ravoxCinemaBadge';badge.textContent='RAVOX ORIGINAL SHORT · EL FAROL QUE RESPIRA';
box.append(canvas,badge);
const play=document.createElement('button');play.id='ravoxCinemaPlay';play.type='button';play.textContent='▶ Ver animación en pantalla';
const stop=document.createElement('button');stop.id='ravoxCinemaStop';stop.type='button';stop.textContent='';stop.hidden=true;
const row=toolbar.querySelector('.row');
if(row){row.append(play,stop)}else toolbar.append(play,stop);
const c=canvas.getContext('2d');
const S={active:false,playing:false,t:0,duration:22,raf:0,last:0};
const ink='#171615',paper='#e6dfcf',mid='#77736b';
function rr(x,y,w,h,r,fill,stroke=ink,lw=3){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function line(points,color=ink,w=4){c.beginPath();c.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()}
function ellipse(x,y,rx,ry,fill,stroke=ink,w=3,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function text(s,x,y,size=18,color=paper,font='Georgia',align='center'){c.save();c.font='bold '+size+'px '+font;c.textAlign=align;c.fillStyle=color;c.shadowColor='#000';c.shadowBlur=5;c.fillText(s,x,y);c.restore()}
function cloud(x,y,r,a){c.save();c.globalAlpha=a;ellipse(x,y,r*1.2,r*.28,'#c7c3b8',null);ellipse(x-r*.45,y-4,r*.45,r*.28,'#c7c3b8',null);ellipse(x+r*.4,y-6,r*.5,r*.32,'#c7c3b8',null);c.restore()}
function background(t){
 const g=c.createLinearGradient(0,0,0,540);g.addColorStop(0,'#555b5b');g.addColorStop(.55,'#282b2b');g.addColorStop(1,'#111213');c.fillStyle=g;c.fillRect(0,0,960,540);
 // old moon and cloud layers
 ellipse(760,104,54,54,'#d4cfbc','#1a1b1b',5);cloud(610+Math.sin(t*.12)*22,102,90,.18);cloud(835+Math.sin(t*.16)*17,160,115,.13);
 // hand-inked crooked skyline
 for(let i=0;i<9;i++){const x=i*124-((t*8)%124),h=130+(i*47%105);c.fillStyle=i%2?'#303131':'#252727';c.beginPath();c.moveTo(x,350-h);c.lineTo(x+12,350-h-14);c.lineTo(x+26,350-h);c.lineTo(x+110,350-h+5);c.lineTo(x+110,410);c.lineTo(x,410);c.closePath();c.fill();c.strokeStyle='#111';c.lineWidth=4;c.stroke();for(let wy=0;wy<3;wy++)for(let wx=0;wx<3;wx++){const xx=x+17+wx*29,yy=370-h+wy*42;rr(xx,yy,13,21,1,(i+wx+wy)%4===0?'#c6b98d':'#171a1a','#0c0d0d',2)}}
 // alley walls and old storefront
 c.fillStyle='#4b4943';c.beginPath();c.moveTo(0,190);c.lineTo(180,160);c.lineTo(180,430);c.lineTo(0,480);c.closePath();c.fill();c.strokeStyle='#141414';c.lineWidth=6;c.stroke();
 c.fillStyle='#3b3a36';c.beginPath();c.moveTo(960,170);c.lineTo(760,190);c.lineTo(760,430);c.lineTo(960,480);c.closePath();c.fill();c.stroke();
 // brick joints, perspective
 c.strokeStyle='rgba(15,15,14,.55)';c.lineWidth=2;for(let y=215;y<440;y+=27){c.beginPath();c.moveTo(0,y);c.lineTo(180,y-18);c.moveTo(760,y-18);c.lineTo(960,y);c.stroke()}for(let x=25;x<175;x+=38){c.beginPath();c.moveTo(x,205);c.lineTo(x,440);c.stroke()}
 // shop sign and detailed door
 rr(40,235,115,66,5,'#242423','#111',5);text('NOCHE',98,263,16,'#d7cbb1');text('Y NIEBLA',98,283,10,'#d7cbb1');
 rr(792,245,116,170,4,'#211f1d','#090909',7);rr(804,258,91,143,2,'#625d52','#151515',4);ellipse(878,333,4,4,'#d7c08c',null);
 // cobblestone ground
 const floor=c.createLinearGradient(0,360,0,540);floor.addColorStop(0,'#4c4942');floor.addColorStop(1,'#171819');c.fillStyle=floor;c.fillRect(0,360,960,180);
 c.strokeStyle='rgba(12,12,12,.65)';c.lineWidth=2;for(let y=372;y<550;y+=22){c.beginPath();c.moveTo(0,y);c.lineTo(960,y);c.stroke()}for(let y=375;y<540;y+=44)for(let x=(y%88)*1.2;x<960;x+=100){c.beginPath();c.ellipse(x,y,45,8,0,0,Math.PI*2);c.stroke()}
 // lamppost, metal scrollwork, glass and light cone
 line([[695,95],[695,390]],'#111',12);line([[695,95],[672,77],[672,52],[718,52],[718,77],[695,95]],'#111',7);rr(677,58,36,32,8,'#d8c99e','#111',4);ellipse(695,74,12,17,'#f4e2ae',null);
 const glow=c.createRadialGradient(695,80,5,695,80,255);glow.addColorStop(0,'rgba(255,223,158,.25)');glow.addColorStop(1,'rgba(255,223,158,0)');c.fillStyle=glow;c.fillRect(440,0,510,430);
 // iron drain and weeds
 line([[125,418],[125,483],[151,483]],'#151515',7);for(let i=0;i<6;i++)line([[260+i*13,430],[254+i*13,410-(i%3)*8],[247+i*13,403]],'#20201d',3);
 // animated ground fog
 c.save();for(let i=0;i<7;i++){const x=((i*180+t*24)%1120)-80;cloud(x,420+i*13,75+i*7,.12)}c.restore();
}
function nox(x,y,t,mode){
 const walk=mode==='walk'||mode==='run',speed=mode==='run'?13:7,phase=t*speed;
 const bob=walk?Math.abs(Math.sin(phase))*7:Math.sin(t*2.4)*2;
 c.save();c.translate(x,y+bob);const tilt=mode==='scare'?.14:mode==='run'?.2:Math.sin(t*2)*.018;c.rotate(tilt);
 // shadow
 ellipse(0,4,54,10,'rgba(0,0,0,.42)',null);
 // limbs behind torso with animated joints
 const legA=walk?Math.sin(phase)*25:0,legB=walk?-Math.sin(phase)*25:0;
 line([[-16,42],[-22+legA*.35,72],[-28+legA,96]],ink,16);line([[16,42],[22+legB*.35,72],[28+legB,96]],ink,16);
 line([[-16,42],[-22+legA*.35,72],[-28+legA,96]],paper,9);line([[16,42],[22+legB*.35,72],[28+legB,96]],paper,9);
 ellipse(-38+legA,99,19,9,ink,null);ellipse(37+legB,99,19,9,ink,null);ellipse(-38+legA,96,14,5,paper,null);ellipse(37+legB,96,14,5,paper,null);
 // coat body, waistcoat and lapels
 c.beginPath();c.moveTo(-31,-30);c.quadraticCurveTo(-47,-8,-35,48);c.quadraticCurveTo(0,62,35,48);c.lineTo(31,-30);c.quadraticCurveTo(0,-47,-31,-30);c.fillStyle=ink;c.fill();c.strokeStyle='#080808';c.lineWidth=4;c.stroke();
 c.beginPath();c.moveTo(-25,-28);c.quadraticCurveTo(0,-39,25,-28);c.lineTo(28,42);c.quadraticCurveTo(0,53,-28,42);c.closePath();c.fillStyle='#77746d';c.fill();
 line([[-22,-25],[-3,-3],[0,10],[20,-25]],paper,4);line([[22,-25],[3,-3],[0,10],[-20,-25]],paper,4);
 for(let yy=10;yy<40;yy+=12)ellipse(0,yy,2.5,2.5,paper,null);
 // arms with independent swing, gloves
 const armSwing=walk?Math.sin(phase+Math.PI)*18:0;
 line([[-29,-22],[-49,4+armSwing],[-55,23+armSwing]],ink,15);line([[-29,-22],[-49,4+armSwing],[-55,23+armSwing]],paper,8);
 line([[29,-22],[49,0-armSwing],[55,18-armSwing]],ink,15);line([[29,-22],[49,0-armSwing],[55,18-armSwing]],paper,8);
 ellipse(-57,26+armSwing,12,10,paper,ink,4);ellipse(57,21-armSwing,12,10,paper,ink,4);
 for(let i=0;i<3;i++){line([[-64+i*5,24+armSwing],[-68+i*5,15+armSwing]],ink,2);line([[52+i*5,18-armSwing],[50+i*5,9-armSwing]],ink,2)}
 // head, ears, hair tufts and face
 ellipse(0,-65,40,44,ink,null);ellipse(0,-66,35,39,paper,ink,4);
 ellipse(-34,-69,10,17,ink,null);ellipse(34,-69,10,17,ink,null);
 // signature swept forelock
 c.beginPath();c.moveTo(-33,-89);c.quadraticCurveTo(-28,-120,0,-111);c.quadraticCurveTo(24,-124,34,-90);c.quadraticCurveTo(10,-99,-1,-85);c.quadraticCurveTo(-17,-99,-33,-89);c.fillStyle=ink;c.fill();
 const fear=mode==='scare';for(const ex of [-13,13]){ellipse(ex,-68,9,fear?13:10,'#fff9e9',ink,2);ellipse(ex+(fear?2:0),-66,3.8,6,ink,null)}
 line([[-22,-83],[-8,-87]],ink,3);line([[8,-87],[22,-83]],ink,3);
 ellipse(0,-48,4,3,'#9a8e7d',null);if(fear){ellipse(0,-37,7,10,ink,paper,2)}else line([[-8,-38],[0,-35],[8,-38]],ink,2.5);
 // cheek hatch and coat folds
 for(const side of [-1,1])for(let i=0;i<3;i++)line([[side*23,-49+i*5],[side*18,-46+i*5]],'#77736b',1.5);
 c.restore();
}
function creature(x,y,t){
 c.save();c.translate(x,y+Math.sin(t*3)*4);
 // tall shadow with tapering ragged hem
 c.beginPath();c.moveTo(-38,0);c.quadraticCurveTo(-55,-75,-30,-140);c.quadraticCurveTo(-24,-185,0,-190);c.quadraticCurveTo(37,-180,31,-135);c.quadraticCurveTo(56,-68,42,0);c.lineTo(26,-12);c.lineTo(10,2);c.lineTo(-5,-10);c.lineTo(-22,5);c.closePath();c.fillStyle='#090909';c.fill();
 // long dangling arms
 line([[-27,-110],[-57,-67],[-65,-18]],'#080808',15);line([[27,-110],[57,-70],[62,-17]],'#080808',15);
 ellipse(-65,-12,9,14,'#080808',null);ellipse(62,-12,9,14,'#080808',null);
 // porcelain eyes and stitched crescent
 ellipse(-11,-145,6,12,'#f2e8d1',null);ellipse(12,-145,6,12,'#f2e8d1',null);
 c.beginPath();c.ellipse(0,-105,18,9,paper,ink,3);c.fill();for(let i=-12;i<=12;i+=6)line([[i,-104],[i,-98]],ink,1.5);
 c.restore();
}
function draw(t){
 c.clearRect(0,0,960,540);background(t);
 const x=t<8?160+t*42:t<14?496:t<18?496-(t-14)*75:196;
 const mode=t<8?'walk':t<14?(t>10?'scare':'idle'):'run';
 // lamp shadow lengthens before creature appears
 if(t>9){c.save();c.globalAlpha=Math.min(.75,(t-9)/3);ellipse(690,391,18+(t-9)*11,8,'#090909',null);c.restore()}
 if(t>11){const a=Math.min(1,(t-11)/3);c.save();c.globalAlpha=a;creature(690,390,t);c.restore()}
 nox(x,370,t,mode);
 // Nox notices the lamp moving against the wind
 if(t>8&&t<14){text(t<11?'¿QUIÉN ANDA AHÍ?':'...',x,245,18,'#eee3cf')}
 // final close-up silhouette rush and cinematic title card
 if(t>18){const a=Math.min(1,(t-18)/2);c.fillStyle='rgba(0,0,0,'+a+')';c.fillRect(0,0,960,540);if(t>19){text('NO APAGUES EL FAROL',480,250,30,'#eee4d0');text('RAVOX ORIGINAL · PARTE I',480,286,14,'#b7aa96')}}
 // film scratches, gate weave and vignette
 c.save();c.globalAlpha=.18;c.strokeStyle='#f3ead6';c.lineWidth=1;for(let i=0;i<18;i++){const xx=(i*79+Math.floor(t*31)*7)%960,yy=(i*137+Math.floor(t*17)*11)%540;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+2+(i%4),yy+8+(i%17));c.stroke()}c.restore();
 const vg=c.createRadialGradient(480,270,120,480,270,610);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.68)');c.fillStyle=vg;c.fillRect(0,0,960,540);
}
function frame(now){if(!S.playing)return;const dt=Math.min(.06,(now-S.last)/1000||0);S.last=now;S.t=Math.min(S.duration,S.t+dt);draw(S.t);if(S.t>=S.duration){pause();return}S.raf=requestAnimationFrame(frame)}
function pause(){S.playing=false;cancelAnimationFrame(S.raf);play.disabled=false;play.textContent='↻ Repetir animación'}
function start(){S.active=true;S.playing=true;S.t=0;S.last=performance.now();document.body.classList.add('ravox-cinema-only');base.classList.add('ravoxCinemaHidden');canvas.classList.add('active');badge.classList.add('active');play.disabled=true;draw(0);S.raf=requestAnimationFrame(frame)}
function restore(){S.playing=false;cancelAnimationFrame(S.raf);S.t=0;document.body.classList.add('ravox-cinema-only');base.classList.add('ravoxCinemaHidden');canvas.classList.add('active');badge.classList.add('active');draw(0);play.disabled=false;play.textContent='↻ Repetir animación'}
play.addEventListener('click',()=>{if(S.active){S.t=0;S.playing=true;S.last=performance.now();play.disabled=true;S.raf=requestAnimationFrame(frame)}else start()});
stop.addEventListener('click',restore);
window.RAVOX_INLINE_CINEMA={play:start,stop:restore,getState:()=>({...S})};
document.body.classList.add('ravox-cinema-only');base.classList.add('ravoxCinemaHidden');canvas.classList.add('active');badge.classList.add('active');draw(0);start();
})();