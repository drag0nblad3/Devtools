// Compare explicit render case metrics, require matching settings and
// expected frames. Consumers decode pixels using pixel-regression.mjs.
export function auditRenderSuite({expected,comparisons,maxChangedFraction=.01,maxMeanDifference=2}){
 const t=x=>typeof x==="string"&&x.length>0,u=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(expected)||expected.length>100000||!Array.isArray(comparisons)||comparisons.length>100000||!u(maxChangedFraction)||!Number.isFinite(maxMeanDifference)||maxMeanDifference<0||maxMeanDifference>255)throw Error("invalid render suite");
 const map=new Map(),ids=new Set(),results=[];
 for(const c of comparisons){if(!c||!t(c.id)||map.has(c.id)||!t(c.settings)||!u(c.fraction)||!Number.isFinite(c.meanChannelDifference)||c.meanChannelDifference<0||c.meanChannelDifference>255||!Number.isSafeInteger(c.compared)||c.compared<0)throw Error("invalid comparison");map.set(c.id,c)}
 for(const e of expected){if(!e||!t(e.id)||ids.has(e.id)||!t(e.settings))throw Error("invalid expected case");ids.add(e.id);const c=map.get(e.id),status=!c?"missing":c.settings!==e.settings?"incompatible":!c.compared?"empty":c.fraction>maxChangedFraction||c.meanChannelDifference>maxMeanDifference?"regression":"pass";results.push({id:e.id,status})}
 const unexpected=[...map.keys()].filter(id=>!ids.has(id));return {ok:!unexpected.length&&results.every(r=>r.status==="pass"),results,unexpected};
}
