// Identify service interruptions and restoration using actual delivery
// observations. Sustained shortage and recovery thresholds avoid flicker.
export function trackUtilityOutages({records=[],observations,tick,failBelow=.5,recoverAbove=.9,failTicks=2,recoverTicks=2}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0,u=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(records)||records.length>100000||!Array.isArray(observations)||observations.length>100000||!q(tick)||!u(failBelow)||!u(recoverAbove)||failBelow>=recoverAbove||!q(failTicks)||!failTicks||!q(recoverTicks)||!recoverTicks)throw Error("invalid outage settings");
 const rows=new Map(),ids=new Set(),events=[];
 for(const r of records){if(!r||!t(r.id)||rows.has(r.id)||!["online","offline"].includes(r.state)||!q(r.updated)||r.updated>tick||!q(r.bad)||!q(r.good)||r.since!==null&&(!q(r.since)||r.since>r.updated)||r.state==="offline"&&r.since===null||r.state==="online"&&r.since!==null)throw Error("invalid outage state");rows.set(r.id,{...r})}
 for(const o of observations){if(!o||!t(o.id)||ids.has(o.id)||!q(o.served)||!q(o.demand)||o.served>o.demand)throw Error("invalid delivery observation");ids.add(o.id);const prior=rows.get(o.id);if(prior&&prior.updated>=tick)throw Error("duplicate tick observation");const r=prior??{id:o.id,state:"online",updated:tick,bad:0,good:0,since:null};
  if(prior&&tick-prior.updated!==1){r.bad=0;r.good=0}
  const coverage=o.demand?o.served/o.demand:1;r.bad=coverage<failBelow?Math.min(failTicks,r.bad+1):0;r.good=coverage>=recoverAbove?Math.min(recoverTicks,r.good+1):0;r.updated=tick;
  if(r.state==="online"&&r.bad>=failTicks){r.state="offline";r.since=tick;events.push({id:r.id,kind:"outage",tick})}
  else if(r.state==="offline"&&r.good>=recoverTicks){events.push({id:r.id,kind:"restored",tick,duration:tick-r.since});r.state="online";r.since=null}
  rows.set(r.id,r)
 }
 return {records:[...rows.values()],events};
}
