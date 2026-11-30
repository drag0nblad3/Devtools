// Prefix-sum index for variable-size rows. Binary search visible interval,
// retain stable anchor when rebuilding after measurements change.
export function indexVirtualList({rows,maxRows=1000000}){
 if(!Array.isArray(rows)||rows.length>maxRows||!Number.isSafeInteger(maxRows)||maxRows<0)throw Error("invalid list");
 const seen=new Set(),ids=[],offsets=[0];
 for(const r of rows){if(!r||typeof r.id!=="string"||!r.id||seen.has(r.id)||!Number.isFinite(r.height)||r.height<=0||!Number.isFinite(offsets.at(-1)+r.height)||offsets.at(-1)+r.height<=offsets.at(-1))throw Error("invalid row");seen.add(r.id);ids.push(r.id);offsets.push(offsets.at(-1)+r.height)}
 return {ids,offsets,total:offsets.at(-1)};
}
export function visibleVirtualRows({index,scroll,viewport,overscan=0}){
 if(!index||!Array.isArray(index.ids)||!Array.isArray(index.offsets)||index.offsets.length!==index.ids.length+1||!Number.isFinite(scroll)||!Number.isFinite(viewport)||viewport<0||!Number.isFinite(overscan)||overscan<0)throw Error("invalid viewport");
 const n=index.ids.length,start=Math.max(0,Math.min(index.total,scroll)-overscan),end=Math.min(index.total,Math.max(0,scroll)+viewport+overscan);
 let lo=0,hi=n;while(lo<hi){const mid=(lo+hi)>>1;if(index.offsets[mid+1]<=start)lo=mid+1;else hi=mid}const first=lo;lo=first;hi=n;while(lo<hi){const mid=(lo+hi)>>1;if(index.offsets[mid]<end)lo=mid+1;else hi=mid}
 const last=end<=start?first:lo;return {first,last,rows:index.ids.slice(first,last).map((id,i)=>({id,index:first+i,offset:index.offsets[first+i],height:index.offsets[first+i+1]-index.offsets[first+i]}))};
}
