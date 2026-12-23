// Contrato local para sustituir por un repositorio remoto en una futura versión.
export function createMatchRepository(){
  let connection;
  function open(){
    if(!connection)connection=new Promise((resolve,reject)=>{
      const r=indexedDB.open('MiRosaCompartidaLocalMatches',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('matches',{keyPath:'id'});
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });
    return connection;
  }
  async function operation(mode,action){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('matches',mode),r=action(tx.objectStore('matches'));let value;
      r.onsuccess=()=>{value=r.result};
      tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
  }
  return {
    list:()=>operation('readonly',s=>s.getAll()),
    get:id=>operation('readonly',s=>s.get(id)),
    save:(id,game,state)=>operation('readwrite',s=>s.put({id,game,state,updatedAt:new Date().toISOString(),version:1})),
    remove:id=>operation('readwrite',s=>s.delete(id))
  };
}
export const matches=createMatchRepository();
