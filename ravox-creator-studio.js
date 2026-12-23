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
 panel.innerHTML='<h3 style="margin:0 0 6px;color:#e6c58d">✦ RAVOX · Elenco articulado</h3><p class="small">Personajes nuevos con esqueleto procedural, poses independientes y acabado Rubber Hose clásico. Se añaden directamente a la escena y a la línea de tiempo.</p><div id="ravox-foundry-buttons" style="display:grid;grid-template-columns:1fr 1fr;gap:7px"></div><small id="ravox-foundry-status" class="small" role="status">4 variantes de personaje listas; cada una conserva el rig articulado y tiene pose y posición propias.</small>';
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
  const doc=getDoc(),w=doc?.defaultView;if(!w||!w.__RAVOX__)return;
  const add=doc.getElementById('addActor');if(!add)return;
  add.click();
  setTimeout(()=>{
   const set=(id,value)=>{const el=doc.getElementById(id);if(!el)return;el.value=value;dispatch(el);};
   set('actorName',item.name);set('archetype',item.kind);set('hatStyle',item.hat);set('costumePreset',item.costume);
   doc.getElementById('applyCostume')?.click();
   set('actorName',item.name);set('bodyColor',item.body);set('accentColor',item.accent);
   const state=w.__RAVOX__.getState(),actor=state.project.actors[state.project.actors.length-1];
   if(actor){
    state.ui.selected=state.project.actors.length-1;
    actor.name=item.name;actor.costume=item.costume;actor.archetype=item.kind;actor.hatStyle=item.hat;
    actor.color=item.body;actor.accentColor=item.accent;actor.illustrationSkin=null;actor.riggedNox=false;
    actor.x=item.x;actor.y=416;actor.scale=0.88;actor.motion='idle';actor.motionBlend=1;
    actor.followThrough=.7;actor.characterPipeline=actor.characterPipeline||{};
    actor.characterPipeline.status='procedural-skeletal-runtime';
    actor.characterPipeline.rigType='procedural-skeletal';
    actor.characterPipeline.profile='rubber-hose-performance';
    actor.ikArmL=true;actor.ikArmR=true;actor.ikLegL=true;actor.ikLegR=true;
    actor.ikTargetArmL={x:-72,y:-96};actor.ikTargetArmR={x:72,y:-96};
    actor.ikTargetLegL={x:-24,y:-2};actor.ikTargetLegR={x:24,y:-2};
    const selector=doc.getElementById('actorSel');if(selector){selector.value=String(actor.id);dispatch(selector);}
    set('actorName',item.name);set('archetype',item.kind);set('hatStyle',item.hat);
    set('costumePreset',item.costume);set('bodyColor',item.body);set('accentColor',item.accent);
    actor.illustrationSkin='nox';actor.riggedNox=true;
    actor.ikArmL=true;actor.ikArmR=true;actor.ikLegL=true;actor.ikLegR=true;
    actor.ikTargetArmL={x:-72,y:-96};actor.ikTargetArmR={x:72,y:-96};actor.ikTargetLegL={x:-24,y:-2};actor.ikTargetLegR={x:24,y:-2};
    actor.armL=item.armL;actor.armR=item.armR;actor.head=item.head;actor.phase=list.indexOf(item)*.8;
   }
   const status=doc.getElementById('ravox-foundry-status');
   if(status)status.textContent=item.name+' añadido: rig vectorial articulado estilo Nox, IK, vestuario y animación listos.';
  },180);
 }
}

let attempts=0;function boot(){if(populate()){installCharacterFoundry();return;}if(++attempts<80)setTimeout(boot,250)}
frame.addEventListener('load',()=>{attempts=0;boot()});boot();
window.RAVOX_CREATOR={scenes,characters,ready:()=>document.documentElement.dataset.ravoxLibraries==='ready'};
})();