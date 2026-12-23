import {config} from './src-shared-config.js';
import {createBackend} from './src-shared-backend.js';
import {setShared} from './src-shared-runtime.js';
function status(text){
  let bar=document.getElementById('sharedStatus');
  if(!bar){bar=document.createElement('div');bar.id='sharedStatus';bar.className='shared-status';document.body.prepend(bar)}
  bar.textContent=text;return bar;
}
function gate(){
  const root=document.createElement('div');root.className='shared-gate';
  root.innerHTML=`<div class="panel shared-login">
    <div class="seal">🌹</div><h2>Entrar a Mi Rosa</h2>
    <p>Escribe el correo de tu cuenta para recibir un enlace de acceso.</p>
    <form><label>Correo <input class="input" type="email" required autocomplete="email"></label>
    <button class="btn">Enviar enlace</button></form>
    <p role="status"></p><button type="button" class="ghost localChoice">Usar solo en este dispositivo</button>
  </div>`;
  document.body.append(root);return root;
}
export async function startShared(){
  if(!config.url||!config.publishableKey||!config.roomId||sessionStorage.getItem('miRosaIsabelLocal')==='1'){
    const bar=status('Modo local · Los cambios se guardan en este dispositivo.');
    if(sessionStorage.getItem('miRosaIsabelLocal')==='1'&&config.url){
      const enter=document.createElement('button');enter.className='ghost';enter.textContent='Volver a la sala';
      enter.onclick=()=>{sessionStorage.removeItem('miRosaIsabelLocal');location.reload()};bar.append(enter);
    }
    return null;
  }
  if(!globalThis.supabase?.createClient){status('No se pudo cargar la conexión compartida.');return null}
  const client=globalThis.supabase.createClient(config.url,config.publishableKey);
  async function membership(){
    const {data:{session},error}=await client.auth.getSession();
    if(error||!session)return null;
    const result=await client.from('mi_rosa_members').select('role')
      .eq('room_id',config.roomId).eq('user_id',session.user.id).maybeSingle();
    if(result.error)throw Error('No se pudo consultar la sala.');
    if(!result.data||!['cat','raccoon'].includes(result.data.role))throw Error('Esta cuenta aún no está asignada a la sala.');
    return result.data.role;
  }
  let role;
  let membershipError='';
  try{role=await membership()}catch(e){membershipError=e.message}
  if(!role){
    const root=gate(),message=root.querySelector('[role=status]'),form=root.querySelector('form');
    const {data:{session}}=await client.auth.getSession();
    if(session){
      message.textContent=(membershipError||'La cuenta aún no está asignada.')+' ID de cuenta · '+session.user.id;
      const change=document.createElement('button');change.type='button';change.className='ghost';change.textContent='Cambiar cuenta';
      change.onclick=async()=>{await client.auth.signOut();location.reload()};form.after(change);
    }
    return new Promise(resolve=>{
      root.querySelector('.localChoice').onclick=()=>{
        sessionStorage.setItem('miRosaIsabelLocal','1');root.remove();status('Modo local · Recarga para volver a entrar en la sala.');resolve(null);
      };
      form.onsubmit=async e=>{
        e.preventDefault();const email=form.querySelector('input').value.trim();
        try{
          const {error}=await client.auth.signInWithOtp({email,options:{
            shouldCreateUser:false,emailRedirectTo:location.origin+location.pathname
          }});
          if(error)throw error;
          message.textContent='Revisa tu correo y abre el enlace en este navegador.';
        }catch{message.textContent='No se pudo enviar el enlace. Comprueba la cuenta y la configuración de la sala.'}
      };
    });
  }
  const backend=createBackend(client,config.roomId,role);
  setShared(backend);
  const bar=status('Sala compartida · Conectando… ');
  const exit=document.createElement('button');exit.className='ghost';exit.textContent='Salir';
  exit.onclick=async()=>{backend.stop();await client.auth.signOut();location.reload()};bar.append(exit);
  backend.start(state=>{
    bar.firstChild.textContent=state==='SUBSCRIBED'?'Sala compartida · '+(role==='cat'?'Gato negro':'Mapache')+' · Canal conectado · '
      :'Sala compartida · Conexión en espera · ';
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)backend.refresh()});
  return backend;
}
