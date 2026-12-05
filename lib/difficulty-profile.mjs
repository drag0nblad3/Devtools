// Locate observed difficulty spikes using ordered comparable encounter trials.
// Missing/incomplete samples remain explicit; no inference from encounter cost.
export function analyzeDifficulty({encounters,target=.65,tolerance=.15,minTrials=20}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,u=x=>Number.isFinite(x)&&x>=0&&x<=1,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(encounters)||encounters.length>100000||!u(target)||!u(tolerance)||!q(minTrials)||!minTrials)throw Error("invalid difficulty profile");
 const ids=new Set();let previous=null;
 return encounters.map(e=>{if(!e||!t(e.id)||ids.has(e.id)||!q(e.wins)||!q(e.losses)||!q(e.draws)||!q(e.incomplete??0)||!q(e.wins+e.losses+e.draws))throw Error("invalid encounter results");ids.add(e.id);const n=e.wins+e.losses+e.draws,score=n?(e.wins+.5*e.draws)/n:null,adequate=n>=minTrials&&(e.incomplete??0)===0,delta=adequate&&previous!==null?score-previous:null,status=!adequate?"insufficient":score<target-tolerance?"hard":score>target+tolerance?"easy":"target";previous=adequate?score:null;return {id:e.id,n,score,adequate,status,delta,spike:delta!==null&&delta< -tolerance}});
}
