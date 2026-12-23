import {config} from './src-shared-config.js';
let installPrompt=null;
const button=document.getElementById('installApp');
const status=document.getElementById('installStatus');
const nav=document.querySelector('.nav');
const copies=document.createElement('button');copies.textContent='Copias e instalar';
copies.onclick=()=>document.getElementById('copias').scrollIntoView({behavior:'smooth'});nav.append(copies);
const share=document.createElement('button');
share.className='ghost';share.textContent='Copiar enlace público';
const linkField=document.createElement('input');
linkField.className='input';linkField.readOnly=true;linkField.hidden=true;
linkField.setAttribute('aria-label','Enlace público de Mi Rosa');
document.getElementById('installApp').after(share,linkField);
share.onclick=async()=>{
  let address=config.publicUrl?.trim();
  if(!address&&location.protocol==='https:'){
    address=location.origin+location.pathname.replace(/index\.html$/,'');
  }
  try{
    const url=new URL(address);
    if(url.protocol!=='https:'||url.hostname==='localhost'||url.hostname==='127.0.0.1')throw Error();
    linkField.value=url.href;linkField.hidden=false;
    try{await navigator.clipboard.writeText(url.href);status.textContent='Enlace público copiado. Puedes pegarlo en WhatsApp.'}
    catch{linkField.select();status.textContent='Copia la dirección que aparece en el campo.'}
    if(!config.url||!config.roomId)status.textContent+=' La sala compartida aún requiere configuración.';
  }catch{
    status.textContent='Aún no hay una dirección pública configurada. Publica Mi Rosa y vuelve a intentarlo.';
  }
};
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();installPrompt=e;
  status.textContent='Puedes instalar Mi Rosa desde este navegador.';
});
button.onclick=async()=>{
  if(installPrompt){
    await installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;
  }else{
    status.textContent='En iPhone usa Compartir → Añadir a pantalla de inicio en Safari. En Android o computadora busca Instalar aplicación en el menú del navegador.';
  }
};
window.addEventListener('appinstalled',()=>{status.textContent='Mi Rosa está instalada.';installPrompt=null});
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js').catch(()=>{status.textContent='El modo sin conexión requiere HTTPS o localhost.'});
  });
}
