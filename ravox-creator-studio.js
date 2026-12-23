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
let attempts=0;function boot(){if(populate())return;if(++attempts<80)setTimeout(boot,250)}
frame.addEventListener('load',()=>{attempts=0;boot()});boot();
window.RAVOX_CREATOR={scenes,characters,ready:()=>document.documentElement.dataset.ravoxLibraries==='ready'};
})();