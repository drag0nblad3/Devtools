// A policy over observations only: never inspect the authoritative world.
// Produces intent, not a resource reservation or actual attack/movement.
export function chooseForageIntent({self,observations,preferences,riskWeight=1,travelWeight=1,maxAge=0}){
 const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(!self||!qty(self.hunger)||!Array.isArray(observations)||observations.length>100000||!Array.isArray(preferences)||preferences.length>256||!qty(riskWeight)||!qty(travelWeight)||!qty(maxAge))throw Error("invalid forage policy");
 const diet=new Map(),seen=new Set();for(const p of preferences){if(!p||typeof p.type!=="string"||!p.type||diet.has(p.type)||!qty(p.value))throw Error("invalid preference");diet.set(p.type,p.value)}
 let best=null;for(const o of observations){
  if(!o||typeof o.id!=="string"||!o.id||seen.has(o.id)||typeof o.type!=="string"||!qty(o.amount)||!qty(o.distance)||!qty(o.risk)||!qty(o.age)||typeof o.reachable!=="boolean")throw Error("invalid observation");
  seen.add(o.id);if(!o.reachable||o.age>maxAge||!o.amount||!diet.has(o.type))continue;
  const score=self.hunger*diet.get(o.type)*Math.min(1,o.amount)-riskWeight*o.risk-travelWeight*o.distance;
  if(score>0&&(!best||score>best.score||score===best.score&&o.id<best.target))best={action:"forage",target:o.id,score};
 }
 return best??{action:"search",target:null,score:0};
}
