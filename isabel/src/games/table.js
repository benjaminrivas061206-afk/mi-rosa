export function shuffle(items,random=Math.random){
  const a=items.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
export const suits=['♠','♥','♦','♣'];
export const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
export const deck=(random=Math.random)=>shuffle(suits.flatMap(s=>ranks.map(r=>r+s)),random);
export const tarot=['El Loco','El Mago','La Sacerdotisa','La Emperatriz','El Emperador','El Hierofante','Los Enamorados','El Carro','La Fuerza','El Ermitaño','La Rueda de la Fortuna','La Justicia','El Colgado','La Muerte','La Templanza','El Diablo','La Torre','La Estrella','La Luna','El Sol','El Juicio','El Mundo'];
export const signs=['Aries','Tauro','Géminis','Cáncer','Leo','Virgo','Libra','Escorpio','Sagitario','Capricornio','Acuario','Piscis'];
export function initialDomino(random=Math.random){
  const tiles=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)tiles.push([a,b]);
  const pool=shuffle(tiles,random);
  return {hands:[pool.splice(0,7),pool.splice(0,7)],stock:pool,chain:[],turn:0,passes:0,done:false,winner:null};
}
export function sides(chain,[a,b]){
  if(!chain.length)return ['right'];
  const left=chain[0][0],right=chain.at(-1)[1],out=[];
  if(a===left||b===left)out.push('left');
  if(a===right||b===right)out.push('right');
  return out;
}
export function playDomino(state,index,side){
  const tile=state.hands[state.turn][index];
  if(state.done||!tile||!sides(state.chain,tile).includes(side))return state;
  const next=structuredClone(state);let [a,b]=tile;
  if(!next.chain.length)next.chain.push([a,b]);
  else if(side==='left'){
    if(b!==next.chain[0][0])[a,b]=[b,a];next.chain.unshift([a,b]);
  }else{
    if(a!==next.chain.at(-1)[1])[a,b]=[b,a];next.chain.push([a,b]);
  }
  next.hands[next.turn].splice(index,1);next.passes=0;
  if(!next.hands[next.turn].length){next.done=true;next.winner=next.turn}
  else next.turn=1-next.turn;
  return next;
}
export function drawOrPass(state){
  if(state.done||state.hands[state.turn].some(t=>sides(state.chain,t).length))return state;
  const next=structuredClone(state);
  if(next.stock.length){next.hands[next.turn].push(next.stock.pop());return next}
  next.passes++;
  if(next.passes>=2){
    const scores=next.hands.map(h=>h.flat().reduce((a,b)=>a+b,0));
    next.done=true;next.winner=scores[0]===scores[1]?null:scores[0]<scores[1]?0:1;
  }else next.turn=1-next.turn;
  return next;
}
