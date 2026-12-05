// Portable reference kernel; see docs/advanced-game-systems-stage2.md.
export function fitCharacterEquipment({body,items,slots,maxItems=128}){
 const str=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 const uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!body||typeof body!=="object"||Array.isArray(body)||!Array.isArray(items)||items.length>10000||!Array.isArray(slots)||slots.length>128||!uint(maxItems))throw Error("invalid equipment request");
 const available=new Map();for(const s of slots){if(!str(s?.id)||available.has(s.id)||!uint(s.capacity))throw Error("invalid slot");available.set(s.id,s.capacity)}
 const ids=new Set(),fit=[],rejected=[];
 for(const i of items){if(!str(i?.id)||ids.has(i.id)||!i.requires||typeof i.requires!=="object"||Array.isArray(i.requires)||!Array.isArray(i.uses)||!i.uses.length||i.uses.length>128||!Number.isFinite(i.priority))throw Error("invalid item");ids.add(i.id);
  const needs=new Map();for(const u of i.uses){if(!str(u?.slot)||!uint(u.amount)||u.amount===0||!uint((needs.get(u.slot)??0)+u.amount))throw Error("invalid slot use");needs.set(u.slot,(needs.get(u.slot)??0)+u.amount)}
  const compatible=Object.entries(i.requires).every(([k,v])=>{if(typeof v!=="string"&&typeof v!=="boolean"&&(typeof v!=="number"||!Number.isFinite(v)))throw Error("invalid body predicate");return Object.hasOwn(body,k)&&body[k]===v});
  if(!compatible){rejected.push({id:i.id,reason:"body"});continue}fit.push({item:i,needs});
 }
 const equipped=[];
 fit.sort((a,b)=>b.item.priority-a.item.priority||(a.item.id<b.item.id?-1:1));
 for(const {item,needs} of fit){if(equipped.length>=maxItems){rejected.push({id:item.id,reason:"limit"});continue}if([...needs].some(([k,v])=>!available.has(k)||available.get(k)<v)){rejected.push({id:item.id,reason:"slot"});continue}for(const [k,v] of needs)available.set(k,available.get(k)-v);equipped.push(item.id)}
 return {equipped,rejected,remaining:Object.fromEntries(available)};
}
