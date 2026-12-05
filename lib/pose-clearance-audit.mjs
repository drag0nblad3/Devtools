// Portable reference kernel; see docs/advanced-game-systems-stage4.md.
export function auditPoseClearance({samples,obstacles,margin=0,maxChecks=200000}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e12),id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!Array.isArray(samples)||samples.length>100000||!Array.isArray(obstacles)||obstacles.length>100000||!Number.isFinite(margin)||margin<0||margin>1e12||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid clearance request");
 const ids=new Set();for(const o of obstacles){if(!id(o?.id)||ids.has(o.id)||!vec(o.min)||!vec(o.max)||o.min.some((x,i)=>x>o.max[i]))throw Error("invalid obstacle");ids.add(o.id)}
 for(const s of samples)if(!id(s?.limb)||!Number.isSafeInteger(s.tick)||s.tick<0||!vec(s.position)||!Number.isFinite(s.radius)||s.radius<0||s.radius>1e12||s.allow!==undefined&&(!Array.isArray(s.allow)||s.allow.length>128||s.allow.some(x=>!ids.has(x))))throw Error("invalid sample");
 let checks=0;const hits=[];
 for(const s of samples){const allowed=new Set(s.allow??[]);for(const o of obstacles){if(++checks>maxChecks)return {status:"budget",checks:maxChecks,hits:[]};if(allowed.has(o.id))continue;let d2=0;for(let k=0;k<3;k++){const x=s.position[k],d=Math.max(o.min[k]-x,0,x-o.max[k]);d2+=d*d}if(d2<=(s.radius+margin)**2){hits.push({tick:s.tick,limb:s.limb,obstacle:o.id});if(hits.length>=10000)return {status:"hit_limit",checks,hits}}}}
 return {status:hits.length?"blocked":"clear",checks,hits};
}
