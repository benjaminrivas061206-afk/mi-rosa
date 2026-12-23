import {white,legal} from './src-games-chess.js';
import {playTtt} from './src-games-tictactoe.js';

export function chessChoices(state,color){
  const moves=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const piece=state.b[r][c];
    if(piece==='.'||white(piece)!==color)continue;
    for(const [a,b] of legal(state,r,c))moves.push([r,c,a,b]);
  }
  return moves;
}
export function chooseChessMove(state,random=Math.random){
  const moves=chessChoices(state,state.turn);if(!moves.length)return null;
  const values={P:1,N:3,B:3,R:5,Q:9,K:0};
  const score=m=>values[state.b[m[2]][m[3]].toUpperCase()]||0;
  const best=Math.max(...moves.map(score)),options=moves.filter(m=>score(m)===best);
  return options[Math.min(options.length-1,Math.floor(random()*options.length))];
}
function evaluate(state,depth){
  if(state.done)return state.winner==='O'?10-depth:state.winner==='X'?depth-10:0;
  const scores=state.cells.flatMap((v,i)=>v?[]:[evaluate(playTtt(state,i),depth+1)]);
  return state.turn==='O'?Math.max(...scores):Math.min(...scores);
}
export function chooseTttMove(state){
  if(state.done)return null;
  const options=state.cells.flatMap((v,i)=>v?[]:[[i,evaluate(playTtt(state,i),0)]]);
  options.sort((a,b)=>b[1]-a[1]);return options[0]?.[0]??null;
}
