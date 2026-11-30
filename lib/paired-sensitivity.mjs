// Compare paired deterministic playtest seeds across parameter changes.
export function measureSensitivity({experiments}){
 if(!Array.isArray(experiments)||experiments.length>100000)throw Error("invalid experiments");const ids=new Set();
 return experiments.map(e=>{if(!e||typeof e.id!=="string"||!e.id||ids.has(e.id)||!Number.isFinite(e.delta)||!e.delta||!Array.isArray(e.pairs)||!e.pairs.length||e.pairs.length>100000)throw Error("invalid experiment");ids.add(e.id);
  const seeds=new Set();let mean=0,m2=0,n=0;
  for(const p of e.pairs){if(!p||!Number.isSafeInteger(p.seed)||seeds.has(p.seed)||!Number.isFinite(p.base)||!Number.isFinite(p.changed))throw Error("invalid pair");seeds.add(p.seed);const diff=p.changed-p.base;if(!Number.isFinite(diff))throw Error("difference overflow");n++;const d=diff-mean;mean+=d/n;m2+=d*(diff-mean)}
  const sd=n>1?Math.sqrt(Math.max(0,m2/(n-1))):null,slope=mean/e.delta;if(!Number.isFinite(mean)||!Number.isFinite(slope)||sd!==null&&!Number.isFinite(sd))throw Error("statistic overflow");return {id:e.id,n,meanChange:mean,slope,pairedSD:sd,standardError:sd===null?null:sd/Math.sqrt(n)};
 }).sort((a,b)=>Math.abs(b.slope)-Math.abs(a.slope)||(a.id<b.id?-1:1));
}
