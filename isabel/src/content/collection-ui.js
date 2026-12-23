import {openCollection,list,saveItem,removeItem,validateSongFile} from '../storage/collection.js';
import {STARTER_BOOKS} from './seeds.js';
import {getShared} from '../shared/runtime.js';
const by=id=>document.getElementById(id);
let books=[],songs=[],readerUrl=null,playing=null,ctx=null,oscillators=[],songUrls=[];
let editingBook=null,editingSong=null;
const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
function button(label,fn){const b=document.createElement('button');b.className='ghost';b.textContent=label;b.onclick=fn;return b}
function sortControl(gridId){
  const label=document.createElement('label'),select=document.createElement('select');
  label.textContent='Ordenar por ';select.innerHTML='<option value="recent">Más recientes</option><option value="title">Título</option>';
  label.append(select);by(gridId).before(label);select.onchange=()=>gridId==='booksGrid'?renderBooks():renderSongs();return select;
}
const bookSort=sortControl('booksGrid'),songSort=sortControl('songsGrid');
function ordered(items,sort){return [...items].sort((a,b)=>sort.value==='title'?a.title.localeCompare(b.title,'es'):(b.created||0)-(a.created||0))}
function cancelEdit(formId,fn){
  const form=by(formId),b=button('Cancelar edición',()=>{fn();form.reset();b.hidden=true});
  b.hidden=true;form.append(b);return b;
}
const cancelBook=cancelEdit('bookForm',()=>{editingBook=null;by('bookStatus').textContent='Edición cancelada.'});
const cancelSong=cancelEdit('songForm',()=>{editingSong=null;by('songStatus').textContent='Edición cancelada.'});
function card(title,description){
  const d=document.createElement('article');d.className='parchment collection-card';
  const h=document.createElement('h3'),p=document.createElement('p');h.textContent=title;p.textContent=description;d.append(h,p);return d;
}
function closeReader(){
  by('readerContent').replaceChildren();by('reader').hidden=true;
  if(readerUrl){URL.revokeObjectURL(readerUrl);readerUrl=null}
}
by('readerClose').onclick=closeReader;
async function readBook(b){
  closeReader();by('readerTitle').textContent=b.title;
  const body=by('readerContent');
  if(b.file&&b.file.type==='application/pdf'||b.file&&b.file.name?.toLowerCase().endsWith('.pdf')){
    readerUrl=URL.createObjectURL(b.file);const f=document.createElement('iframe');f.id='readerFrame';f.title=b.title;f.src=readerUrl;body.append(f);
  }else{
    const p=document.createElement('div');p.className='reading-text';p.textContent=b.file?await b.file.text():b.text;body.append(p);
  }
  by('reader').hidden=false;by('reader').scrollIntoView({behavior:'smooth'});
}
function renderBooks(){
  const grid=by('booksGrid');grid.replaceChildren();
  for(const b of ordered([...STARTER_BOOKS,...books],bookSort)){
    const d=card(b.title,b.author||'Libro personal');d.append(button('Leer',()=>readBook(b)));
    if(!b.id.startsWith('b')&&!b.id.startsWith('p')||books.includes(b)){
      if(books.includes(b))d.append(button('Editar',()=>{
        editingBook=b;cancelBook.hidden=false;by('bookTitle').value=b.title;by('bookAuthor').value=b.author||'';by('bookText').value=b.text||'';
        by('bookStatus').textContent='Editando libro. El archivo actual se conserva si no eliges otro.';by('bookTitle').focus();
      }),button('Eliminar',async()=>{
        if(!confirm('¿Eliminar este libro guardado?'))return;
        try{await removeItem('books',b.id);await refresh()}catch{by('bookStatus').textContent='No se pudo eliminar.'}
      }));
    }
    grid.append(d);
  }
}
by('bookForm').onsubmit=async e=>{
  e.preventDefault();const file=by('bookFile').files[0],text=by('bookText').value.trim();
  if(!file&&!text&&!editingBook?.file){by('bookStatus').textContent='Escribe un texto o elige un archivo.';return}
  if(file&&!/\.(pdf|txt)$/i.test(file.name)){by('bookStatus').textContent='Elige un PDF o TXT.';return}
  try{
    await saveItem('books',{id:editingBook?.id||id(),title:by('bookTitle').value.trim(),author:by('bookAuthor').value.trim(),text,file:file||editingBook?.file||null,created:editingBook?.created||Date.now()});
    editingBook=null;cancelBook.hidden=true;by('bookForm').reset();by('bookStatus').textContent='Libro guardado.';await refresh();
  }catch{by('bookStatus').textContent='No se pudo guardar. Revisa el espacio disponible.'}
};
const melodies=[
  {title:'Piano tranquilo del jardín',notes:[60,64,67,72,67,64,62,64,60,64,69,72,69,64,62,60],step:.62},
  {title:'Luz en el rosal',notes:[60,64,67,72,71,67,64,62,60,64,67,69,67,64,62,60]},
  {title:'Paseo de piedra',notes:[57,60,64,60,57,55,57,60,62,65,64,62,60,57,55,57]},
  {title:'Agua de mediodía',notes:[65,69,72,69,67,65,64,62,65,67,69,72,74,72,69,65]}
];
function stop(){
  if(playing){playing.pause();playing=null}
  for(const o of oscillators){try{o.stop()}catch{}}oscillators=[];
  if(ctx){ctx.close().catch(()=>{});ctx=null}
}
function playMelody(notes,step=.48){
  stop();const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio){by('songStatus').textContent='El navegador no ofrece reproducción de audio.';return}
  ctx=new Audio();const master=ctx.createGain();master.gain.value=.1;master.connect(ctx.destination);const start=ctx.currentTime+.08;
  notes.forEach((n,i)=>{
    const t=start+i*step,frequency=440*Math.pow(2,(n-69)/12);
    for(const [harmonic,volume] of [[1,.72],[2,.18],[3,.07]]){
      const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=frequency*harmonic;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+1.35);
      o.connect(g);g.connect(master);o.start(t);o.stop(t+1.4);oscillators.push(o);
    }
  });
}
by('stopMelody').onclick=stop;
by('playCalmPiano').onclick=()=>playMelody(melodies[0].notes,melodies[0].step);
by('stopCalmPiano').onclick=stop;
function renderSongs(){
  if(playing){playing.pause();playing=null}
  for(const url of songUrls)URL.revokeObjectURL(url);songUrls=[];
  const grid=by('songsGrid');grid.replaceChildren();
  for(const m of melodies){const d=card(m.title,m.title==='Piano tranquilo del jardín'?'Melodía original, suave y de volumen bajo. Se reproduce cuando tocas el botón.':'Melodía instrumental original de muestra');d.append(button('▶ Escuchar',()=>playMelody(m.notes,m.step||.48)));grid.append(d)}
  for(const s of ordered(songs,songSort)){
    const d=card(s.title,'Canción guardada');
    if(s.file){const a=document.createElement('audio');a.controls=true;const url=URL.createObjectURL(s.file);songUrls.push(url);a.src=url;a.preload='none';a.onplay=()=>{stop();playing=a};d.append(a)}
    if(s.url){const a=document.createElement('a');a.href=s.url;a.target='_blank';a.rel='noopener';a.textContent='Abrir canción';d.append(a)}
    d.append(button('Editar',()=>{
      editingSong=s;cancelSong.hidden=false;by('songTitle').value=s.title;by('songUrl').value=s.url||'';
      by('songStatus').textContent='Editando canción. El audio actual se conserva si no eliges otro.';by('songTitle').focus();
    }),button('Eliminar',async()=>{
      if(!confirm('¿Eliminar esta canción?'))return;
      try{await removeItem('songs',s.id);await refresh()}catch{by('songStatus').textContent='No se pudo eliminar.'}
    }));grid.append(d);
  }
}
by('songForm').onsubmit=async e=>{
  e.preventDefault();const url=by('songUrl').value.trim(),file=by('songFile').files[0];
  if(!url&&!file&&!editingSong?.file){by('songStatus').textContent='Añade un enlace o audio.';return}
  if(url&&!/^https?:\/\//i.test(url)){by('songStatus').textContent='Usa un enlace web válido.';return}
  const fileError=validateSongFile(file);if(fileError){by('songStatus').textContent=fileError;return}
  try{await saveItem('songs',{id:editingSong?.id||id(),title:by('songTitle').value.trim(),url,file:file||editingSong?.file||null,created:editingSong?.created||Date.now()});
    editingSong=null;cancelSong.hidden=true;by('songForm').reset();by('songStatus').textContent=getShared()?'Canción guardada en la sala.':'Canción guardada en este dispositivo.';await refresh();
  }catch{by('songStatus').textContent='No se pudo guardar la canción.'}
};
by('songFile').onchange=()=>{
  const file=by('songFile').files[0];if(!file)return;
  const fileError=validateSongFile(file);if(fileError){by('songFile').value='';by('songStatus').textContent=fileError;return}
  by('songStatus').textContent=`Audio listo: ${file.name} · ${Math.max(1,Math.round(file.size/1024/1024))} MB. Ahora toca Guardar canción.`;
};
export async function refresh(){[books,songs]=await Promise.all([list('books'),list('songs')]);renderBooks();renderSongs()}
function dataUrl(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
by('collectionExport').onclick=async()=>{
  try{
    const pack=async arr=>Promise.all(arr.map(async x=>({...x,file:x.file?{name:x.file.name||'archivo',data:await dataUrl(x.file)}:null})));
    const blob=new Blob([JSON.stringify({format:'MiRosaCollection1',books:await pack(books),songs:await pack(songs)})],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='mi-rosa-biblioteca.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{by('copyStatus').textContent='No se pudo exportar.'}
};
by('collectionImport').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    const pack=JSON.parse(await f.text());if(pack.format!=='MiRosaCollection1'||!Array.isArray(pack.books)||!Array.isArray(pack.songs))throw Error();
    for(const store of ['books','songs'])for(const item of pack[store]){
      if(typeof item.title!=='string')continue;
      const x={id:id(),title:item.title,author:item.author||'',text:item.text||'',url:/^https?:\/\//i.test(item.url||'')?item.url:''};
      if(item.file?.data?.startsWith('data:')){
        const blob=await (await fetch(item.file.data)).blob();x.file=new File([blob],item.file.name||'archivo',{type:blob.type});
      }
      await saveItem(store,x);
    }
    await refresh();by('copyStatus').textContent='Copia importada.';
  }catch{by('copyStatus').textContent='No se pudo importar la copia completa.'}
  e.target.value='';
};
renderBooks();renderSongs();
openCollection().then(refresh).catch(()=>{by('bookStatus').textContent='El navegador no permite abrir el almacenamiento local.'});

