import {glyph,white,initial,legal,move,result} from './src-games-chess.js';
import {initialTtt,playTtt} from './src-games-tictactoe.js';
import {db,openDB,put} from './src-storage-memories.js';
import {renderMemories,toast} from './src-content-ui.js';
import {addSaveControls} from './src-games-save-controls.js';
import {gameSync} from './src-shared-game-sync.js';
import {getShared} from './src-shared-runtime.js';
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
const notes=[
  ['Una tarde de jardín','Hoy dejo aquí una rosa para recordar que los días tranquilos también tienen su encanto.','rosal'],
  ['La próxima película','Queda pendiente elegir una película y preparar algo rico para acompañarla.','sendero'],
  ['Una canción para el camino','Guarda aquí el título de esa canción que te gustaría escuchar durante un paseo.','biblioteca'],
  ['Un desayuno sin prisa','Una mesa sencilla, café y tiempo para conversar. Una idea para algún día.','fuente'],
  ['Carta desde la biblioteca','Me gustaría que este rincón se llenara de historias escritas por ambos. Cada página puede empezar con una frase.','biblioteca'],
  ['Un paseo pendiente','Podemos elegir un camino nuevo, descubrir sus detalles y guardar una fotografía del recorrido.','sendero'],
  ['La rosa de hoy','Un pequeño mensaje para desearte un día amable y un momento para hacer algo que disfrutes.','rosal'],
  ['Una partida en el castillo','Cuando tengamos un rato libre, podemos jugar ajedrez o tres en raya y dejar el resultado en el diario.','fuente']
];
for(const [title,text,place] of notes){
  const card=document.createElement('div');card.className='parchment extra-note';
  const h=document.createElement('h3'),p=document.createElement('p'),b=document.createElement('button');
  h.textContent=title;p.textContent=text;b.className='btn small';b.textContent='Guardar en recuerdos';
  b.onclick=async()=>{
    try{
      if(!db)await openDB();
      await put('memories',{id:crypto.randomUUID(),title,text,place,emoji:'✉️',date:'Nota de ejemplo',createdAt:Date.now()});
      await renderMemories();toast('Nota guardada en recuerdos.');
    }catch{toast('No se pudo guardar en este navegador.')}
  };
  card.append(h,p,b);el('extraNotes').append(card);
}
const nav=document.querySelector('.nav');
for(const [label,id] of [['Mensajes','mensajes-extra'],['Ajedrez y X/O','juegos-extra']]){
  const b=document.createElement('button');b.textContent=label;b.onclick=()=>el(id).scrollIntoView({behavior:'smooth'});nav.append(b);
}
chessRender();tttRender();

chessRender();tttRender();
