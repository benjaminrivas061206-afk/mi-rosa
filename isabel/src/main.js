import './install.js';
import {startShared} from './shared/entry.js';
const backend=await startShared();
window.addEventListener('mirosa-error',e=>{
  const toast=document.getElementById('toast');
  toast.textContent=e.detail||'No se pudo actualizar la sala.';
  toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),3500);
});
const dedication=await import('./content/dedication.js');
const original=await import('./content/original-content.js');
await original.loadOriginalContent().catch(e=>window.dispatchEvent(new CustomEvent('mirosa-error',{detail:e.message})));
await dedication.initDedication().catch(e=>window.dispatchEvent(new CustomEvent('mirosa-error',{detail:e.message})));
const content=await import('./content/ui.js');
await import('./games/garden-ui.js');
await import('./content/world-builder.js');
await import('./shared/petals.js');
await import('./games/board-ui.js');
const collection=await import('./content/collection-ui.js');
await import('./games/table-ui.js');
await import('./content/backup-ui.js');
await import('./shared/pets.js');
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
        if(kinds.has('*')||kinds.has('memories'))await content.renderMemories();
        if(kinds.has('*')||kinds.has('rules')||kinds.has('aiMemories'))await content.renderAi();
        if(kinds.has('*')||kinds.has('books')||kinds.has('songs'))await collection.refresh();
      }catch(err){window.dispatchEvent(new CustomEvent('mirosa-error',{detail:err.message}))}
    },200);
  });
  backend.refresh();
}

await import('./games/solo.js');
