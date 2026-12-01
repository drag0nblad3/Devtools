// Pollination services compete for opening finite visits. Seed production
// transfers existing adult biomass into seed stock; no free recruitment.
export function pollinationStep({plants,visitors,links}){
 const valid=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(!Array.isArray(plants)||plants.length>100000||!Array.isArray(visitors)||visitors.length>100000||!Array.isArray(links)||links.length>1000000)throw Error("invalid pollination");
 for(const p of plants)if(!p||!valid(p.biomass)||!valid(p.seedLimit)||!valid(p.visitsRequired)||p.visitsRequired<=0)throw Error("invalid plant");
 if(!visitors.every(valid))throw Error("invalid visits");
 const demand=new Float64Array(visitors.length),received=new Float64Array(plants.length),seen=new Set();
 for(const l of links){if(!l||!Number.isInteger(l.visitor)||l.visitor<0||l.visitor>=visitors.length||!Number.isInteger(l.plant)||l.plant<0||l.plant>=plants.length||!valid(l.request))throw Error("invalid visit link");const k=l.visitor+":"+l.plant;if(seen.has(k))throw Error("duplicate visit");seen.add(k);demand[l.visitor]+=l.request}
 let visits=0;for(const l of links){const amount=l.request*(demand[l.visitor]>visitors[l.visitor]?visitors[l.visitor]/demand[l.visitor]:1);received[l.plant]+=amount;visits+=amount}
 const rows=plants.map((p,i)=>{const seeds=Math.min(p.biomass,p.seedLimit,received[i]/p.visitsRequired);return {biomass:p.biomass-seeds,seeds,visits:received[i]}});
 return {plants:rows,visits};
}
