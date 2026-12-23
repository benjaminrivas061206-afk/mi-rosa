import './src-install.js';
import {startShared} from './src-shared-entry.js';
const backend=await startShared();
window.addEventListener('mirosa-error',e=>{
  const toast=document.getElementById('toast');
  toast.textContent=e.detail||'No se pudo actualizar la sala.';
  toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),3500);
});
const dedication=await import('./src-content-dedication.js');
const original=await import('./src-content-original-content.js');
await original.loadOriginalContent().catch(e=>window.dispatchEvent(new CustomEvent('mirosa-error',{detail:e.message})));
await dedication.initDedication().catch(e=>window.dispatchEvent(new CustomEvent('mirosa-error',{detail:e.message})));
const content=await import('./src-content-ui.js');
await import('./src-games-garden-ui.js');
await import('./src-games-board-ui.js');
const collection=await import('./src-content-collection-ui.js');
const messages=await import('./src-content-messages.js');
await import('./src-games-table-ui.js');
await import('./src-content-backup-ui.js');
await import('./src-shared-pets.js');
if(backend){
  let timer;
  const pending=new Set();
  backend.listen(e=>{
    if(e.kind==='settings'||e.kind==='*')void original.loadOriginalContent().then(()=>{
      content.renderRoses();content.renderLetter();
    }).catch(e=>window.dispatchEvent(new CustomEvent('mirosa-error',{detail:e.message})));
    if(e.kind==='settings'||e.kind==='*')void dedication.initDedication();
    if(!['*','memories','rules','aiMemories','books','songs'].includes(e.kind))return;
    pending.add(e.kind);clearTimeout(timer);
    timer=setTimeout(async()=>{
      const kinds=new Set(pending);pending.clear();
      try{
        if(kinds.has('*')||kinds.has('memories')){await content.renderMemories();await messages.renderMessages()}
        if(kinds.has('*')||kinds.has('rules')||kinds.has('aiMemories'))await content.renderAi();
        if(kinds.has('*')||kinds.has('books')||kinds.has('songs'))await collection.refresh();
      }catch(err){window.dispatchEvent(new CustomEvent('mirosa-error',{detail:err.message}))}
    },200);
  });
  backend.refresh();
}

await import('./src-games-solo.js');
