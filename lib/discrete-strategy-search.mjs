// Bounded evolutionary search over discrete strategy parameters.
// Evaluate only training seeds during selection; score final candidates on holdout.
export function searchDiscreteStrategies({parameters,trainSeeds,holdoutSeeds,evaluate,seed=1,population=16,generations=20,elite=4,maxTrials=100000,maxProposals=100000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 const seedsOk=s=>Array.isArray(s)&&s.length>0&&s.length<=10000&&s.every(Number.isSafeInteger)&&new Set(s).size===s.length;
 if(!Array.isArray(parameters)||!parameters.length||parameters.length>64||!seedsOk(trainSeeds)||!seedsOk(holdoutSeeds)||typeof evaluate!=="function"||!Number.isSafeInteger(seed)||![population,generations,elite,maxTrials,maxProposals].every(q)||population<1||population>1000||generations>10000||elite<1||elite>population)throw Error("invalid strategy search");
 const trained=new Set(trainSeeds);if(holdoutSeeds.some(s=>trained.has(s)))throw Error("overlapping seeds");
 const ids=new Set();
 for(const p of parameters){if(!p||!t(p.id)||ids.has(p.id)||!Array.isArray(p.values)||!p.values.length||p.values.length>1000||!p.values.every(v=>typeof v==="string"||typeof v==="boolean"||typeof v==="number"&&Number.isFinite(v))||new Set(p.values).size!==p.values.length)throw Error("invalid parameter");ids.add(p.id)}
 let rng=seed>>>0;const pick=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return Math.floor(rng/4294967296*n)};
 const cache=new Map();let trials=0,completed=0,proposals=0;
 const decode=genes=>Object.fromEntries(parameters.map((p,i)=>[p.id,p.values[genes[i]]]));
 function score(genes,seeds){if(trials+seeds.length>maxTrials)return null;let mean=0,n=0;for(const s of seeds){const v=evaluate(decode(genes),s);if(!Number.isFinite(v))throw Error("invalid trial score");trials++;mean+=(v-mean)/++n;if(!Number.isFinite(mean))throw Error("score overflow")}return mean}
 function train(genes){if(proposals>=maxProposals)return null;proposals++;const id=JSON.stringify(genes);if(cache.has(id))return cache.get(id);const value=score(genes,trainSeeds);if(value===null)return null;const row={id,genes:genes.slice(),trainScore:value};cache.set(id,row);return row}
 const sorted=a=>[...a].sort((a,b)=>b.trainScore-a.trainScore||(a.id<b.id?-1:1));
 let pool=[],stopped=false;
 for(let i=0;i<population;i++){const row=train(parameters.map(p=>pick(p.values.length)));if(row===null){stopped=true;break}pool.push(row)}
 if(!pool.length)return {status:"budget",trials,completed,proposals,ranked:[],evaluated:cache.size};
 for(let g=0;g<generations&&!stopped;g++){const parents=sorted(new Map(pool.map(r=>[r.id,r])).values()).slice(0,elite),next=parents.slice();while(next.length<population){const a=parents[pick(parents.length)],b=parents[pick(parents.length)],genes=a.genes.map((v,i)=>pick(2)?v:b.genes[i]),i=pick(parameters.length);genes[i]=pick(parameters[i].values.length);const row=train(genes);if(!row){stopped=true;break}next.push(row)}pool=next;if(!stopped)completed++}
 const selected=sorted(cache.values()).slice(0,elite),ranked=[];
 // Preserve training rank; holdout cannot change the selected population.
 for(const row of selected){const holdoutScore=score(row.genes,holdoutSeeds);if(holdoutScore===null)stopped=true;ranked.push({id:row.id,parameters:decode(row.genes),trainScore:row.trainScore,holdoutScore})}
 return {status:stopped?"budget":"complete",trials,completed,proposals,ranked,evaluated:cache.size};
}
