import {getShared} from './src-shared-runtime.js';
import {ROSES,LETTER} from './src-content-seeds.js';
const key='mi-rosa-compartida-original-v1';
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
  if(Array.isArray(current.roses))ROSES.splice(0,ROSES.length,...current.roses);
  if(Array.isArray(current.letter))LETTER.splice(0,LETTER.length,...current.letter);
  const moon=document.querySelector('.moon-note p');
  if(moon&&typeof current.moon==='string')moon.textContent=current.moon;
  const music=document.querySelector('#musica .section-head p');
  if(music&&typeof current.music==='string')music.textContent=current.music;
}
