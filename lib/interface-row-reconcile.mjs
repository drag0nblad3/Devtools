// Portable reference kernel; see docs/advanced-game-systems.md.
export function reconcileInterfaceRows({before,after,anchor=null}){
 const valid=a=>Array.isArray(a)&&a.length<=100000&&a.every(r=>typeof r?.id==="string"&&r.id&&Number.isSafeInteger(r.revision)&&r.revision>=0)&&new Set(a.map(r=>r.id)).size===a.length;
 if(!valid(before)||!valid(after)||anchor!==null&&typeof anchor!=="string")throw Error("invalid row snapshot");
 const old=new Map(before.map((r,i)=>[r.id,{...r,index:i}])),next=new Map(after.map((r,i)=>[r.id,{...r,index:i}]));
 const remove=before.filter(r=>!next.has(r.id)).map(r=>r.id),insert=[],update=[],move=[];
 for(const [id,r] of next){const p=old.get(id);if(!p)insert.push({id,index:r.index});else{if(r.revision<p.revision)throw Error("revision regression");if(p.revision!==r.revision)update.push(id);if(p.index!==r.index)move.push({id,from:p.index,to:r.index})}}
 let selected=anchor!==null&&next.has(anchor)?anchor:null;
 if(selected===null&&anchor!==null&&old.has(anchor)){const i=old.get(anchor).index;for(let d=1;d<before.length;d++){const right=before[i+d]?.id,left=before[i-d]?.id;if(next.has(right)){selected=right;break}if(next.has(left)){selected=left;break}}}
 return {remove,insert,update,move,anchor:selected,anchorIndex:selected===null?null:next.get(selected).index};
}
