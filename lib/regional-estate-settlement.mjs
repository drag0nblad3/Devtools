import {distributeEstates} from "./estate-distribution.mjs";
import {aggregateIndividuals} from "./aggregate-detail-transfer.mjs";
// All estate goods and living regional stock share the same integer quantity keys.
// Debts and eligibility are explicit approved inputs, not inferred legal rules.
export function settleRegionalEstate({state,distribution,debts=[],expectedRevision,authorize}){
 const u=n=>Number.isSafeInteger(n)&&n>=0,id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!state||!u(state.world?.revision)||!u(expectedRevision)||!Array.isArray(state.world.regions)||state.world.regions.length>1000||!Array.isArray(state.estates)||state.estates.length>100000||!id(distribution?.id)||!id(distribution.estate)||!Array.isArray(distribution.heirs)||!distribution.heirs.length||distribution.heirs.length>10000||typeof distribution.approved!=="boolean"||!Array.isArray(debts)||debts.length>10000||typeof authorize!=="function")throw Error("invalid estate settlement");
 if(state.world.revision!==expectedRevision)return {status:"stale"};
 if(state.world.revision===Number.MAX_SAFE_INTEGER)return {status:"revision_exhausted"};
 const history=state.estateReceipts??[];if(!Array.isArray(history)||history.length>100000||history.some(x=>!id(x))||new Set(history).size!==history.length)throw Error("invalid settlement history");
 if(history.includes(distribution.id))return {status:"duplicate"};
 if(history.length===100000)return {status:"history_limit"};
 if(new Set(state.estates.map(e=>e.id)).size!==state.estates.length)throw Error("duplicate estate");
 const estate=state.estates.find(e=>e.id===distribution.estate);
 if(!estate)return {status:"unknown_estate"};
 if(estate.distributed)return {status:"already_distributed"};
 if(!estate.cleared||!distribution.approved)return {status:"blocked"};
 const goods=new Map();if(!Array.isArray(estate.goods)||estate.goods.length>128)throw Error("invalid estate goods");
 for(const g of estate.goods){if(!id(g?.id)||goods.has(g.id)||!u(g.quantity))throw Error("invalid estate good");goods.set(g.id,g.quantity)}
 const living=new Map(),regions=new Set();
 for(const r of state.world.regions){
  if(!id(r?.id)||regions.has(r.id)||!u(r.revision)||!["aggregate","individual"].includes(r.mode)||!r.totals||!Array.isArray(r.roster)||r.roster.length>100000||!Array.isArray(r.records))throw Error("invalid region");regions.add(r.id);
  const keys=Object.keys(r.totals);if(keys.length>128||keys.some(k=>!u(r.totals[k])))throw Error("invalid regional totals");
  const roster=new Map();for(const m of r.roster){if(!id(m?.id)||living.has(m.id)||typeof m.pinned!=="boolean")throw Error("duplicate or invalid member");roster.set(m.id,m);living.set(m.id,{region:r.id,pinned:m.pinned})}
  const rows=new Map(r.records.map(x=>[x.id,x]));const count=r.mode==="individual"?roster.size:r.roster.filter(m=>m.pinned).length;
  if(rows.size!==r.records.length||rows.size!==count||[...rows.keys()].some(k=>!roster.has(k)||r.mode==="aggregate"&&!roster.get(k).pinned))throw Error("invalid detailed records");
  const sum=aggregateIndividuals(r.records,keys);if(keys.some(k=>sum.totals[k]>r.totals[k]||(r.mode==="individual"||count===roster.size)&&sum.totals[k]!==r.totals[k]))throw Error("invalid opening regional stock");
 }
 const recipients=new Set();for(const h of distribution.heirs){if(!id(h?.id)||recipients.has(h.id)||!u(h.weight)||h.weight===0)throw Error("invalid heir");recipients.add(h.id)}
 const debitIds=new Set(),credits=[],remaining=new Map(goods);
 for(const d of debts){if(!id(d?.id)||debitIds.has(d.id)||!id(d.creditor)||!goods.has(d.good)||!u(d.quantity)||d.quantity===0||typeof d.approved!=="boolean")throw Error("invalid debt claim");debitIds.add(d.id);recipients.add(d.creditor);if(!d.approved)return {status:"unapproved_debt"};if(d.quantity>remaining.get(d.good))return {status:"insolvent"};remaining.set(d.good,remaining.get(d.good)-d.quantity);credits.push({recipient:d.creditor,good:d.good,quantity:d.quantity,kind:"debt",claim:d.id})}
 // Pinning is explicit: a distribution may not silently reconstruct the recipient's holdings.
 if([...recipients].some(k=>!living.get(k)?.pinned))return {status:"recipient_not_pinned"};
 const stagedEstate={...estate,goods:[...remaining].map(([id,quantity])=>({id,quantity}))};
 const split=distributeEstates({estates:[stagedEstate],distributions:[distribution]});
 if(split.receipts[0]?.status!=="distributed")return {status:"blocked"};
 for(const a of split.receipts[0].allocations)for(const g of a.goods)credits.push({recipient:a.heir,good:g.id,quantity:g.quantity,kind:"inheritance"});
 const totals=new Map([...goods].map(([k])=>[k,0n]));for(const c of credits)totals.set(c.good,totals.get(c.good)+BigInt(c.quantity));
 if([...goods].some(([k,v])=>totals.get(k)!==BigInt(v)))throw Error("estate conservation failure");
 const next=structuredClone(state),byRegion=new Map(next.world.regions.map(r=>[r.id,r])),changed=new Set();
 for(const c of credits){
  const r=byRegion.get(living.get(c.recipient).region),record=r.records.find(a=>a.id===c.recipient);
  if(!record||!Object.hasOwn(r.totals,c.good)||!Object.hasOwn(record.values,c.good))return {status:"quantity_schema"};
  if(!u(r.totals[c.good]+c.quantity)||!u(record.values[c.good]+c.quantity))return {status:"quantity_range"};
  r.totals[c.good]+=c.quantity;record.values[c.good]+=c.quantity;changed.add(r.id);
 }
 for(const k of changed){const r=byRegion.get(k);if(r.revision===Number.MAX_SAFE_INTEGER)return {status:"revision_exhausted"};r.revision++}
 const receipt={id:distribution.id,estate:estate.id,credits,paidClaims:[...debitIds]};
 if(authorize(structuredClone(receipt))!==true)return {status:"unauthorized"};
 next.estates=next.estates.map(e=>e.id===estate.id?{...e,distributed:true,goods:split.estates[0].goods}:e);
 next.world.revision++;next.estateReceipts=[...history,distribution.id];
 return {status:"committed",state:next,receipt};
}
