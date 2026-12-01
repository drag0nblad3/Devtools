import {trophicStep} from "./trophic-transfer.mjs";
// Multi-resource diets share a single consumer intake budget. Accessibility
// includes local refuge, encounter probability and resource quality preferences.
export function dietStep({biomass,consumers,links}){
 const n=biomass?.length,qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,ratio=v=>qty(v)&&v<=1;
 if(!Number.isSafeInteger(n)||n>1000000||!Array.from(biomass).every(qty)||!Array.isArray(consumers)||consumers.length>n||!Array.isArray(links)||links.length>2000000)throw Error("invalid diet");
 const budgets=new Map(),weight=new Float64Array(n),seen=new Set(),proposals=[];
 for(const c of consumers){if(!c||!Number.isInteger(c.id)||c.id<0||c.id>=n||budgets.has(c.id)||!qty(c.maxIntake)||!qty(c.halfSaturation)||c.halfSaturation<=0)throw Error("invalid consumer");budgets.set(c.id,c)}
 for(const l of links){
  if(!l||!budgets.has(l.predator)||!Number.isInteger(l.prey)||l.prey<0||l.prey>=n||l.prey===l.predator||!ratio(l.access??1)||!ratio(l.preference??1)||!ratio(l.efficiency))throw Error("invalid diet link");
  const id=l.prey+":"+l.predator;if(seen.has(id))throw Error("duplicate link");seen.add(id);
  const availability=biomass[l.prey]*(l.access??1)*(l.preference??1);weight[l.predator]+=availability;proposals.push({...l,availability})
 }
 const requests=proposals.map(l=>{const c=budgets.get(l.predator),total=weight[l.predator];return {prey:l.prey,predator:l.predator,efficiency:l.efficiency,request:Math.min(biomass[l.prey]*(l.access??1),biomass[l.predator]*c.maxIntake*(l.availability/(c.halfSaturation+total)))}});
 // Refuge is a shared maximum accessible prey pool, not just a per-link cap.
 // Differing access levels use the maximum access across competing links.
 const accessible=new Float64Array(n),demand=new Float64Array(n);
 for(let i=0;i<requests.length;i++){const r=requests[i];accessible[r.prey]=Math.max(accessible[r.prey],biomass[r.prey]*(proposals[i].access??1));demand[r.prey]+=r.request}
 for(const r of requests)if(demand[r.prey]>accessible[r.prey])r.request*=accessible[r.prey]/demand[r.prey];
 return trophicStep({biomass,links:requests});
}
