import {getShared} from './runtime.js';
import {CAT_MESSAGES,RACCOON_MESSAGES} from './pet-messages.js';

const root=document.getElementById('rosaPets');
if(root){
  const backend=getShared(),bubble=root.querySelector('.petBubble'),toggle=root.querySelector('.petToggle');
  const pets={cat:root.querySelector('.cat'),raccoon:root.querySelector('.raccoon')};
  const messages={cat:CAT_MESSAGES,raccoon:RACCOON_MESSAGES};
  const movements=['hop','twirl','stretch','peek','wave','bounce','prance','sit'];
  const movementClasses=movements.map(x=>'move-'+x);
  let timer,hidden=false;
  const positions={};

  function animate(role,movement='hop'){
    const pet=pets[role];if(!pet)return;
    pet.classList.remove(...movementClasses);void pet.offsetWidth;
    pet.classList.add('move-'+(movements.includes(movement)?movement:'hop'));
    setTimeout(()=>pet.classList.remove(...movementClasses),1450);
  }
  function react(role,index=null,movement=null){
    if(hidden)return null;
    const pet=pets[role],lines=messages[role];
    const selected=Number.isInteger(index)&&index>=0&&index<lines.length?index:Math.floor(Math.random()*lines.length);
    const move=movements.includes(movement)?movement:movements[Math.floor(Math.random()*movements.length)];
    const item=lines[selected];
    bubble.textContent=(role==='cat'?'Gato negro':'Mapache')+' · '+item.text;
    bubble.classList.toggle('special',item.special);
    bubble.hidden=false;animate(role,move);
    clearTimeout(timer);timer=setTimeout(()=>{bubble.hidden=true;bubble.classList.remove('special')},4800);
    return {messageIndex:selected,movement:move};
  }
  function position(role,p){
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;
    positions[role]=p;
    const pet=pets[role];
    pet.style.left=(Math.max(0,Math.min(1,p.x))*Math.max(0,innerWidth-pet.offsetWidth))+'px';
    pet.style.top=(Math.max(0,Math.min(1,p.y))*Math.max(0,innerHeight-pet.offsetHeight))+'px';
    pet.style.right='auto';pet.style.bottom='auto';
  }
  async function send(role,action,point,extra={}){
    if(!backend||backend.role!==role)return;
    try{await backend.put('pet',{id:role,action,position:point||null,at:Date.now(),...extra})}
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
      const result=react(role);if(result)void send(role,'react',lastPosition||positions[role],result);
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
    if(announce&&role!==backend.role&&record.state.action==='react')react(role,record.state.messageIndex,record.state.movement);
    else if(announce&&role!==backend.role&&record.state.action==='move')animate(role,'prance');
  }
  if(backend){
    for(const role of Object.keys(pets))void receive(role,false).catch(()=>{});
    backend.listen(e=>{
      if(e.kind==='pet')void receive(e.id,true).catch(()=>{});
      if(e.kind==='*')for(const role of Object.keys(pets))void receive(role,false).catch(()=>{});
    });
  }
}
