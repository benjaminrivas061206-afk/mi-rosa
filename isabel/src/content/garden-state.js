export const MAX_ROSES=100;
export const ROSES_PER_PAGE=25;

export function createRose(roses,{title,text,icon='🌹'},id=globalThis.crypto?.randomUUID?.()||`rosa-${Date.now()}`){
  if(!Array.isArray(roses))throw new TypeError('La colección de rosas no es válida.');
  if(roses.length>=MAX_ROSES)throw new RangeError('El jardín ya tiene sus 100 rosas.');
  const cleanTitle=String(title||'').trim(),cleanText=String(text||'').trim();
  if(!cleanTitle||cleanTitle.length>80)throw new RangeError('El título debe tener entre 1 y 80 caracteres.');
  if(!cleanText||cleanText.length>2500)throw new RangeError('El texto debe tener entre 1 y 2500 caracteres.');
  const slot=roses.length%ROSES_PER_PAGE;
  const col=slot%5,row=Math.floor(slot/5);
  return [...roses,{id,title:cleanTitle,text:cleanText,icon,x:12+col*19,y:22+row*14}];
}

export function rosePageCount(roses,pageSize=ROSES_PER_PAGE){
  return Math.max(1,Math.ceil(roses.length/pageSize));
}

export function getRosePage(roses,page=0,pageSize=ROSES_PER_PAGE){
  const count=rosePageCount(roses,pageSize),safePage=Math.min(Math.max(0,page),count-1);
  return {page:safePage,count,items:roses.slice(safePage*pageSize,(safePage+1)*pageSize)};
}

function dayNumber(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return NaN;
  return Date.parse(`${value}T00:00:00Z`)/86400000;
}

export function evaluateWillow(input={},today){
  const state={status:'seed',daysAlive:0,lastWatered:null,...input};
  if(!state.lastWatered)return state;
  const gap=dayNumber(today)-dayNumber(state.lastWatered);
  if(gap>1)return {status:'needs-restart',daysAlive:0,lastWatered:null,lastMissedAt:today};
  return {...state,status:'alive'};
}

export function waterWillow(input={},today){
  const state=evaluateWillow(input,today);
  if(state.lastWatered===today)return {...state,wateredToday:true};
  const gap=state.lastWatered?dayNumber(today)-dayNumber(state.lastWatered):Infinity;
  const daysAlive=state.status==='needs-restart'||!state.lastWatered||gap>1?1:state.daysAlive+1;
  return {status:'alive',daysAlive,lastWatered:today,wateredToday:true,lastMissedAt:state.lastMissedAt||null};
}
