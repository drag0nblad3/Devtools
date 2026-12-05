// Select evaluated mechanic candidates by quality and feature diversity.
// No generation of hidden rules; candidate evaluation is caller-supplied.
export function selectMechanicPortfolio({candidates,count,maxPerFamily=100000,diversity=1,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(candidates)||candidates.length>100000||!q(count)||!q(maxPerFamily)||!Number.isFinite(diversity)||diversity<0||!q(maxChecks))throw Error("invalid portfolio");
 const ids=new Set(),pool=[];for(const c of candidates){if(!c||!t(c.id)||ids.has(c.id)||!t(c.family)||!Number.isFinite(c.quality)||!Array.isArray(c.features)||c.features.length>256||!c.features.every(t)||typeof c.valid!=="boolean")throw Error("invalid candidate");ids.add(c.id);if(c.valid)pool.push({...c,features:[...new Set(c.features)]})}
 const chosen=[],used=new Set(),families=new Map(),features=new Set();let checks=0;
 while(chosen.length<count){let best=null;for(const c of pool){if(used.has(c.id)||(families.get(c.family)??0)>=maxPerFamily)continue;if(checks>=maxChecks)return {status:"budget",selected:chosen,checks};checks++;const novel=c.features.filter(x=>!features.has(x)).length,score=c.quality+diversity*novel;if(!Number.isFinite(score))throw Error("score overflow");if(!best||score>best.score||score===best.score&&c.id<best.c.id)best={c,score,novel}}if(!best)break;const c=best.c;used.add(c.id);families.set(c.family,(families.get(c.family)??0)+1);for(const x of c.features)features.add(x);chosen.push({id:c.id,family:c.family,quality:c.quality,score:best.score,newFeatures:best.novel})}
 return {status:chosen.length===count?"complete":"shortfall",selected:chosen,checks};
}
