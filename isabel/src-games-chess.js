export const glyph={K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
export const white=p=>p===p.toUpperCase();
const same=(a,b)=>a&&b&&white(a)===white(b);
const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
export function initial(){return {b:['rnbqkbnr','pppppppp','........','........','........','........','PPPPPPPP','RNBQKBNR'].map(s=>[...s]),turn:true,rights:'KQkq',ep:null}}
export function pseudo(s,r,c,attacks=false){
  const p=s.b[r][c];if(p==='.')return [];
  const w=white(p),kind=p.toUpperCase(),out=[];
  function add(a,b){if(inside(a,b)&&(!s.b[a][b]||s.b[a][b]==='.'||(!same(p,s.b[a][b])&&(attacks||s.b[a][b].toUpperCase()!=='K'))))out.push([a,b])}
  if(kind==='P'){
    const d=w?-1:1;
    if(attacks){for(const dc of [-1,1])if(inside(r+d,c+dc))out.push([r+d,c+dc]);return out}
    if(inside(r+d,c)&&s.b[r+d][c]==='.'){out.push([r+d,c]);if(r===(w?6:1)&&s.b[r+2*d][c]==='.')out.push([r+2*d,c])}
    for(const dc of [-1,1])if(inside(r+d,c+dc)){
      const q=s.b[r+d][c+dc];
      if(q!=='.'&&!same(p,q)&&q.toUpperCase()!=='K'||s.ep&&s.ep[0]===r+d&&s.ep[1]===c+dc)out.push([r+d,c+dc]);
    }return out;
  }
  if(kind==='N'){for(const [a,b] of [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]])add(r+a,c+b);return out}
  const dirs=[];
  if('KQR'.includes(kind))dirs.push([1,0],[-1,0],[0,1],[0,-1]);
  if('KQB'.includes(kind))dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
  for(const [dr,dc] of dirs)for(let n=1;n<=(kind==='K'?1:7);n++){
    const a=r+dr*n,b=c+dc*n;if(!inside(a,b))break;
    add(a,b);if(s.b[a][b]!=='.')break;
  }
  return out;
}
export function attacked(s,r,c,byWhite){
  for(let a=0;a<8;a++)for(let b=0;b<8;b++){
    const p=s.b[a][b];if(p!=='.'&&white(p)===byWhite&&pseudo(s,a,b,true).some(([x,y])=>x===r&&y===c))return true;
  }return false;
}
export function check(s,w){
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(s.b[r][c]===(w?'K':'k'))return attacked(s,r,c,!w);
  return true;
}
export function move(s,r,c,a,b,promotion='Q'){
  const n={b:s.b.map(row=>row.slice()),turn:!s.turn,rights:s.rights,ep:null};
  const p=s.b[r][c],w=white(p),target=s.b[a][b];
  n.b[r][c]='.';n.b[a][b]=p;
  if(p.toUpperCase()==='P'){
    if(Math.abs(r-a)===2)n.ep=[(r+a)/2,c];
    if(c!==b&&target==='.')n.b[r][b]='.';
    if(a===0||a===7)n.b[a][b]=w?promotion:promotion.toLowerCase();
  }
  if(p.toUpperCase()==='K'){
    n.rights=n.rights.replace(w?'K':'k','').replace(w?'Q':'q','');
    if(Math.abs(b-c)===2){const rook=b>c?7:0,dest=b>c?5:3;n.b[r][dest]=n.b[r][rook];n.b[r][rook]='.'}
  }
  for(const [rr,cc,flag] of [[7,0,'Q'],[7,7,'K'],[0,0,'q'],[0,7,'k']]){
    if(r===rr&&c===cc&&p.toUpperCase()==='R'||a===rr&&b===cc&&target.toUpperCase()==='R')n.rights=n.rights.replace(flag,'');
  }
  return n;
}
export function legal(s,r,c){
  const p=s.b[r][c];if(p==='.'||white(p)!==s.turn)return [];
  const moves=pseudo(s,r,c);
  if(p.toUpperCase()==='K'&&c===4&&r===(s.turn?7:0)&&!check(s,s.turn)){
    for(const [flag,rook,path,pass,dest] of s.turn?[['K',7,[5,6],5,6],['Q',0,[1,2,3],3,2]]:[['k',7,[5,6],5,6],['q',0,[1,2,3],3,2]]){
      if(s.rights.includes(flag)&&s.b[r][rook]===(s.turn?'R':'r')&&path.every(x=>s.b[r][x]==='.')&&!attacked(s,r,pass,!s.turn)&&!attacked(s,r,dest,!s.turn))moves.push([r,dest]);
    }
  }
  return moves.filter(([a,b])=>!check(move(s,r,c,a,b),s.turn));
}
export function result(s){
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(legal(s,r,c).length)return check(s,s.turn)?' jaque':'';
  return check(s,s.turn)?'Jaque mate':'Tablas por ahogado';
}

