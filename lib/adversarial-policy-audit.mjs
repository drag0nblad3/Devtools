// Evaluate an explicit policy population against an explicit challenge set.
// Separate training and holdout seeds. Select by worst observed challenge,
// then mean; no hidden global-optimality or statistical independence claim.
export function auditAdversarialPolicies({policies,challenges,trainSeeds,holdoutSeeds,evaluate,maxTrials=100000}){
 const t=x=>typeof x==="string"&&x.length>0;
 const list=a=>Array.isArray(a)&&a.length>0&&a.length<=1000&&a.every(t)&&new Set(a).size===a.length;
 const seeds=a=>Array.isArray(a)&&a.length>0&&a.length<=10000&&a.every(Number.isSafeInteger)&&new Set(a).size===a.length;
 if(!list(policies)||!list(challenges)||!seeds(trainSeeds)||!seeds(holdoutSeeds)||typeof evaluate!=="function"||!Number.isSafeInteger(maxTrials)||maxTrials<0)throw Error("invalid policy audit");
 const training=new Set(trainSeeds);if(holdoutSeeds.some(s=>training.has(s)))throw Error("overlapping seeds");
 const required=BigInt(policies.length)*BigInt(challenges.length)*BigInt(trainSeeds.length)+BigInt(challenges.length)*BigInt(holdoutSeeds.length);
 if(required>BigInt(maxTrials))return {status:"budget",trials:0,ranked:[],holdout:null};
 let trials=0;
 function measure(policy,ss){const results=[];let mean=0;for(const challenge of challenges){let score=0,n=0;for(const seed of ss){const v=evaluate({policy,challenge,seed});if(!Number.isFinite(v)||v<0||v>1)throw Error("score must be in [0,1]");score+=(v-score)/++n;trials++}results.push({challenge,score});mean+=score/challenges.length}const worst=results.reduce((a,b)=>a.score<b.score||a.score===b.score&&a.challenge<b.challenge?a:b);return {policy,mean,worst:worst.score,weakness:worst.challenge,results}}
 const ranked=policies.map(p=>measure(p,trainSeeds)).sort((a,b)=>b.worst-a.worst||b.mean-a.mean||(a.policy<b.policy?-1:1));
 return {status:"complete",ranked,holdout:measure(ranked[0].policy,holdoutSeeds),trials};
}
