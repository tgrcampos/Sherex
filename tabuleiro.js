export function tabuleiro(tipo){
 const n=tipo==='velha'?3:5,goal=n===3?3:4;
 const cells=Array(n*n).fill(0);
 let turn=1,end=false,win=[],last=-1;
 function target(k){
  if(!Number.isInteger(k)||k<0||k>=cells.length||end)return -1;
  if(n===3)return cells[k]?-1:k;
  for(let i=n*(n-1)+k%n;i>=0;i-=n)if(!cells[i])return i;
  return -1;
 }
 function line(pos,p){
  const row=Math.floor(pos/n),col=pos%n;
  for(const [x,y] of [[1,0],[0,1],[1,1],[1,-1]]){
   const seq=[pos];
   for(const sign of [-1,1]){
    for(let step=1;step<n;step++){
     const a=col+step*sign*x,b=row+step*sign*y;
     if(a<0||a>=n||b<0||b>=n||cells[b*n+a]!==p)break;
     seq.push(b*n+a);
    }
   }
   if(seq.length>=goal)return seq;
  }
  return [];
 }
 function play(k){
  const pos=target(k);
  if(pos<0)return false;
  last=pos;cells[pos]=turn;win=line(pos,turn);
  end=win.length>0||!cells.includes(0);
  if(!end)turn=3-turn;
  return true;
 }
 function suggest(hard=false){
  const legal=[...new Set(cells.map((_,i)=>target(i)))].filter(x=>x>=0);
  for(const p of [turn,3-turn]){
   const found=legal.find(x=>line(x,p).length);
   if(found!==undefined)return found;
  }
  if(hard&&n===3){
   const cache=new Map();
   const search=(p,depth)=>{
    const key=cells.join('');
    if(cache.has(key))return cache.get(key);
    let best=-100;
    for(let i=0;i<9;i++)if(!cells[i]){
     cells[i]=p;
     const value=line(i,p).length?10-depth:-search(3-p,depth+1);
     cells[i]=0;
     best=Math.max(best,value);
    }
    if(best===-100)best=0;
    cache.set(key,best);
    return best;
   };
   return legal.map(pos=>{
    cells[pos]=turn;const score=-search(3-turn,1);cells[pos]=0;
    return {pos,score};
   }).sort((a,b)=>b.score-a.score)[0]?.pos;
  }
  function score(i){
   const center=(n-1)/2;
   let bonus=0;
   if(hard&&n===5){
    cells[i]=turn;
    for(let k=0;k<n;k++){
     const spot=target(k);if(spot<0)continue;
     if(line(spot,3-turn).length)bonus-=100;
     if(line(spot,turn).length)bonus+=4;
    }
    cells[i]=0;
   }
   return bonus+Math.random()+n-Math.abs(i%n-center)-Math.abs(Math.floor(i/n)-center)*.3;
  }
  return legal.map(i=>[i,score(i)]).sort((a,b)=>b[1]-a[1])[0]?.[0];
 }
 return {cells,n,goal,play,target,suggest,get turn(){return turn},get end(){return end},get win(){return win},get last(){return last}};
}
