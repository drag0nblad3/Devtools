// FIFO material lots with explicit expiry, partial withdrawals and waste.
// Caller supplies monotonically advancing integer ticks.
export function ageAndConsumeStock({lots,requests,tick}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(lots)||lots.length>100000||!Array.isArray(requests)||requests.length>100000||!qty(tick))throw Error("invalid stock aging");
 const ids=new Set(),seen=new Set(),groups=new Map(),expired=[],receipts=[];
 for(const l of lots){
  if(!l||typeof l.id!=="string"||!l.id||ids.has(l.id)||typeof l.good!=="string"||!l.good||!qty(l.quantity)||!qty(l.created)||l.created>tick||l.expires!==null&&(!qty(l.expires)||l.expires<l.created))throw Error("invalid stock lot");ids.add(l.id);
  if(l.expires!==null&&l.expires<=tick){expired.push({...l});continue}
  if(!groups.has(l.good))groups.set(l.good,[]);groups.get(l.good).push({...l});
 }
 for(const q of requests){if(!q||typeof q.id!=="string"||!q.id||seen.has(q.id)||typeof q.good!=="string"||!q.good||!qty(q.quantity)||!Number.isFinite(q.priority??0))throw Error("invalid lot request");seen.add(q.id)}
 // Earliest expiry first, then oldest created, then stable ID.
 for(const g of groups.values())g.sort((a,b)=>(a.expires??Infinity)-(b.expires??Infinity)||a.created-b.created||(a.id<b.id?-1:1));
 const cursors=new Map();
 for(const q of [...requests].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  const g=groups.get(q.good)??[],used=[];let left=q.quantity,i=cursors.get(q.good)??0;
  while(left&&i<g.length){const l=g[i],count=Math.min(l.quantity,left);l.quantity-=count;left-=count;if(count)used.push({lot:l.id,quantity:count});if(!l.quantity)i++}
  cursors.set(q.good,i);receipts.push({id:q.id,good:q.good,used,quantity:q.quantity-left,unmet:left});
 }
 return {lots:[...groups.values()].flat().filter(l=>l.quantity>0),expired,receipts};
}
