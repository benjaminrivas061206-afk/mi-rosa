import {getShared} from './src-shared-runtime.js';
const key='mi-rosa-compartida-dedication-v1';
let sharedValue=null;
export async function initDedication(){
  const backend=getShared();if(!backend)return;
  sharedValue=(await backend.read('settings','dedication'))?.state||null;
  displayDedication();
}
export function getDedication(){
  if(getShared())return sharedValue;
  try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}
}
export async function saveDedication(value){
  if(getShared()){
    await getShared().put('settings',{...value,id:'dedication'});sharedValue=value;return;
  }
  localStorage.setItem(key,JSON.stringify(value));
}
export function displayDedication(){
  const value=getDedication();if(!value)return;
  document.getElementById('dedicationTitle').textContent=value.title;
  document.getElementById('letterContent').replaceChildren(...value.text.split(/\n\s*\n/).map(t=>{
    const p=document.createElement('p');p.textContent=t;return p;
  }));
  document.getElementById('dedicationSign').textContent=value.sign;
}
const form=document.getElementById('dedicationForm');
document.getElementById('editDedication').onclick=()=>{
  const value=getDedication();
  form.elements.title.value=value?.title||document.getElementById('dedicationTitle').textContent;
  form.elements.text.value=value?.text||[...document.querySelectorAll('#letterContent p')].map(p=>p.textContent).join('\n\n');
  form.elements.sign.value=value?.sign||document.getElementById('dedicationSign').innerText.replace(/\n/g,' ');
  form.hidden=false;
};
form.onsubmit=async e=>{
  e.preventDefault();
  try{
    await saveDedication({title:form.elements.title.value.trim(),text:form.elements.text.value.trim(),sign:form.elements.sign.value.trim()});
    displayDedication();form.hidden=true;
  }catch(err){window.dispatchEvent(new CustomEvent('mirosa-error',{detail:err.message}))}
};
document.getElementById('cancelDedication').onclick=()=>{form.hidden=true};
window.addEventListener('mirosa-dedication',displayDedication);
