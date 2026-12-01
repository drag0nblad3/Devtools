// Shared visual-effect/decal/particle budget. Costs are caller estimates,
// lifetime is presentation time. Required effects can displace optional ones.
const id=v=>typeof v==="string"&&v.length>0&&v.length<=160,qty=v=>Number.isFinite(v)&&v>=0,cmp=(a,b)=>a<b?-1:a>b?1:0;
export function admitVisualEffects({active=[],requests=[],now,capacity,maxEffects=10000}){
 if(!qty(now)||!Number.isSafeInteger(capacity)||capacity<0||!Number.isSafeInteger(maxEffects)||maxEffects<0||maxEffects>100000||!Array.isArray(active)||!Array.isArray(requests)||active.length+requests.length>maxEffects)throw Error("invalid effect admission");
 const seen=new Set(),expired=[],rows=[];
 for(const [items,existing] of [[active,true],[requests,false]])for(const e of items){if(!e||!id(e.id)||seen.has(e.id)||!Number.isSafeInteger(e.cost)||e.cost<1||!qty(e.expires)||!Number.isFinite(e.priority??0)||e.required!==undefined&&typeof e.required!=="boolean")throw Error("invalid visual effect");seen.add(e.id);if(e.expires<=now){if(existing)expired.push(e.id);continue}rows.push({...e,existing})}
 rows.sort((a,b)=>Number(!!b.required)-Number(!!a.required)||(b.priority??0)-(a.priority??0)||Number(b.existing)-Number(a.existing)||cmp(a.id,b.id));
 let used=0;const keep=[],spawn=[],evict=[],rejected=[];
 for(const e of rows){if(e.cost>capacity-used){if(e.required)return {status:"required_overflow",id:e.id};(e.existing?evict:rejected).push(e.id);continue}used+=e.cost;(e.existing?keep:spawn).push(e.id)}
 return {status:"planned",used,keep,spawn,evict,expired:expired.sort(cmp),rejected};
}
