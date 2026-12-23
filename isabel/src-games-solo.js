import {glyph,white,initial,legal,move,result} from './src-games-chess.js';
import {initialTtt,playTtt} from './src-games-tictactoe.js';
import {chooseChessMove,chooseTttMove} from './src-games-solo-engine.js';
import {createSoloStore} from './src-games-solo-store.js';
import {matches} from './src-storage-matches.js';
import {getShared} from './src-shared-runtime.js';

const el=id=>document.getElementById(id);
const backend=getShared(),store=createSoloStore(matches,backend);
const ended=s=>['Jaque mate','Tablas por ahogado'].includes(result(s));
const validChess=s=>s&&typeof s.turn==='boolean'&&typeof s.rights==='string'&&
  Array.isArray(s.b)&&s.b.length===8&&s.b.every(r=>Array.isArray(r)&&r.length===8&&r.every(p=>typeof p==='string'&&/^[.KQRBNPkqrbnp]$/.test(p)));
const validTtt=s=>s&&Array.isArray(s.cells)&&s.cells.length===9&&
  s.cells.every(x=>['','X','O'].includes(x))&&['X','O'].includes(s.turn)&&typeof s.done==='boolean';

function session({id,initialState,valid,render,reply,resetButton}){
  const reset=el(resetButton),group=document.createElement('div');
  group.className='save-controls';
  const status=document.createElement('span');status.setAttribute('role','status');
  const save=document.createElement('button'),restore=document.createElement('button');
  for(const b of [save,restore]){b.type='button';b.className='ghost'}
  save.textContent='Guardar ahora';restore.textContent='Recuperar partida';
  group.append(save,restore,status);reset.after(group);
  let state=initialState(),busy=true,generation=0,ready=false;
  const draw=()=>{reset.disabled=busy||!ready;save.disabled=busy||!ready;restore.disabled=busy;render(state,busy||!ready)};
  const location=()=>backend?'en la sala':'en este dispositivo';
  async function load(){
    if(busy&&ready)return;
    busy=true;generation++;draw();
    try{
      const saved=await store.load(id);
      if(saved&&!valid(saved))throw Error('La partida guardada no es válida.');
      state=saved||initialState();ready=true;
      status.textContent=saved?'Partida recuperada '+location()+'.':'Partida nueva.';
    }catch(e){ready=false;status.textContent='No se pudo recuperar la partida. Intenta de nuevo.'}
    finally{busy=false;draw()}
    if(ready)schedule();
  }
  async function change(next){
    if(busy||!ready)return;
    generation++;busy=true;state=next;draw();
    try{await store.save(id,state);status.textContent='Guardada '+location()+'.'}
    catch(e){
      ready=false;status.textContent='No se pudo guardar. Recupera la partida para continuar.';
    }finally{busy=false;draw()}
    if(ready)schedule();
  }
  function schedule(){
    const current=generation;
    // reply devuelve null cuando es el turno de Isabel o terminó la partida.
    if(!reply||!state)return;
    setTimeout(()=>{
      if(current!==generation||busy||!ready)return;
      const next=reply(state);if(next)void change(next);
    },350);
  }
  reset.onclick=()=>void change(initialState());
  save.onclick=()=>void change(structuredClone(state));
  restore.onclick=()=>void load();
  backend?.listen(e=>{if((e.kind==='solo'&&e.id===id||e.kind==='*')&&!busy)void load()});
  return {start:load,change,get state(){return state},get blocked(){return busy||!ready}};
}

let selected=null,chessSession,tttSession;
function drawChess(s,blocked){
  const board=el('soloChess');board.replaceChildren();
  const status=result(s),finished=['Jaque mate','Tablas por ahogado'].includes(status),opts=selected&&!blocked?legal(s,...selected):[];
  el('soloChessStatus').textContent=ended(s)?status:
    (s.turn?'Tu turno · blancas':'Gato guardián · negras')+(status===' jaque'?' · jaque':'');
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const b=document.createElement('button'),p=s.b[r][c];b.className=(r+c)%2?'brown':'cream';
    b.textContent=glyph[p]||'';b.setAttribute('aria-label','abcdefgh'[c]+(8-r)+' '+(glyph[p]||'vacía'));
    b.disabled=blocked||!s.turn||finished;
    if(selected&&selected[0]===r&&selected[1]===c)b.classList.add('chosen');
    if(opts.some(([a,d])=>a===r&&d===c))b.classList.add('possible');
    b.onclick=()=>{
      if(chessSession.blocked||!s.turn)return;
      if(selected&&opts.some(([a,d])=>a===r&&d===c)){
        const next=move(s,...selected,r,c);selected=null;void chessSession.change(next);
      }else{selected=p!=='.'&&white(p)?[r,c]:null;drawChess(s,false)}
    };board.append(b);
  }
}
function drawTtt(s,blocked){
  const board=el('soloTtt');board.replaceChildren();
  el('soloTttStatus').textContent=s.done?(s.winner?'Gana '+s.winner:'Empate'):(s.turn==='X'?'Tu turno · X':'Mapache · O');
  s.cells.forEach((v,i)=>{
    const b=document.createElement('button');b.textContent=v;
    b.disabled=blocked||!!v||s.done||s.turn!=='X';b.setAttribute('aria-label','Casilla '+(i+1));
    b.onclick=()=>{if(!tttSession.blocked&&s.turn==='X'&&!s.done)void tttSession.change(playTtt(s,i))};
    board.append(b);
  });
}
chessSession=session({
  id:'solo-chess',initialState:initial,valid:validChess,resetButton:'soloChessReset',
  render:(s,b)=>{if(b)selected=null;drawChess(s,b)},
  reply:s=>{if(s.turn||ended(s))return null;const m=chooseChessMove(s);return m?move(s,...m):null}
});
tttSession=session({
  id:'solo-ttt',initialState:initialTtt,valid:validTtt,resetButton:'soloTttReset',
  render:drawTtt,reply:s=>{if(s.done||s.turn!=='O')return null;const i=chooseTttMove(s);return i===null?null:playTtt(s,i)}
});
void chessSession.start();void tttSession.start();
