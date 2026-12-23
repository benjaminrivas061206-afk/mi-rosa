
import {GARDEN_FLOWERS} from './src-content-seeds.js';

(()=>{
 const $=id=>document.getElementById(id);
 const places={rosal:['Jardín de rosas','Un rincón para cuidar flores, mirar fotografías y guardar mensajes. Puedes volver aquí cuando quieras.'],castillo:['Castillo de las historias','Aquí esperan los cuentos, los poemas y los tableros de juego. El mapa te ayuda a encontrar los demás rincones.'],establo:['El establo de los viajeros','Los caballos descansan aquí antes de cada paseo. Puedes hacer una pausa y volver al mapa cuando te apetezca.'],fuente:['La fuente del mediodía','Un lugar tranquilo para dejar una nota, guardar una canción o sentarte un momento junto al agua.'],biblioteca:['Biblioteca de piedra','Un refugio para cuentos, poemas y tus propios textos o libros PDF. Las páginas quedan disponibles para leer en este dispositivo.']};
 document.querySelectorAll('[data-world]').forEach(b=>b.addEventListener('click',()=>{const d=places[b.dataset.world];$('worldDetail').innerHTML='';const h=document.createElement('h3');h.textContent=d[0];const p=document.createElement('p');p.textContent=d[1];$('worldDetail').append(h,p);document.querySelectorAll('[data-world]').forEach(x=>x.style.outline='');b.style.outline='3px solid #b8894a';}));
 const pairIcons=['🌹','🗝️','🍓','🎻','🦋','⭐'];let deck=[],opened=[],matched=0,locked=false;
 function startPairs(){deck=[...pairIcons,...pairIcons].sort(()=>Math.random()-.5);opened=[];matched=0;locked=false;$('memoryGame').innerHTML='';$('memoryStatus').textContent='Encuentra las parejas iguales.';deck.forEach((v,i)=>{const b=document.createElement('button');b.className='game-tile';b.textContent='✦';b.setAttribute('aria-label','Carta oculta');b.addEventListener('click',()=>{if(locked||b.dataset.done||opened.some(x=>x.i===i))return;b.textContent=v;b.setAttribute('aria-label',v);opened.push({i,v,b});if(opened.length===2){if(opened[0].v===opened[1].v){opened.forEach(x=>{x.b.dataset.done='1';x.b.disabled=true;x.b.style.background='#dce8c8'});matched++;$('memoryStatus').textContent=matched===6?'¡Todas las parejas encontradas! 🌟':`Parejas encontradas: ${matched} de 6`;opened=[]}else{locked=true;setTimeout(()=>{opened.forEach(x=>{x.b.textContent='✦';x.b.setAttribute('aria-label','Carta oculta')});opened=[];locked=false},750)}}});$('memoryGame').append(b)})}
 $('restartMemory').addEventListener('click',startPairs);
 let fireCount=0;
 function startFireflies(){fireCount=0;$('fireflyField').innerHTML='';$('fireflyStatus').textContent='Encontradas: 0 de 5';for(let i=0;i<5;i++){const b=document.createElement('button');b.className='firefly';b.textContent='✨';b.style.left=(8+Math.random()*82)+'%';b.style.top=(8+Math.random()*72)+'%';b.setAttribute('aria-label','Luciérnaga');b.addEventListener('click',()=>{if(b.disabled)return;b.disabled=true;b.textContent='🌟';fireCount++;$('fireflyStatus').textContent=fireCount===5?'¡El bosque vuelve a brillar! ✨':`Encontradas: ${fireCount} de 5`});$('fireflyField').append(b)}}
 $('restartFireflies').addEventListener('click',startFireflies);
 let watered=0;
 function startFlowers(){
   watered=0;$('flowerGame').replaceChildren();$('flowerProgress').style.width='0%';
   $('flowerStatus').textContent=`Flores cuidadas: 0 de ${GARDEN_FLOWERS.length}`;
   for(const flower of GARDEN_FLOWERS){
     const card=document.createElement('div');card.className='flower-care';
     const b=document.createElement('button');b.className='water-flower';b.textContent=flower.icon;
     b.style.setProperty('--flower-color',flower.color);
     b.setAttribute('aria-label',`Regar ${flower.name}. ${flower.description}`);
     const name=document.createElement('strong');name.textContent=flower.name;
     const description=document.createElement('p');description.textContent=flower.description;
     const blessing=document.createElement('small');blessing.className='flower-blessing';blessing.hidden=true;
     b.addEventListener('click',()=>{
       if(b.disabled)return;
       b.disabled=true;b.classList.add('done');b.textContent=flower.bloom;
       b.setAttribute('aria-label',`${flower.name}. ${flower.careMessage}`);
       blessing.textContent=flower.careMessage;blessing.hidden=false;
       watered++;$('flowerProgress').style.width=(watered/GARDEN_FLOWERS.length*100)+'%';
       $('flowerStatus').textContent=watered===GARDEN_FLOWERS.length
         ?'El rosal floreció. Puedes volver a empezar cuando quieras.'
         :`Flores cuidadas: ${watered} de ${GARDEN_FLOWERS.length}`;
     });
     card.append(b,name,description,blessing);$('flowerGame').append(card);
   }
 }
 $('restartFlowers').addEventListener('click',startFlowers);
 startPairs();startFireflies();startFlowers();
})();
