import {matches} from './src-storage-matches.js';
import {getShared} from './src-shared-runtime.js';
export function addSaveControls(anchor,game,getState,setState){
  if(getShared())return;
  const group=document.createElement('div');group.className='save-controls';
  const status=document.createElement('span');status.setAttribute('role','status');
  for(const [label,action] of [
    ['Guardar partida',async()=>{await matches.save(game,game,getState());status.textContent='Guardada en este dispositivo.'}],
    ['Recuperar partida',async()=>{
      const saved=await matches.get(game);
      if(!saved){status.textContent='No hay una partida guardada.';return}
      setState(saved.state);status.textContent='Partida recuperada.';
    }]
  ]){
    const b=document.createElement('button');b.className='ghost';b.textContent=label;
    b.onclick=async()=>{try{await action()}catch{status.textContent='No se pudo acceder a la partida local.'}};
    group.append(b);
  }
  group.append(status);anchor.after(group);
}
