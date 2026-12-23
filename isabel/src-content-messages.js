import {openDB,getAll,put,del} from './src-storage-memories.js';
import {getShared} from './src-shared-runtime.js';
const form=document.getElementById('messageForm'),list=document.getElementById('messageList');
const status=document.getElementById('messageStatus');
document.getElementById('sendMessage').disabled=false;
const role=()=>getShared()?.role||'local';
export async function renderMessages(){
  await openDB();
  const items=(await getAll('memories')).filter(x=>x.type==='message').sort((a,b)=>a.createdAt-b.createdAt);
  list.replaceChildren();
  if(!items.length){const p=document.createElement('p');p.textContent='El buzón está abierto. Puedes dejar una nota para otro día cuando te apetezca.';list.append(p);return}
  for(const item of items){
    const card=document.createElement('article');card.className='message-card';
    const label=document.createElement('small');
    label.textContent=(item.author==='cat'?'Gato negro':item.author==='raccoon'?'Mapache':'Este dispositivo')+' · '+new Date(item.createdAt).toLocaleString('es');
    const text=document.createElement('p');text.textContent=item.text;card.append(label,text);
    if(item.author===role()){
      const remove=document.createElement('button');remove.className='ghost';remove.textContent='Eliminar';
      remove.onclick=async()=>{
        if(!confirm('¿Eliminar este mensaje?'))return;
        try{await del('memories',item.id);await renderMessages()}catch{status.textContent='No se pudo eliminar.'}
      };card.append(remove);
    }
    list.append(card);
  }
}
form.onsubmit=async e=>{
  e.preventDefault();const input=document.getElementById('messageText'),text=input.value.trim();
  if(!text)return;
  try{
    const now=Date.now();
    await put('memories',{id:crypto.randomUUID(),type:'message',title:'Mensaje del jardín',text,place:'fuente',author:role(),createdAt:now});
    form.reset();await renderMessages();status.textContent='Mensaje guardado.';
  }catch{status.textContent='No se pudo guardar el mensaje.'}
};
void renderMessages().catch(()=>{});
