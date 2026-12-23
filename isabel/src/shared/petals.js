const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
if(!reduceMotion){
  const layer=document.createElement('div');layer.className='petal-rain';layer.setAttribute('aria-hidden','true');document.body.append(layer);
  const symbols=['✿','❀','✽'];let active=0;
  const drop=()=>{
    if(document.hidden||active>=7)return;
    const petal=document.createElement('span');petal.className='falling-petal';petal.textContent=symbols[Math.floor(Math.random()*symbols.length)];
    petal.style.left=(Math.random()*100)+'%';petal.style.setProperty('--fall-duration',(5+Math.random()*4)+'s');
    petal.style.setProperty('--fall-drift',((Math.random()-.5)*150)+'px');petal.style.setProperty('--fall-spin',((Math.random()>.5?1:-1)*(180+Math.random()*420))+'deg');
    petal.style.fontSize=(12+Math.random()*12)+'px';layer.append(petal);active++;
    petal.addEventListener('animationend',()=>{petal.remove();active--},{once:true});
  };
  const timer=setInterval(drop,1550);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
}
