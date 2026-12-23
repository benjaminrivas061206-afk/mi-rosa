import {getShared} from '../shared/runtime.js';
import {evaluateWillow,waterWillow} from './garden-state.js';

const by=id=>document.getElementById(id);
const localDate=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
async function readSetting(id,key,fallback){
  const backend=getShared();
  if(backend){const record=await backend.read('settings',id);return record?.state?.value??fallback}
  try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}
}
async function writeSetting(id,key,value){
  const backend=getShared();
  if(backend)return backend.put('settings',{id,value});
  localStorage.setItem(key,JSON.stringify(value));
}

function showWorldDetail(title,description,button){
  const detail=by('worldDetail');detail.replaceChildren();
  const heading=document.createElement('h3'),copy=document.createElement('p');
  heading.textContent=title;copy.textContent=description;detail.append(heading,copy);
  document.querySelectorAll('[data-world],.custom-world-place').forEach(x=>x.style.outline='');
  if(button)button.style.outline='3px solid var(--palette-rose,#85383E)';
}

async function initPlaces(){
  const target=by('customPlaces'),form=by('placeForm');if(!target||!form)return;
  let places=await readSetting('custom-world-places','mi-rosa-isabel-custom-places-v1',[]);
  if(!Array.isArray(places))places=[];
  const render=()=>{
    target.replaceChildren();
    places.forEach((place,index)=>{
      const button=document.createElement('button');button.type='button';button.className='world-place custom-world-place';
      const col=index%8,row=Math.floor(index/8)%6;
      button.style.left=`${12+col*10.5}%`;button.style.top=`${17+row*12}%`;
      const icon=document.createElement('span'),name=document.createElement('small');icon.textContent=place.icon||'✨';name.textContent=place.name;
      button.setAttribute('aria-label',`Visitar ${place.name}`);button.append(icon,name);
      button.onclick=()=>showWorldDetail(place.name,place.description,button);target.append(button);
    });
  };
  render();
  by('addPlace').onclick=()=>{form.hidden=!form.hidden;if(!form.hidden)by('placeName').focus()};
  by('cancelPlace').onclick=()=>{form.reset();form.hidden=true};
  form.onsubmit=async event=>{
    event.preventDefault();
    const item={id:globalThis.crypto?.randomUUID?.()||`place-${Date.now()}`,name:by('placeName').value.trim(),icon:by('placeIcon').value.trim()||'✨',description:by('placeDescription').value.trim(),createdAt:Date.now()};
    if(!item.name||!item.description)return;
    try{const next=[...places,item];await writeSetting('custom-world-places','mi-rosa-isabel-custom-places-v1',next);places=next;render();form.reset();form.hidden=true;showWorldDetail(item.name,item.description);by('placeStatus').textContent=`${item.name} ya aparece en el mapa.`}
    catch{by('placeStatus').textContent='No se pudo guardar el lugar en este dispositivo.'}
  };
}

function willowIcon(state){
  if(state.status==='needs-restart'||!state.lastWatered)return '🌱';
  if(state.daysAlive<4)return '🌿';
  return '🌳';
}
async function initWillow(){
  const card=by('willowCard');if(!card)return;
  let saved=await readSetting('daily-willow','mi-rosa-isabel-daily-willow-v1',{});
  let state=evaluateWillow(saved,localDate());
  if(JSON.stringify(state)!==JSON.stringify(saved))await writeSetting('daily-willow','mi-rosa-isabel-daily-willow-v1',state);
  const render=()=>{
    const icon=by('willowIcon'),status=by('willowStatus'),button=by('waterWillow');
    icon.textContent=willowIcon(state);
    document.querySelector('.willow-scene')?.classList.toggle('willow-resting',!state.lastWatered||state.status==='needs-restart');
    if(state.status==='needs-restart')status.textContent='El sauce se marchitó después de pasar un día sin agua. Puedes volver a sembrarlo; tus otros recuerdos y partidas siguen intactos.';
    else if(!state.lastWatered)status.textContent='La semilla espera su primer riego. Después, vuelve cada día para ayudarla a crecer.';
    else if(state.lastWatered===localDate())status.textContent=`Hoy ya recibió agua. Lleva ${state.daysAlive} ${state.daysAlive===1?'día':'días'} de cuidado; mañana podrás continuar.`;
    else status.textContent=`El sauce lleva ${state.daysAlive} ${state.daysAlive===1?'día':'días'} de cuidado. Riégalo hoy para que siga creciendo.`;
    button.disabled=state.lastWatered===localDate();
    button.textContent=state.status==='needs-restart'?'Sembrar y regar de nuevo':!state.lastWatered?'Plantar y regar la semilla':state.lastWatered===localDate()?'Ya regado hoy':'Regar el sauce hoy';
  };
  render();
  by('waterWillow').onclick=async()=>{
    const next=waterWillow(state,localDate());
    try{await writeSetting('daily-willow','mi-rosa-isabel-daily-willow-v1',next);state=next;render()}
    catch{by('willowStatus').textContent='No se pudo guardar el riego en este dispositivo.'}
  };
}

