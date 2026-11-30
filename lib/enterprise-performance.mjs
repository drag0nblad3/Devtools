// Rolling observed operating results, separating revenue, expenses and
// actual unfilled orders. No inference of demand from hidden world state.
export function updateEnterprisePerformance({records=[],observations,tick,weight=.25}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(records)||records.length>100000||!Array.isArray(observations)||observations.length>100000||!q(tick)||!Number.isFinite(weight)||weight<=0||weight>1)throw Error("invalid enterprise performance");
 const rows=new Map(),ids=new Set(),events=[];
 for(const r of records){if(!r||!t(r.id)||rows.has(r.id)||!q(r.updated)||r.updated>tick||!q(r.samples)||!r.samples||!["revenue","expense","unfilled","utilization"].every(k=>Number.isFinite(r[k])&&r[k]>=0)||r.utilization>1)throw Error("invalid performance record");rows.set(r.id,{...r})}
 for(const o of observations){if(!o||!t(o.id)||ids.has(o.id)||!q(o.revenue)||!q(o.expense)||!q(o.unfilled)||!Number.isFinite(o.utilization)||o.utilization<0||o.utilization>1)throw Error("invalid observation");ids.add(o.id);const r=rows.get(o.id);if(r&&r.updated>=tick)throw Error("duplicate performance period");const n={id:o.id,updated:tick,samples:(r?.samples??0)+1};if(!q(n.samples))throw Error("sample overflow");for(const k of ["revenue","expense","unfilled","utilization"])n[k]=r?r[k]+weight*(o[k]-r[k]):o[k];rows.set(o.id,n);events.push({id:o.id,margin:n.revenue-n.expense,unfilled:n.unfilled,utilization:n.utilization})}
 return {records:[...rows.values()],estimates:events};
}
