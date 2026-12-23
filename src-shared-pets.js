import {getShared} from './src-shared-runtime.js';
const root=document.getElementById('rosaPets');
const backend=getShared(),bubble=root.querySelector('.petBubble'),toggle=root.querySelector('.petToggle');
const pets={cat:root.querySelector('.cat'),raccoon:root.querySelector('.raccoon')};
const messages={
  cat:['Miau. Estoy explorando el jardín.','Una rosa para el camino.','El gato negro acompaña la partida.'],
  raccoon:['¡Hola desde el jardín!','Encontré un rincón bonito.','¿Vamos a leer algo?']
};
let timer,hidden=false;
const positions={};
function react(role){
  if(hidden)return;
  const pet=pets[role],lines=messages[role];
  bubble.textContent=(role==='cat'?'Gato negro':'Mapache')+' · '+lines[Math.floor(Math.random()*lines.length)];
  bubble.hidden=false;pet.classList.remove('react');void pet.offsetWidth;pet.classList.add('react');
  setTimeout(()=>pet.classList.remove('react'),1350);
  clearTimeout(timer);timer=setTimeout(()=>{bubble.hidden=true},3500);
}
function position(role,p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;
  positions[role]=p;
  const pet=pets[role];
  pet.style.left=(Math.max(0,Math.min(1,p.x))*Math.max(0,innerWidth-pet.offsetWidth))+'px';
  pet.style.top=(Math.max(0,Math.min(1,p.y))*Math.max(0,innerHeight-pet.offsetHeight))+'px';
  pet.style.right='auto';pet.style.bottom='auto';
}
async function send(role,action,point){
  if(!backend||backend.role!==role)return;
  try{await backend.put('pet',{id:role,action,position:point||null,at:Date.now()})}
  catch(e){window.dispatchEvent(new CustomEvent('mirosa-error',{detail:e.message}))}
}
for(const [role,pet] of Object.entries(pets)){
  let drag=null,suppress=false,lastPosition=null;
  pet.addEventListener('pointerdown',e=>{
    if(e.button!==0||backend&&backend.role!==role)return;
    const r=pet.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false};
    pet.setPointerCapture(e.pointerId);
  });
  pet.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;bubble.hidden=true;
    const w=Math.max(1,innerWidth-pet.offsetWidth),h=Math.max(1,innerHeight-pet.offsetHeight);
    lastPosition={x:Math.max(0,Math.min(1,(drag.left+dx)/w)),y:Math.max(0,Math.min(1,(drag.top+dy)/h))};
    position(role,lastPosition);
  });
  const finish=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    suppress=drag.moved;drag=null;
    if(suppress){void send(role,'move',lastPosition);setTimeout(()=>{suppress=false},150)}
  };
  pet.addEventListener('pointerup',finish);pet.addEventListener('pointercancel',finish);
  pet.addEventListener('lostpointercapture',finish);
  pet.addEventListener('click',()=>{
    if(suppress){suppress=false;return}
    react(role);void send(role,'react',lastPosition||positions[role]);
  });
}
toggle.onclick=()=>{
  hidden=!hidden;Object.values(pets).forEach(p=>{p.hidden=hidden});
  if(!hidden)for(const [role,p] of Object.entries(positions))position(role,p);
  bubble.hidden=true;toggle.textContent=hidden?'✦':'−';toggle.title=hidden?'Mostrar mascotas':'Ocultar mascotas';
  toggle.setAttribute('aria-label',toggle.title);
};
window.addEventListener('resize',()=>{if(!hidden)for(const [role,p] of Object.entries(positions))position(role,p)});
async function receive(role,announce){
  if(!backend||!pets[role])return;
  const record=await backend.read('pet',role);if(!record)return;
  position(role,record.state.position);
  if(announce&&role!==backend.role&&record.state.action==='react')react(role);
}
if(backend){
  for(const role of Object.keys(pets))void receive(role,false).catch(()=>{});
  backend.listen(e=>{
    if(e.kind==='pet')void receive(e.id,true).catch(()=>{});
    if(e.kind==='*')for(const role of Object.keys(pets))void receive(role,false).catch(()=>{});
  });
}