function localDiaryDate(){return new Intl.DateTimeFormat('es-MX',{dateStyle:'long'}).format(new Date())}
async function initDiary(){
  const form=by('diaryForm');if(!form)return;
  let entries=await readSetting('isabel-diary','mi-rosa-isabel-diary-v1',[]);
  if(!Array.isArray(entries))entries=[];
  const render=()=>{
    const list=by('diaryEntries');list.replaceChildren();
    if(!entries.length){const empty=document.createElement('p');empty.className='diary-empty';empty.textContent='Este diario empieza con una página en blanco. Puedes escribir cuando quieras.';list.append(empty);return}
    for(const entry of [...entries].reverse()){
      const article=document.createElement('article'),heading=document.createElement('h4'),date=document.createElement('small'),text=document.createElement('p'),remove=document.createElement('button');
      article.className='diary-entry';heading.textContent=entry.title;date.textContent=entry.date;text.textContent=entry.text;text.style.whiteSpace='pre-wrap';remove.type='button';remove.className='ghost';remove.textContent='Borrar página';
      remove.onclick=async()=>{if(!confirm('¿Borrar esta página del diario?'))return;const next=entries.filter(x=>x.id!==entry.id);await writeSetting('isabel-diary','mi-rosa-isabel-diary-v1',next);entries=next;render()};
      article.append(heading,date,text,remove);list.append(article);
    }
  };
  render();
  by('openDiary').onclick=()=>{by('diaryPages').hidden=false;by('openDiary').hidden=true;by('diaryTitle').focus()};
  by('closeDiary').onclick=()=>{by('diaryPages').hidden=true;by('openDiary').hidden=false};
  form.onsubmit=async event=>{
    event.preventDefault();
    const entry={id:globalThis.crypto?.randomUUID?.()||`page-${Date.now()}`,title:by('diaryTitle').value.trim(),text:by('diaryText').value.trim(),date:localDiaryDate(),createdAt:Date.now()};
    if(!entry.title||!entry.text)return;
    try{const next=[...entries,entry];await writeSetting('isabel-diary','mi-rosa-isabel-diary-v1',next);entries=next;form.reset();render();by('diaryStatus').textContent='La página quedó guardada en este dispositivo.'}
    catch{by('diaryStatus').textContent='No se pudo guardar la página. Exporta el diario antes de cerrar si contiene algo importante.'}
  };
  by('exportDiary').onclick=()=>{
    const blob=new Blob([JSON.stringify({app:'MI_ROSA_DIARY',version:1,entries},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download='diario-de-isabel.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}

function initTimeMode(){
  const button=by('cycleTime');if(!button)return;
  const modes=[['day','Día'],['midday','Mediodía'],['night','Noche']];
  let index=modes.findIndex(([key])=>key===localStorage.getItem('mi-rosa-time-mode'));if(index<0)index=1;
  const show=()=>{document.body.dataset.gardenTime=modes[index][0];button.textContent=`Cambiar momento · ${modes[index][1]}`;button.setAttribute('aria-label',`Momento actual: ${modes[index][1]}. Toca para cambiar.`)};
  show();button.onclick=()=>{index=(index+1)%modes.length;localStorage.setItem('mi-rosa-time-mode',modes[index][0]);show()};
}

await Promise.all([initPlaces(),initWillow(),initDiary()]);
initTimeMode();
