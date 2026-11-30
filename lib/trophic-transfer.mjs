// Simultaneous bounded biomass consumption. Consumers cannot spend incoming
// biomass during the same tick. Explicit efficiencies account for waste.
export function trophicStep({biomass,links}){
 const n=biomass?.length;if(!Number.isSafeInteger(n)||n>1000000||!Array.isArray(links)||links.length>2000000)throw Error("invalid trophic graph");
 const demand=new Float64Array(n),delta=new Float64Array(n),seen=new Set();let before=0,waste=0;
 for(const v of biomass){if(!Number.isFinite(v)||v<0||v>1e12)throw Error("invalid biomass");before+=v}
 for(const l of links){if(!l||![l.prey,l.predator].every(i=>Number.isInteger(i)&&i>=0&&i<n)||l.prey===l.predator||!Number.isFinite(l.request)||l.request<0||l.request>1e12||!Number.isFinite(l.efficiency)||l.efficiency<0||l.efficiency>1)throw Error("invalid trophic link");const k=l.prey+":"+l.predator;if(seen.has(k))throw Error("duplicate trophic link");seen.add(k);demand[l.prey]+=l.request}
 const transfers=[];
 for(const l of links){const amount=l.request*(demand[l.prey]>biomass[l.prey]?biomass[l.prey]/demand[l.prey]:1),gain=amount*l.efficiency;delta[l.prey]-=amount;delta[l.predator]+=gain;waste+=amount-gain;transfers.push({prey:l.prey,predator:l.predator,consumed:amount,assimilated:gain})}
 const next=Float64Array.from(biomass,(v,i)=>Math.max(0,v+delta[i])),after=next.reduce((s,v)=>s+v,0);
 return {biomass:next,transfers,waste,before,after,residual:before-after-waste};
}
