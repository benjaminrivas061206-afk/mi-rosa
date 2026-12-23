import {getShared} from './src-shared-runtime.js';
export let db;
export function openDB(){if(getShared())return Promise.resolve();return new Promise((resolve,reject)=>{const req=indexedDB.open('MiRosaCompartidaLocalMemories',1);req.onupgradeneeded=()=>{const d=req.result;for(const name of ['memories','rules','aiMemories'])if(!d.objectStoreNames.contains(name))d.createObjectStore(name,{keyPath:'id'});};req.onsuccess=()=>{db=req.result;resolve(db)};req.onerror=()=>reject(req.error)})}
function store(name,mode='readonly'){return db.transaction(name,mode).objectStore(name)}
export function getAll(name){if(getShared())return getShared().list(name);return new Promise((res,rej)=>{const r=store(name).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
export function put(name,item){if(getShared())return getShared().put(name,item);return new Promise((res,rej)=>{const r=store(name,'readwrite').put(item);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
export function del(name,id){if(getShared())return getShared().remove(name,id);return new Promise((res,rej)=>{const r=store(name,'readwrite').delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
