/* RAVOX Creator Bridge — adds the full production libraries to the native editor. */
(()=>{'use strict';
const frame=document.getElementById('ravoxEngine');
const scenes=[
 ['forest','Bosque encantado · niebla y árboles'],['street','Calle antigua · fachadas y faroles'],
 ['room','Habitación inquietante · interior vintage'],['station','Estación abandonada · hierro y andenes'],
 ['night','Ciudad nocturna · skyline y luces'],['graveyard','Cementerio gótico · lápidas y cipreses'],
 ['circus','Circo antiguo · carpa y guirnaldas'],['seaside','Costa ilustrada · muelle y oleaje'],
 ['theater','Teatro clásico · escenario y telones'],['village','Pueblo de cuento · casas y tejados']
];
const characters=[
 ['showman','Maestro de ceremonias · traje y chistera'],['sailor','Marinero de puerto · uniforme náutico'],
 ['occult','Guardián arcano · manto y sello'],['mushroom','Criatura hongo · caperuza moteada'],
 ['detective','Detective noir · abrigo y bombín'],['royal','Noble de cuento · casaca real'],
 ['ghost','Espectro antiguo · manto etéreo'],['inventor','Inventor excéntrico · ropa de taller']
];
function getDoc(){try{return frame.contentDocument}catch(e){return null}}
function dispatch(el){el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}
function populate(){
 const d=getDoc();if(!d||!d.getElementById('actorSel'))return false;
 if(!d.getElementById('ravox-cinema-loader')){
  const cleanup=d.createElement('style');cleanup.id='ravox-production-cleanup';cleanup.textContent='#openBonePanel,#rigbyPipelinePanel{display:none!important}';d.head.appendChild(cleanup);
  const cinema=d.createElement('script');cinema.id='ravox-cinema-loader';cinema.src=new URL('ravox-inline-cinema.js',d.location.href).href;cinema.defer=true;d.head.appendChild(cinema);
 }
 const w=d.defaultView;
 if(typeof w.toggleIllustratedDemo==='function')w.toggleIllustratedDemo(false);
 const demoButton=d.getElementById('illustratedDemoBtn');if(demoButton)demoButton.hidden=true;
 const scene=d.getElementById('scene'),costume=d.getElementById('costumePreset');
 if(!scene||!costume)return false;
 const oldScene=scene.value||'forest',oldCostume=costume.value||'showman';
 scene.replaceChildren(...scenes.map(([value,label])=>new Option(label,value)));
 costume.replaceChildren(...characters.map(([value,label])=>new Option(label,value)));
 scene.value=scenes.some(x=>x[0]===oldScene)?oldScene:'forest';
 costume.value=characters.some(x=>x[0]===oldCostume)?oldCostume:'showman';
 const lib=d.querySelector('.ravox-world-library');
 if(lib){const p=lib.querySelector('.small');if(p)p.textContent='10 escenarios disponibles. Selecciona el mundo y combina sus elementos con cámara, niebla, luz, lluvia, partículas y capas de profundidad.';}
 const art=d.getElementById('artPreset');
 if(art){
  const labels={vintage1928:'Rubber Hose clásico · 1928–1930',cultInspired:'Fantasía ilustrada oscura · RAVOX',ravoxHybrid:'RAVOX Hybrid · cartoon fantástico'};
  for(const option of art.options)if(labels[option.value])option.textContent=labels[option.value];
 }
 const artNote=d.querySelector('#left-art .small');
 if(artNote)artNote.textContent='Estilos oficiales RAVOX: Rubber Hose clásico 1928–30, fantasía ilustrada oscura y RAVOX Hybrid. Los perfiles se guardan y pueden reutilizarse.';
 const badge=d.getElementById('characterPipelineStatus');
 if(badge)badge.textContent='RAVOX CHARACTER PIPELINE · rig, expresiones, vestuario y animación listos para edición.';
 document.documentElement.dataset.ravoxLibraries='ready';
 return true;
}

function installCharacterFoundry(){
 const d=getDoc();if(!d||d.getElementById('ravox-character-foundry'))return;
 const host=d.getElementById('left-actors');if(!host)return;
 const panel=d.createElement('section');panel.id='ravox-character-foundry';panel.className='panel';
 panel.style.cssText='margin:12px 0;padding:12px;border:1px solid #8d744e;border-radius:10px;background:linear-gradient(145deg,#20232b,#141820)';
 panel.innerHTML='<h3 style="margin:0 0 6px;color:#e6c58d">✦ RAVOX · Elenco articulado</h3><p class="small">Personajes Rubber Hose con rig de huesos en tiempo real, vestuario independiente y poses propias.</p><div id="ravox-foundry-buttons" style="display:grid;grid-template-columns:1fr 1fr;gap:7px"></div><button id="ravox-test-animation" class="primary" style="width:100%;margin-top:9px">▶ Crear y reproducir animación de prueba</button><small id="ravox-foundry-status" class="small" role="status">Selecciona un personaje para incorporarlo a la escena.</small>';
 const list=[
  {name:'Mora · detective',kind:'classic',hat:'bowler',costume:'detective',body:'#e7dfd0',accent:'#343846',x:270,armL:-42,armR:24,head:-8},
  {name:'Bruno · marinero',kind:'stout',hat:'ears',costume:'sailor',body:'#e3cba6',accent:'#31566a',x:430,armL:34,armR:-46,head:9},
  {name:'Lila · guardiana arcana',kind:'tall',hat:'tuft',costume:'occult',body:'#d9c5b5',accent:'#68465d',x:590,armL:-76,armR:-24,head:-12},
  {name:'Silas · inventor',kind:'classic',hat:'top',costume:'inventor',body:'#e0d5bd',accent:'#8a5b32',x:740,armL:18,armR:64,head:6}
 ];
 const buttons=panel.querySelector('#ravox-foundry-buttons');
 list.forEach((item,index)=>{const button=d.createElement('button');button.type='button';button.textContent='+ '+item.name;button.style.cssText='white-space:normal;min-height:38px';button.addEventListener('click',()=>createFoundryActor(item));buttons.appendChild(button);});
 host.insertBefore(panel,host.children[1]||null);
 function createFoundryActor(item){
  const doc=getDoc(),w=doc&&doc.defaultView;if(!w||!w.__RAVOX__)return null;
  const add=doc.getElementById('addActor');if(!add)return null;
  const before=w.__RAVOX__.getState().project.actors.length;
  add.click();
  const state=w.__RAVOX__.getState(),project=state.project;
  if(project.actors.length<=before)return null;
  const actor=project.actors[project.actors.length-1];
  state.ui.selected=project.actors.length-1;
  if(!actor)return null;
  actor.name=item.name;actor.costume=item.costume;actor.archetype=item.kind;actor.hatStyle=item.hat;
  actor.color=item.body;actor.accentColor=item.accent;actor.illustrationSkin=null;actor.riggedNox=false;
  actor.x=item.x;actor.y=416;actor.scale=.88;actor.facing=1;actor.motion='idle';actor.motionBlend=1;actor.followThrough=.7;
  actor.ikArmL=true;actor.ikArmR=true;actor.ikLegL=true;actor.ikLegR=true;
  actor.ikTargetArmL={x:-72,y:-96};actor.ikTargetArmR={x:72,y:-96};
  actor.ikTargetLegL={x:-24,y:-2};actor.ikTargetLegR={x:24,y:-2};
  actor.armL=item.armL;actor.armR=item.armR;actor.head=item.head;actor.phase=list.indexOf(item)*.8;
  actor.characterPipeline=actor.characterPipeline||{};
  actor.characterPipeline.rigType='procedural-skeletal';actor.characterPipeline.status='renderer-driven';
  actor.characterPipeline.profile='rubber-hose-performance';
  if(typeof w.syncAllControls==='function')w.syncAllControls();
  if(typeof w.render==='function')w.render();
  const status=doc.getElementById('ravox-foundry-status');
  if(status)status.textContent=item.name+' creado: rig FK/IK activo, vestuario propio y render independiente de Nox.';
  return actor;
 }
 function createTestAnimation(){
  const doc=getDoc(),w=doc&&doc.defaultView;if(!w||!w.__RAVOX__)return;
  const actor=createFoundryActor(list[0]);if(!actor)return;
  const project=w.__RAVOX__.getState().project;
  project.settings.duration=6.4;project.keys=project.keys.filter(k=>k.actorId!==actor.id);
  const props=['x','y','scale','facing','lean','spineBend','head','squash','hipOffsetY','armL','armR','elbowL','elbowR','wristL','wristR','fingerCurlL','fingerCurlR','hipL','hipR','kneeL','kneeR','ankleL','ankleR'];
  const pose=(time,values)=>{const key={time:time,actorId:actor.id,ease:[.25,.1,.25,1]};props.forEach(p=>key[p]=values[p]!==undefined?values[p]:(actor[p]!==undefined?actor[p]:0));project.keys.push(key);};
  pose(0,{x:170,y:416,armL:-28,armR:30,hipL:-14,hipR:14,kneeL:18,kneeR:-18,head:0});
  pose(1.8,{x:335,y:407,armL:28,armR:-24,hipL:18,hipR:-18,kneeL:-18,kneeR:18,head:5,lean:4});
  pose(3.8,{x:525,y:416,armL:-30,armR:34,hipL:-16,hipR:16,kneeL:18,kneeR:-18,head:-5,lean:-3});
  pose(5.8,{x:690,y:416,armL:-82,armR:18,elbowL:-38,elbowR:22,wristL:24,hipL:0,hipR:0,kneeL:0,kneeR:0,head:8,lean:0});
  project.keys.sort((a,b)=>a.time-b.time);actor.motion='idle';actor.x=170;actor.y=416;
  if(typeof w.showTime==='function')w.showTime(0);
  if(typeof w.syncAllControls==='function')w.syncAllControls();
  if(typeof w.render==='function')w.render();
  const status=doc.getElementById('ravox-foundry-status');
  if(status)status.textContent='Prueba de 6 s creada: Mora camina y termina saludando. Reproducción iniciada.';
  doc.getElementById('play').click();
 }
 panel.querySelector('#ravox-test-animation').addEventListener('click',createTestAnimation);
}

let attempts=0;function boot(){if(populate()){installCharacterFoundry();return;}if(++attempts<80)setTimeout(boot,250)}
frame.addEventListener('load',()=>{attempts=0;boot()});boot();
window.RAVOX_CREATOR={scenes,characters,ready:()=>document.documentElement.dataset.ravoxLibraries==='ready'};
})();