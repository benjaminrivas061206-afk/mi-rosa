const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export const initialTtt=()=>({cells:Array(9).fill(''),turn:'X',winner:null,done:false});
export function playTtt(state,index){
  if(state.done||!Number.isInteger(index)||index<0||index>8||state.cells[index])return state;
  const cells=state.cells.slice();cells[index]=state.turn;
  const line=lines.find(l=>l.every(i=>cells[i]===state.turn));
  const winner=line?state.turn:null;
  return {cells,turn:state.turn==='X'?'O':'X',winner,done:!!winner||cells.every(Boolean)};
}
