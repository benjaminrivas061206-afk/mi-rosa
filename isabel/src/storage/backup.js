import {openDB,getAll,put} from './memories.js';
import {openCollection,list,saveItem} from './collection.js';
import {matches} from './matches.js';
import {getDedication,saveDedication} from '../content/dedication.js';
import {getShared} from '../shared/runtime.js';
import {getOriginalContent,saveOriginalContent} from '../content/original-content.js';
const personal=['memories','rules','aiMemories'];
const collection=['books','songs'];
const worldStorage={places:'mi-rosa-isabel-custom-places-v1',willow:'mi-rosa-isabel-daily-willow-v1',diary:'mi-rosa-isabel-diary-v1'};
function localValue(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
async function exportWorld(){
  const backend=getShared(),read=async id=>(await backend.read('settings',id))?.state?.value;
  return {
    places:backend?await read('custom-world-places'):localValue(worldStorage.places,[]),
    willow:backend?await read('daily-willow'):localValue(worldStorage.willow,{}),
    diary:backend?await read('isabel-diary'):localValue(worldStorage.diary,[]),
    timeMode:localStorage.getItem('mi-rosa-time-mode')||'midday'
  };
}
async function importWorld(world){
  if(!world||typeof world!=='object')return;
  const backend=getShared(),values=[
    ['custom-world-places',worldStorage.places,world.places,[]],
    ['daily-willow',worldStorage.willow,world.willow,{}],
    ['isabel-diary',worldStorage.diary,world.diary,[]]
  ];
  for(const [id,key,value,fallback] of values){
    const clean=value??fallback;
    if(backend)await backend.put('settings',{id,value:clean});
    else localStorage.setItem(key,JSON.stringify(clean));
  }
  if(['day','midday','night'].includes(world.timeMode))localStorage.setItem('mi-rosa-time-mode',world.timeMode);
}
async function ready(){await Promise.all([openDB(),openCollection()])}
async function encode(value){
  if(value instanceof Blob){
    const data=await new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error);reader.readAsDataURL(value);
    });
    return {__miRosaFile:true,name:value.name||'archivo',type:value.type,data};
  }
  if(Array.isArray(value))return Promise.all(value.map(encode));
  if(value&&typeof value==='object'){
    const entries=await Promise.all(Object.entries(value).map(async ([k,v])=>[k,await encode(v)]));
    return Object.fromEntries(entries);
  }
  return value;
}
async function decode(value){
  if(value&&value.__miRosaFile===true){
    if(typeof value.data!=='string'||!value.data.startsWith('data:'))throw Error('Archivo inválido');
    const blob=await (await fetch(value.data)).blob();
    return new File([blob],value.name||'archivo',{type:value.type||blob.type});
  }
  if(Array.isArray(value))return Promise.all(value.map(decode));
  if(value&&typeof value==='object')return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k,v])=>[k,await decode(v)])));
  return value;
}
export async function exportArchive(){
  await ready();const stores={};
  for(const name of personal)stores[name]=await getAll(name);
  for(const name of collection)stores[name]=await list(name);
  const backend=getShared();
  if(backend){
    stores.matches=[];
    for(const id of ['chess','ttt','domino','cards']){
      const record=await backend.read('game',id);
      if(record)stores.matches.push({id,game:id,state:record.state});
    }
    for(const id of ['solo-chess','solo-ttt']){
      const record=await backend.read('solo',id);
      if(record)stores.matches.push({id,game:id,state:record.state});
    }
  }else stores.matches=await matches.list();
  return {app:'MI_ROSA_WEB',version:1,exportedAt:new Date().toISOString(),dedication:getDedication(),originalContent:getOriginalContent(),world:await exportWorld(),stores:await encode(stores)};
}
export async function importArchive(archive){
  if(archive?.app!=='MI_ROSA_WEB'||archive.version!==1||!archive.stores)throw Error('Formato desconocido');
  const stores=await decode(archive.stores);
  for(const name of [...personal,...collection,'matches']){
    if(!Array.isArray(stores[name])||stores[name].some(x=>!x||typeof x.id!=='string'))throw Error('Colección inválida');
  }
  await ready();
  for(const name of personal)for(const item of stores[name])await put(name,item);
  for(const name of collection)for(const item of stores[name])await saveItem(name,item);
  for(const item of stores.matches){
    const backend=getShared();
    if(backend){
      const kind=['solo-chess','solo-ttt'].includes(item.game)?'solo':'game';
      if(!['chess','ttt','domino','cards','solo-chess','solo-ttt'].includes(item.game))continue;
      const old=await backend.read(kind,item.game);
      await backend.write(kind,item.game,item.state,old?.revision??null);
    }else await matches.save(item.id,item.game,item.state);
  }
  if(archive.dedication&&['title','text','sign'].every(k=>typeof archive.dedication[k]==='string')){
    await saveDedication(archive.dedication);window.dispatchEvent(new Event('mirosa-dedication'));
  }
  if(archive.originalContent)await saveOriginalContent(archive.originalContent);
  if(archive.world)await importWorld(archive.world);
}
