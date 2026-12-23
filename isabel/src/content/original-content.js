import {getShared} from '../shared/runtime.js';
import {ROSES,LETTER} from './seeds.js';
const key='mi-rosa-isabel-original-v1';
let current=null;
export async function saveOriginalContent(value){
  if(!value||!Array.isArray(value.roses)||!Array.isArray(value.letter))return;
  if(getShared())await getShared().put('settings',{id:'original-content',value});
  else localStorage.setItem(key,JSON.stringify(value));
  current=value;
}
export function getOriginalContent(){return current}
export async function loadOriginalContent(){
  if(getShared())current=(await getShared().read('settings','original-content'))?.state.value||null;
  else{
    try{current=JSON.parse(localStorage.getItem(key)||'null')}catch{current=null}
  }
  if(!current)return;
  if(Array.isArray(current.roses)){
    const merged=[...current.roses].filter(x=>x?.id),ids=new Set(merged.map(x=>x.id));
    for(const seed of ROSES)if(!ids.has(seed.id)&&merged.length<100){merged.push(seed);ids.add(seed.id)}
    ROSES.splice(0,ROSES.length,...merged.slice(0,100));
  }
  if(Array.isArray(current.letter))LETTER.splice(0,LETTER.length,...current.letter);
  const moon=document.querySelector('.moon-note p');
  if(moon&&typeof current.moon==='string')moon.textContent=current.moon;
  const music=document.querySelector('#musica .section-head p');
  if(music&&typeof current.music==='string')music.textContent=current.music;
}
