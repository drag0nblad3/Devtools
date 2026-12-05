// Symmetric paired-seed evaluation against an explicit strategy population.
// The game adapter supplies actual outcomes; search cannot see hidden state.
export function evaluateStrategyTournament({strategies,seeds,play,maxGames=100000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(strategies)||strategies.length<2||strategies.length>1000||!Array.isArray(seeds)||!seeds.length||seeds.length>10000||!seeds.every(Number.isSafeInteger)||new Set(seeds).size!==seeds.length||typeof play!=="function"||!q(maxGames))throw Error("invalid tournament");
 const ids=new Set(),scores=new Map(),games=[];
 for(const id of strategies){if(!t(id)||ids.has(id))throw Error("invalid strategy");ids.add(id);scores.set(id,{id,points:0,games:0,wins:0,losses:0,draws:0})}
 const ordered=[...ids].sort();let stopped=false;
 outer:for(let i=0;i<ordered.length;i++)for(let j=i+1;j<ordered.length;j++)for(const seed of seeds){
  if(games.length+2>maxGames){stopped=true;break outer}
  for(const [a,b] of [[ordered[i],ordered[j]],[ordered[j],ordered[i]]]){
   const result=play({a,b,seed});if(!result||!["a","b","draw"].includes(result.result)||!q(result.turns))throw Error("invalid play result");
   games.push({id:JSON.stringify([a,b,seed]),a,b,seed,result:result.result,turns:result.turns});
   const x=scores.get(a),y=scores.get(b);x.games++;y.games++;
   if(result.result==="draw"){x.draws++;y.draws++;x.points+=.5;y.points+=.5}else{const w=result.result==="a"?x:y,l=result.result==="a"?y:x;w.wins++;w.points++;l.losses++}
  }
 }
 const rankings=[...scores.values()].map(x=>({...x,score:x.games?x.points/x.games:null})).sort((a,b)=>(b.score??-1)-(a.score??-1)||(a.id<b.id?-1:1));
 return {status:stopped?"budget":"complete",games,rankings};
}
