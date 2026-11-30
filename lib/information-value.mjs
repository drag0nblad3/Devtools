// Expected value of an optional observation for an individual agent.
// Explicit subjective prior, observation likelihoods and action utilities.
export function rankInformation({prior,actions,observations,maxEvaluations=1000000}){
 if(!Array.isArray(prior)||!prior.length||prior.length>4096||!Array.isArray(actions)||!actions.length||actions.length>10000||!Array.isArray(observations)||observations.length>10000||!Number.isSafeInteger(maxEvaluations)||maxEvaluations<0)throw Error("invalid information model");
 const n=prior.length,prob=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!prior.every(prob)||Math.abs(prior.reduce((s,v)=>s+v,0)-1)>1e-9)throw Error("invalid prior");
 const ids=new Set();
 for(const a of actions){if(!a||typeof a.id!=="string"||!a.id||ids.has(a.id)||a.utility?.length!==n||!Array.from(a.utility).every(v=>Number.isFinite(v)&&Math.abs(v)<=1e12))throw Error("invalid action");ids.add(a.id)}
 const seen=new Set();
 for(const o of observations){
  if(!o||typeof o.id!=="string"||!o.id||seen.has(o.id)||!Number.isFinite(o.cost)||o.cost<0||!Array.isArray(o.outcomes)||!o.outcomes.length||o.outcomes.length>4096)throw Error("invalid observation");seen.add(o.id);
  const sums=new Float64Array(n);
  for(const p of o.outcomes){if(p?.length!==n||!Array.from(p).every(prob))throw Error("invalid likelihood");for(let i=0;i<n;i++)sums[i]+=p[i]}
  if(sums.some(v=>Math.abs(v-1)>1e-9))throw Error("likelihoods must sum to one per hypothesis");
 }
 let evaluations=0;
 function best(likelihood=null){let score=-Infinity,id=null;
  for(const a of actions){let value=0;for(let i=0;i<n;i++)value+=prior[i]*a.utility[i]*(likelihood?likelihood[i]:1);evaluations+=n;
   if(value>score||value===score&&a.id<id){score=value;id=a.id}}
  return {score,id};
 }
 if(n*actions.length>maxEvaluations)return {status:"budget",baseline:null,ranked:[],evaluations};
 const baseline=best(),ranked=[];let status="complete";
 for(const o of observations){
  if(o.outcomes.length*n*actions.length>maxEvaluations-evaluations){status="budget";break}
  let expected=0;const choices=[];
  for(const p of o.outcomes){const choice=best(p),probability=prior.reduce((s,v,i)=>s+v*p[i],0);expected+=choice.score;choices.push({probability,action:probability>0?choice.id:null})}
  const gross=expected-baseline.score;ranked.push({id:o.id,gross,net:gross-o.cost,expected,choices});
 }
 ranked.sort((a,b)=>b.net-a.net||(a.id<b.id?-1:a.id>b.id?1:0));
 return {status,baseline,ranked,evaluations,pending:observations.length-ranked.length};
}
