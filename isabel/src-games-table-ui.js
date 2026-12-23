import {deck,shuffle,tarot,signs,initialDomino,sides,playDomino,drawOrPass} from './src-games-table.js';
import {addSaveControls} from './src-games-save-controls.js';
import {gameSync} from './src-shared-game-sync.js';
import {getShared} from './src-shared-runtime.js';
const by=id=>document.getElementById(id);
function tile(label,cls='game-tile'){
  const e=document.createElement('span');e.className=cls;e.textContent=label;return e;
}
let cards=deck();
function renderCards(){
  for(const [key,start] of [['handOne',0],['handTwo',5]])
    by(key).replaceChildren(...cards.slice(start,start+5).map(c=>tile(c)));
  by('cardStatus').textContent='Diez cartas repartidas. Pulsa Repartir para una nueva mano.';
}
by('dealCards').onclick=()=>{
  if(!gameSync.allowed('cards')||getShared()&&!confirm('¿Repartir cartas nuevas para ambos?'))return;
  cards=deck();renderCards();void gameSync.publish('cards',cards);
};
let domino=initialDomino();
function render(){
  by('domStatus').textContent=domino.done
    ?domino.winner===null?'Empate':'Gana la persona '+(domino.winner+1)
    :'Turno de persona '+(domino.turn+1)+' · Reserva: '+domino.stock.length;
  by('domBoard').replaceChildren(...domino.chain.map(([a,b])=>tile(a+' | '+b)));
  const hand=by('domHand');hand.replaceChildren();
  by('domDraw').disabled=domino.done||domino.hands[domino.turn].some(t=>sides(domino.chain,t).length);
  if(domino.done)return;
  domino.hands[domino.turn].forEach((d,i)=>{
    const b=document.createElement('button');b.textContent=d.join(' | ');
    const options=sides(domino.chain,d);b.disabled=!options.length;
    b.onclick=()=>{
      const player=domino.turn;if(!gameSync.allowed('domino',player))return;
      let side=options[0];
      if(options.length===2){
        side=confirm('¿Colocar a la izquierda? Aceptar: izquierda. Cancelar: derecha.')?'left':'right';
      }
      domino=playDomino(domino,i,side);render();void gameSync.publish('domino',domino,player);
    };hand.append(b);
  });
}
by('domReset').onclick=()=>{if(!gameSync.allowed('domino')||getShared()&&!confirm('¿Iniciar dominó nuevo para ambos?'))return;domino=initialDomino();render();void gameSync.publish('domino',domino)};
by('domDraw').onclick=()=>{const player=domino.turn;if(!gameSync.allowed('domino',player))return;const next=drawOrPass(domino);if(next===domino)return;domino=next;render();void gameSync.publish('domino',domino,player)};
addSaveControls(by('domHand'),'domino',()=>domino,s=>{domino=s;render()});
by('tarotDraw').onclick=()=>{
  const cards=shuffle([...tarot.map(x=>'Tarot · '+x),...signs.map(x=>'Signo · '+x)]);
  by('tarotCards').replaceChildren(...cards.slice(0,3).map(x=>tile(x,'draw-card')));
};
render();renderCards();
void gameSync.watch('domino',domino,s=>{domino=s;render()});
void gameSync.watch('cards',cards,s=>{cards=s;renderCards()});
const nav=document.querySelector('.nav');
for(const [label,id] of [['Libros y poemas','biblioteca-extra'],['Canciones','canciones-extra'],['Naipes y tarot','mesa-extra']]){
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>by(id).scrollIntoView({behavior:'smooth'});nav.append(b);
}
