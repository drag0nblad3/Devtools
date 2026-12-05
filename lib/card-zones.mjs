// Authoritative unique card-instance custody. Moves preserve order and
// reject stale source positions. Rules and visibility are consumer-owned.
export function moveCards({zones,moves}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(zones)||zones.length>100000||!Array.isArray(moves)||moves.length>100000)throw Error("invalid card zones");
 const rows=new Map(),custody=new Set(),ids=new Set(),receipts=[];
 for(const z of zones){if(!z||!t(z.id)||rows.has(z.id)||!q(z.capacity)||!Array.isArray(z.cards)||z.cards.length>z.capacity||z.cards.length>100000)throw Error("invalid zone");for(const c of z.cards){if(!t(c)||custody.has(c))throw Error("duplicate card instance");custody.add(c)}rows.set(z.id,{...z,cards:z.cards.slice()})}
 for(const m of moves){if(!m||!t(m.id)||ids.has(m.id)||!rows.has(m.from)||!rows.has(m.to)||m.from===m.to||!t(m.card)||!q(m.expectedIndex)||!q(m.index)||typeof m.allowed!=="boolean")throw Error("invalid move");ids.add(m.id);const a=rows.get(m.from),b=rows.get(m.to),status=!m.allowed?"forbidden":a.cards[m.expectedIndex]!==m.card?"stale":b.cards.length>=b.capacity?"capacity":m.index>b.cards.length?"position":"moved";if(status==="moved"){a.cards.splice(m.expectedIndex,1);b.cards.splice(m.index,0,m.card)}receipts.push({id:m.id,status})}
 return {zones:[...rows.values()],receipts};
}
