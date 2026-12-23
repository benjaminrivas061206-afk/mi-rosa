import {exportArchive,importArchive} from './src-storage-backup.js';
const status=document.getElementById('archiveStatus');
document.getElementById('archiveExport').onclick=async()=>{
  try{
    const data=await exportArchive();
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='mi-rosa-completo.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Copia completa descargada.';
  }catch{status.textContent='No se pudo exportar la copia.'}
};
document.getElementById('archiveImport').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    const archive=JSON.parse(await file.text());
    if(!confirm('La importación añadirá datos y reemplazará entradas con el mismo identificador. ¿Continuar?'))return;
    await importArchive(archive);status.textContent='Copia importada. Recarga la página para verla.';
  }catch{status.textContent='No se pudo importar la copia completa.'}
  finally{e.target.value=''}
};
