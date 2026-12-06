// See docs/locomotion-performance.md.
export function selectRecoveryCandidate({candidates,observedSupports,check,maxAttempts=16,maxChecks=100000}){
 if(!Array.isArray(candidates)||candidates.length>10000||!Array.isArray(observedSupports)||observedSupports.length>10000||!observedSupports.every(s=>typeof s==="string"&&s)||typeof check!=="function"||!Number.isSafeInteger(maxAttempts)||maxAttempts<0||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid recovery search");
 const known=new Set(observedSupports),seen=new Set();for(const c of candidates){if(typeof c?.id!=="string"||!c.id||seen.has(c.id)||!Number.isFinite(c.cost)||c.cost<0||!Array.isArray(c.supports)||!c.supports.length||c.supports.length>32||!c.supports.every(s=>typeof s==="string"&&s)||new Set(c.supports).size!==c.supports.length)throw Error("invalid recovery candidate");seen.add(c.id)}
 let attempts=0,checks=0;
 for(const c of [...candidates].sort((a,b)=>a.cost-b.cost||(a.id<b.id?-1:1))){if(!c.supports.every(s=>known.has(s)))continue;if(attempts>=maxAttempts||checks>=maxChecks)return {status:"budget",attempts,checks};
  const r=check(c,maxChecks-checks);attempts++;if(!r||!Number.isSafeInteger(r.checks)||r.checks<0||r.checks>maxChecks-checks||!["clear","blocked","budget"].includes(r.status))throw Error("invalid recovery evidence");checks+=r.checks;
  if(r.status==="budget")return {status:"budget",attempts,checks};if(r.status==="clear")return {status:"selected",id:c.id,supports:[...c.supports],attempts,checks};
 }
 return {status:"unavailable",attempts,checks};
}
