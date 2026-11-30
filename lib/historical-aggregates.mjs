// Fixed-size temporal buckets for numerical history and event counts.
// Streaming state avoids retaining every sampled value.
export function accumulateHistory({buckets=[],samples,width,maxBuckets=100000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(buckets)||buckets.length>maxBuckets||!Array.isArray(samples)||samples.length>1000000||!qty(width)||!width||!qty(maxBuckets))throw Error("invalid history aggregates");
 const rows=new Map(),key=(id,start)=>JSON.stringify([id,start]);
 for(const b of buckets){if(!b||!tag(b.id)||!qty(b.start)||b.start%width!==0||!qty(b.count)||!b.count||!["sum","min","max"].every(k=>Number.isFinite(b[k]))||b.min>b.max||rows.has(key(b.id,b.start)))throw Error("invalid bucket");rows.set(key(b.id,b.start),{...b})}
 let accepted=0,omitted=0;
 for(const s of samples){if(!s||!tag(s.id)||!qty(s.tick)||!Number.isFinite(s.value))throw Error("invalid sample");const start=Math.floor(s.tick/width)*width,k=key(s.id,start),b=rows.get(k);if(!b){if(rows.size>=maxBuckets){omitted++;continue}rows.set(k,{id:s.id,start,count:1,sum:s.value,min:s.value,max:s.value})}else{const count=b.count+1,sum=b.sum+s.value;if(!qty(count)||!Number.isFinite(sum))throw Error("aggregate overflow");b.count=count;b.sum=sum;b.min=Math.min(b.min,s.value);b.max=Math.max(b.max,s.value)}accepted++}
 return {status:omitted?"budget":"complete",buckets:[...rows.values()].sort((a,b)=>a.start-b.start||(a.id<b.id?-1:a.id>b.id?1:0)),accepted,omitted};
}
