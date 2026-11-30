// Explicit source/destination slot transfer or swap with revision checks.
// Preview and commit use the same pure function; presentation owns gestures.
export function planSlotDrop({slots,source,target,item,expectedRevision,revision,allowSwap=false,approved}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(slots)||slots.length>100000||!t(source)||!t(target)||source===target||!t(item)||!q(expectedRevision)||!q(revision)||typeof allowSwap!=="boolean"||typeof approved!=="boolean")throw Error("invalid drop");
 const map=new Map(),used=new Set();for(const s of slots){if(!s||!t(s.id)||map.has(s.id)||!Array.isArray(s.accepts)||s.accepts.length>1000||!s.accepts.every(t)||s.item!==null&&(!s.item||!t(s.item.id)||!t(s.item.kind)||used.has(s.item.id)))throw Error("invalid slot");if(s.item)used.add(s.item.id);map.set(s.id,{...s,item:s.item?{...s.item}:null})}
 if(!map.has(source)||!map.has(target))throw Error("unknown slot");const a=map.get(source),b=map.get(target);let status=expectedRevision!==revision?"stale":!approved?"blocked":a.item?.id!==item?"source_changed":!b.accepts.includes(a.item.kind)?"incompatible":b.item&&!allowSwap?"occupied":b.item&&!a.accepts.includes(b.item.kind)?"incompatible_swap":"committed";
 if(status==="committed"){if(!q(revision+1))throw Error("revision overflow");[a.item,b.item]=[b.item,a.item];revision++}
 return {status,revision,slots:[...map.values()]};
}
