import {getShared} from '../shared/runtime.js';
export const MAX_SONG_BYTES=50*1024*1024;
export function validateSongFile(file){
  if(!file)return '';
  if(file.size>MAX_SONG_BYTES)return 'El audio supera 50 MB. Elige un archivo más pequeño para guardarlo de forma fiable.';
  if(file.type?.startsWith('audio/')||/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)$/i.test(file.name||''))return '';
  return 'Elige un archivo MP3, M4A, AAC, WAV, OGG, OPUS o FLAC.';
}
export let database;
export function openCollection(){
  if(getShared())return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open('MiRosaIsabelLocalCollection',1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('books',{keyPath:'id'});r.result.createObjectStore('songs',{keyPath:'id'})};
    r.onsuccess=()=>{database=r.result;resolve()};r.onerror=()=>reject(r.error);
  });
}
export function dbAction(store,mode,action){
  return new Promise((resolve,reject)=>{
    if(!database){reject(Error('Almacenamiento no disponible'));return}
    const tx=database.transaction(store,mode),r=action(tx.objectStore(store));let value;
    r.onsuccess=()=>{value=r.result};tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
}
export const list=store=>getShared()?getShared().list(store):dbAction(store,'readonly',s=>s.getAll());
export const saveItem=(store,item)=>getShared()?getShared().put(store,item):dbAction(store,'readwrite',s=>s.put(item));
export const removeItem=(store,id)=>getShared()?getShared().remove(store,id):dbAction(store,'readwrite',s=>s.delete(id));
