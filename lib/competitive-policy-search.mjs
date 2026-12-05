// Alternating best responses from explicit policy pools. Retain an archive
// of opponents to reduce cycling; final selection excludes holdout seeds.
export function searchCompetitivePolicies({attackers,defenders,initialAttacker,initialDefender,trainSeeds,holdoutSeeds,evaluate,rounds=8,maxTrials=100000}){
 const t=x=>typeof x==="string"&&x.length>0,ids=a=>Array.isArray(a)&&a.length>0&&a.length<=1000&&a.every(t)&&new Set(a).size===a.length,ss=a=>Array.isArray(a)&&a.length>0&&a.length<=10000&&a.every(Number.isSafeInteger)&&new Set(a).size===a.length;
 if(!ids(attackers)||!ids(defenders)||!attackers.includes(initialAttacker)||!defenders.includes(initialDefender)||!ss(trainSeeds)||!ss(holdoutSeeds)||typeof evaluate!=="function"||!Number.isSafeInteger(rounds)||rounds<1||rounds>1000||!Number.isSafeInteger(maxTrials)||maxTrials<0)throw Error("invalid competition");
 const train=new Set(trainSeeds);if(holdoutSeeds.some(s=>train.has(s)))throw Error("overlapping seeds");
 const aa=new Set([initialAttacker]),dd=new Set([initialDefender]),cache=new Map(),history=[];let trials=0,stop=false;
 function measure(a,d,seeds,cached){const key=JSON.stringify([a,d]);if(cached&&cache.has(key))return cache.get(key);if(trials+seeds.length>maxTrials)return null;let mean=0,n=0;for(const seed of seeds){const v=evaluate({attacker:a,defender:d,seed});if(!Number.isFinite(v)||v<0||v>1)throw Error("invalid score");mean+=(v-mean)/++n;trials++}if(cached)cache.set(key,mean);return mean}
 function choose(pool,archive,attack){let best=null;for(const id of [...pool].sort()){let worst=1,mean=0;for(const op of archive){const v=measure(attack?id:op,attack?op:id,trainSeeds,true);if(v===null)return null;const own=attack?v:1-v;worst=Math.min(worst,own);mean+=own/archive.size}if(!best||worst>best.worst||worst===best.worst&&mean>best.mean)best={id,worst,mean}}return best}
 for(let i=0;i<rounds;i++){const a=choose(attackers,dd,true);if(!a){stop=true;break}aa.add(a.id);const d=choose(defenders,aa,false);if(!d){stop=true;break}dd.add(d.id);history.push({round:i+1,attacker:a,defender:d,attackArchive:aa.size,defenseArchive:dd.size})}
 // Recompute both final responses against the final archived populations.
 const a=stop?null:choose(attackers,dd,true),d=a?choose(defenders,aa,false):null;const holdout=a&&d?measure(a.id,d.id,holdoutSeeds,false):null;
 return {status:stop||!a||!d||holdout===null?"budget":"complete",history,attackArchive:[...aa],defenseArchive:[...dd],attacker:a,defender:d,holdoutAttackerScore:holdout,trials,trainingPairs:cache.size};
}
