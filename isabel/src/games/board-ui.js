import {glyph,white,initial,legal,move,result} from './chess.js';
import {initialTtt,playTtt} from './tictactoe.js';
import {addSaveControls} from './save-controls.js';
import {gameSync} from '../shared/game-sync.js';
import {getShared} from '../shared/runtime.js';
const el=id=>document.getElementById(id);
let chess=initial(),selected=null,history=[];
function chessRender(){
  const board=el('chessBoard');board.replaceChildren();
  const options=selected?legal(chess,...selected):[];
  const state=result(chess);
  el('chessStatus').textContent=['Jaque mate','Tablas por ahogado'].includes(state)?state:(chess.turn?'Blancas':'Negras')+' · turno'+state;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const b=document.createElement('button'),p=chess.b[r][c];
    b.className=(r+c)%2?'brown':'cream';
    if(selected&&selected[0]===r&&selected[1]===c)b.classList.add('chosen');
    if(options.some(([a,d])=>a===r&&d===c))b.classList.add('possible');
    b.textContent=glyph[p]||'';b.setAttribute('aria-label','abcdefgh'[c]+(8-r)+' '+(glyph[p]||'vacía'));
    b.onclick=()=>{
      if(['Jaque mate','Tablas por ahogado'].includes(result(chess)))return;
      if(selected&&options.some(([a,d])=>a===r&&d===c)){
        const player=chess.turn?0:1;if(!gameSync.allowed('chess',player))return;
        let promotion='Q';
        if(chess.b[selected[0]][selected[1]].toUpperCase()==='P'&&(r===0||r===7)){
          const choice=prompt('Promoción: Q dama, R torre, B alfil, N caballo','Q')?.toUpperCase();
          if(!choice||!['Q','R','B','N'].includes(choice))return;promotion=choice;
        }
        history.push(chess);chess=move(chess,...selected,r,c,promotion);selected=null;
        void gameSync.publish('chess',chess,player);
      }else selected=p!=='.'&&white(p)===chess.turn?[r,c]:null;
      chessRender();
    };board.append(b);
  }
}
el('chessReset').onclick=()=>{if(!gameSync.allowed('chess')||getShared()&&!confirm('¿Iniciar una partida nueva para ambos?'))return;chess=initial();selected=null;history=[];chessRender();void gameSync.publish('chess',chess)};
el('chessUndo').onclick=()=>{if(history.length){chess=history.pop();selected=null;chessRender()}};
if(getShared())el('chessUndo').hidden=true;

let ttt=initialTtt();
function tttRender(){
  const board=el('tttBoard');board.replaceChildren();
  el('tttStatus').textContent=ttt.winner?'Gana '+ttt.winner:ttt.done?'Empate':'Turno de '+ttt.turn;
  ttt.cells.forEach((v,i)=>{
    const b=document.createElement('button');b.textContent=v;b.setAttribute('aria-label','Casilla '+(i+1));b.disabled=!!v||ttt.done;
    b.onclick=()=>{
      const player=ttt.turn==='X'?0:1;if(!gameSync.allowed('ttt',player))return;
      ttt=playTtt(ttt,i);tttRender();void gameSync.publish('ttt',ttt,player);
    };board.append(b);
  });
}
el('tttReset').onclick=()=>{if(!gameSync.allowed('ttt')||getShared()&&!confirm('¿Iniciar una partida nueva para ambos?'))return;ttt=initialTtt();tttRender();void gameSync.publish('ttt',ttt)};
addSaveControls(el('chessUndo'),'chess',()=>chess,s=>{chess=s;selected=null;history=[];chessRender()});
addSaveControls(el('tttReset'),'ttt',()=>ttt,s=>{ttt=s;tttRender()});
void gameSync.watch('chess',chess,s=>{chess=s;selected=null;history=[];chessRender()});
void gameSync.watch('ttt',ttt,s=>{ttt=s;tttRender()});
const nav=document.querySelector('.nav');
for(const [label,id] of [['Ajedrez y X/O','juegos-extra']]){
  const b=document.createElement('button');b.textContent=label;b.onclick=()=>el(id).scrollIntoView({behavior:'smooth'});nav.append(b);
}
chessRender();tttRender();

chessRender();tttRender();
