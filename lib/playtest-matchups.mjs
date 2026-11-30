// Summarize observed matchups without assuming games share identical rules.
export function summarizeMatchups({games,minSamples=20}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(games)||games.length>1000000||!q(minSamples))throw Error("invalid matchups");
 const ids=new Set(),rows=new Map();
 for(const g of games){if(!g||!t(g.id)||ids.has(g.id)||!t(g.a)||!t(g.b)||g.a===g.b||!["a","b","draw"].includes(g.result)||!q(g.turns))throw Error("invalid game");ids.add(g.id);const order=g.a<g.b,[a,b]=order?[g.a,g.b]:[g.b,g.a],k=JSON.stringify([a,b]),row=rows.get(k)??{a,b,wins:0,losses:0,draws:0,turns:0};if(g.result==="draw")row.draws++;else if((g.result==="a")===order)row.wins++;else row.losses++;row.turns+=g.turns;if(!q(row.turns))throw Error("turn count overflow");rows.set(k,row)}
 return [...rows.values()].map(r=>{const n=r.wins+r.losses+r.draws,p=(r.wins+.5*r.draws)/n,decisive=r.wins+r.losses,rate=decisive?r.wins/decisive:null,z=1.95996398454,den=1+z*z/Math.max(1,decisive),center=decisive?(rate+z*z/(2*decisive))/den:null,half=decisive?z*Math.sqrt((rate*(1-rate)+z*z/(4*decisive))/decisive)/den:null;return {...r,games:n,score:p,meanTurns:r.turns/n,decisiveWinRate:rate,decisiveWilson95:decisive?[Math.max(0,center-half),Math.min(1,center+half)]:null,adequate:n>=minSamples}});
}
