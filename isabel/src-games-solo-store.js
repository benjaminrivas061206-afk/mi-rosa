// El mismo contrato permite guardar en el dispositivo o en el repositorio de la sala.
export function createSoloStore(local,backend=null){
  const revisions=new Map();
  return {
    async load(id){
      if(backend){
        const record=await backend.read('solo',id);
        revisions.set(id,record?.revision??null);return record?.state??null;
      }
      return (await local.get(id))?.state??null;
    },
    async save(id,state){
      const snapshot=structuredClone(state);
      if(backend){
        if(!revisions.has(id))throw Error('Carga la partida antes de guardarla.');
        const revision=await backend.write('solo',id,snapshot,revisions.get(id));
        revisions.set(id,revision);
      }else await local.save(id,id,snapshot);
    },
    remote:!!backend
  };
}
