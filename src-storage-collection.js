import {getShared} from './src-shared-runtime.js';
export let database;
export function openCollection(){
  if(getShared())return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open('MiRosaCompartidaLocalCollection',1);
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
