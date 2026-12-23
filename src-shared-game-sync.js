import {getShared} from './src-shared-runtime.js';
import {ConflictError} from './src-shared-backend.js';
export function createGameCoordinator(backend,onError=()=>{}){
  const games=new Map();
  const player=backend?.role==='cat'?0:1;
  async function reload(id){
    const game=games.get(id);if(!game)return;
    try{
      let record=await backend.read('game',id);
      if(!record&&game.initial){
        try{await backend.write('game',id,game.initial,null)}catch(e){if(!(e instanceof ConflictError))throw e}
        record=await backend.read('game',id);
      }
      if(record&&record.revision>=game.revision){
        game.revision=record.revision;game.confirmed=structuredClone(record.state);game.apply(record.state);
      }
    }catch(e){onError(e)}
  }
  if(backend)backend.listen(e=>{
    if(e.kind==='*')for(const id of games.keys())void reload(id);
    else if(e.kind==='game')void reload(e.id);
  });
  async function watch(id,initial,apply){
    if(!backend)return;
    const game={revision:0,busy:true,apply,confirmed:null,initial:structuredClone(initial)};games.set(id,game);
    try{
      let record=await backend.read('game',id);
      if(!record){
        try{await backend.write('game',id,initial,null)}catch(e){if(!(e instanceof ConflictError))throw e}
        record=await backend.read('game',id);
      }
      if(record){game.revision=record.revision;game.confirmed=structuredClone(record.state);apply(record.state)}
    }catch(e){onError(e)}finally{game.busy=false}
  }
  function allowed(id,turn){
    if(!backend)return true;
    const game=games.get(id);
    return !!game&&game.revision>0&&!game.busy&&(turn===undefined||turn===player);
  }
  async function publish(id,state,turn){
    if(!backend)return true;
    const game=games.get(id);
    if(!allowed(id,turn)){await reload(id);return false}
    game.busy=true;
    try{
      const revision=await backend.write('game',id,state,game.revision);
      if(revision>=game.revision){
        game.revision=revision;game.confirmed=structuredClone(state);
      }
      return true;
    }catch(e){
      onError(e);if(game.confirmed)game.apply(structuredClone(game.confirmed));
      await reload(id);return false;
    }
    finally{game.busy=false}
  }
  return {watch,allowed,publish,reload};
}
export const gameSync=createGameCoordinator(getShared(),e=>{
  const bar=document.getElementById('sharedStatus');
  if(bar)bar.title=e.message;
  window.dispatchEvent(new CustomEvent('mirosa-error',{detail:e.message}));
});
