/* RAVOX Character Studio — original articulated imp character, no sheep motifs or borrowed costume. */
(()=>{'use strict';
const cfg={expression:'neutral',view:'front',arm:0,leg:0,scale:1,auto:true};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function stroke(c,pts,w=5){c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.lineCap='round';c.lineJoin='round';c.lineWidth=w;c.strokeStyle='#100f10';c.stroke()}
function shape(c,draw,fill,sw=5){c.beginPath();draw();c.fillStyle=fill;c.fill();c.lineWidth=sw;c.lineJoin='round';c.strokeStyle='#100f10';c.stroke()}
function limb(c,a,b,w,color){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;shape(c,()=>{c.moveTo(a[0]+nx*w,a[1]+ny*w);c.quadraticCurveTo((a[0]+b[0])/2+nx*w*1.1,(a[1]+b[1])/2+ny*w*1.1,b[0]+nx*w*.55,b[1]+ny*w*.55);c.quadraticCurveTo(b[0]+dx/l*7,b[1]+dy/l*7,b[0]-nx*w*.55,b[1]-ny*w*.55);c.quadraticCurveTo((a[0]+b[0])/2-nx*w*.8,(a[1]+b[1])/2-ny*w*.8,a[0]-nx*w,a[1]-ny*w);c.closePath()},color,4)}
function glove(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);shape(c,()=>{c.moveTo(-10,-5);c.quadraticCurveTo(-18,-19,-8,-23);c.quadraticCurveTo(0,-25,2,-14);c.quadraticCurveTo(10,-25,16,-16);c.quadraticCurveTo(25,-4,12,10);c.quadraticCurveTo(-2,19,-13,8);c.quadraticCurveTo(-22,1,-10,-5)},'#f0e4cd',3);stroke(c,[[-5,1],[1,5],[8,2]],2);c.restore()}
function boot(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);shape(c,()=>{c.moveTo(-12,-11);c.quadraticCurveTo(-23,1,-15,12);c.quadraticCurveTo(-5,19,24,13);c.quadraticCurveTo(34,8,25,-2);c.quadraticCurveTo(13,-13,-12,-11)},'#171719',4);stroke(c,[[-13,8],[4,12],[24,8]],2);c.restore()}
function render(c,{time=0,x=360,y=850,scale=1,expression=cfg.expression,view=cfg.view,arm=cfg.arm,leg=cfg.leg,auto=true}={}){
 c.save();c.translate(x,y);c.scale(scale,scale);
 const side=view==='side',back=view==='back',walk=auto?Math.sin(time*7)*.42:0,blink=Math.max(0,Math.cos(time*1.65))**28;
 if(side)c.scale(.82,1);
 // tail is an independently animated appendage
 c.save();c.rotate(Math.sin(time*2.3)*.08);stroke(c,[[18,-52],[49,-43],[69,-19],[82,-25]],7);shape(c,()=>{c.moveTo(77,-25);c.lineTo(96,-39);c.lineTo(91,-15);c.closePath()},'#a74732',3);c.restore();
 // legs: hip, knee and ankle joints are independently calculated
 for(const s of [-1,1]){const swing=(auto?walk*s:leg*s*.5),hip=[s*15,-20],knee=[s*19+Math.sin(swing)*20,30+Math.cos(swing)*5],ankle=[s*21+Math.sin(swing)*42,86+Math.max(0,Math.cos(swing))*5];limb(c,hip,knee,12,'#343238');limb(c,knee,ankle,10,'#242328');boot(c,ankle[0]+s*7,ankle[1]+4,.82)}
 // torso: tailored vest and a loose ochre scarf, not a robe or cult costume
 shape(c,()=>{c.moveTo(-29,-132);c.quadraticCurveTo(-43,-105,-36,-56);c.lineTo(-28,-12);c.quadraticCurveTo(0,-2,28,-12);c.lineTo(37,-57);c.quadraticCurveTo(42,-106,27,-132);c.quadraticCurveTo(0,-147,-29,-132)},'#28272c',6);
 shape(c,()=>{c.moveTo(-20,-128);c.lineTo(0,-102);c.lineTo(20,-128);c.lineTo(14,-34);c.quadraticCurveTo(0,-26,-14,-34);c.closePath()},'#51434a',3);
 stroke(c,[[-17,-113],[-8,-74],[-12,-38]],2);stroke(c,[[17,-113],[8,-74],[12,-38]],2);
 // scarf wraps diagonally, unique silhouette and warm accent
 shape(c,()=>{c.moveTo(-25,-137);c.quadraticCurveTo(-3,-151,23,-134);c.lineTo(17,-119);c.quadraticCurveTo(-4,-128,-20,-119);c.closePath()},'#b66a3c',3);
 shape(c,()=>{c.moveTo(13,-126);c.quadraticCurveTo(28,-108,37,-87);c.lineTo(27,-81);c.lineTo(8,-113);c.closePath()},'#b66a3c',3);
 // arms: shoulder -> elbow -> wrist -> glove
 for(const s of [-1,1]){const a=(auto?walk*s:arm*s),sh=[s*29,-119],el=[s*(47+Math.sin(a)*12),-79+Math.cos(a)*8],wr=[s*(53+Math.sin(a)*22),-39+Math.cos(a)*10];limb(c,sh,el,11,'#343238');limb(c,el,wr,8,'#29282e');glove(c,wr[0],wr[1],.78)}
 // neck and head
 shape(c,()=>{c.moveTo(-9,-153);c.lineTo(-8,-177);c.lineTo(10,-177);c.lineTo(12,-151);c.closePath()},'#d7c5a8',3);
 shape(c,()=>{c.moveTo(-34,-194);c.quadraticCurveTo(-43,-223,-26,-247);c.quadraticCurveTo(-7,-268,19,-250);c.quadraticCurveTo(42,-235,34,-199);c.quadraticCurveTo(28,-166,0,-164);c.quadraticCurveTo(-27,-165,-34,-194)},'#e1d0b5',6);
 // swept hair and short asymmetrical horn-like tufts (not sheep horns)
 shape(c,()=>{c.moveTo(-33,-219);c.quadraticCurveTo(-52,-248,-27,-267);c.quadraticCurveTo(-10,-281,4,-262);c.quadraticCurveTo(24,-279,39,-255);c.quadraticCurveTo(54,-235,31,-218);c.quadraticCurveTo(15,-231,3,-225);c.quadraticCurveTo(-16,-214,-33,-219)},'#171619',5);
 shape(c,()=>{c.moveTo(-25,-254);c.quadraticCurveTo(-39,-279,-25,-289);c.quadraticCurveTo(-10,-282,-10,-261);c.closePath()},'#242127',4);
 shape(c,()=>{c.moveTo(20,-255);c.quadraticCurveTo(32,-279,43,-274);c.quadraticCurveTo(47,-252,30,-239);c.closePath()},'#242127',4);
 if(!back){
   const angry=expression==='angry',sad=expression==='sad',happy=expression==='happy',scared=expression==='scared';
   for(const s of [-1,1]){const ex=s*13,ey=-207;shape(c,()=>{c.ellipse(ex,ey,7,Math.max(1,9*(1-blink*.92)),0,0,Math.PI*2)},'#fff8e8',2);shape(c,()=>{c.ellipse(ex+(scared?2:0),ey,3,5,0,0,Math.PI*2)},'#151416',1);stroke(c,[[ex-8,ey-13+(angry?4:0)],[ex,ey-16+(angry?7:0)],[ex+8,ey-13]],3)}
   if(happy)stroke(c,[[-10,-185],[-3,-179],[5,-179],[12,-185]],3);
   else if(sad)stroke(c,[[-10,-180],[-2,-184],[8,-180]],3);
   else if(scared)shape(c,()=>{c.ellipse(0,-181,5,8,0,0,Math.PI*2)},'#241b1a',2);
   else if(angry)stroke(c,[[-9,-181],[-2,-185],[8,-181]],4);
   else stroke(c,[[-8,-183],[0,-180],[8,-183]],3);
 }else{shape(c,()=>{c.ellipse(0,-213,22,25,0,0,Math.PI*2)},'#242127',2);stroke(c,[[-22,-229],[0,-238],[22,-229]],3)}
 // small enamel ear stud and waistcoat clasp, visual micro-details
 shape(c,()=>{c.ellipse(28,-190,3,3,0,0,Math.PI*2)},'#b66a3c',1);
 shape(c,()=>{c.ellipse(0,-61,3,3,0,0,Math.PI*2)},'#d6b77e',1);
 // ink texture hatching
 for(let i=0;i<5;i++)stroke(c,[[-23+i*9,-97+i*2],[-18+i*9,-92+i*2]],1.2);
 c.restore();
}
function mount(){const root=document.getElementById('noxConstructor');if(!root)return;const cv=root.querySelector('canvas'),cx=cv.getContext('2d');const draw=()=>{cx.clearRect(0,0,cv.width,cv.height);cx.fillStyle='#17151a';cx.fillRect(0,0,cv.width,cv.height);cx.save();cx.translate(0,8);render(cx,{time:performance.now()/1000,x:180,y:365,scale:1.12,expression:cfg.expression,view:cfg.view,arm:cfg.arm,leg:cfg.leg,auto:cfg.auto});cx.restore();};let raf;const loop=()=>{draw();raf=requestAnimationFrame(loop)};loop();
 root.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{cfg.view=b.dataset.view;root.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x===b))}));
 root.querySelector('#noxExpression').addEventListener('change',e=>cfg.expression=e.target.value);
 root.querySelector('#noxArms').addEventListener('input',e=>{cfg.arm=Number(e.target.value)/100;cfg.auto=false});
 root.querySelector('#noxLegs').addEventListener('input',e=>{cfg.leg=Number(e.target.value)/100;cfg.auto=false});
 root.querySelector('#noxAuto').addEventListener('click',()=>{cfg.auto=!cfg.auto;root.querySelector('#noxAuto').textContent=cfg.auto?'Pausar pose':'Animar personaje'});
 root.querySelector('#noxSave').addEventListener('click',()=>{const data={name:'Nox',style:'RAVOX ink-cartoon',view:cfg.view,expression:cfg.expression,arm:cfg.arm,leg:cfg.leg,rig:['root','spine','neck','head','shoulder_L','elbow_L','wrist_L','shoulder_R','elbow_R','wrist_R','hip_L','knee_L','ankle_L','hip_R','knee_R','ankle_R','tail'],savedAt:new Date().toISOString()};localStorage.setItem('ravox-character-nox',JSON.stringify(data));root.querySelector('#noxSave').textContent='Guardado ✓';setTimeout(()=>root.querySelector('#noxSave').textContent='Guardar personaje',1600)});
}
window.RAVOX_NOX={render,getState:()=>({...cfg,name:'Nox',rig:'2D articulated hierarchy',joints:16})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();