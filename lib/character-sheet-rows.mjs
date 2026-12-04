// Portable reference kernel; see docs/advanced-game-systems-stage4.md.
export function buildSheetRows({sections,values,expanded,revision}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,scalar=v=>typeof v==="string"||typeof v==="boolean"||typeof v==="number"&&Number.isFinite(v);
 if(!Array.isArray(sections)||sections.length>128||!values||typeof values!=="object"||Array.isArray(values)||!Array.isArray(expanded)||!expanded.every(id)||!Number.isSafeInteger(revision)||revision<0)throw Error("invalid sheet");
 const open=new Set(expanded),seen=new Set(),rows=[];
 for(const s of sections){if(!id(s?.id)||seen.has(s.id)||!id(s.label)||!Array.isArray(s.fields)||s.fields.length>256)throw Error("invalid section");seen.add(s.id);
  const fields=new Set();for(const f of s.fields){if(!id(f?.id)||fields.has(f.id)||!id(f.label)||!id(f.key)||!["number","string","boolean"].includes(f.type)||typeof f.optional!=="boolean")throw Error("invalid field");fields.add(f.id)}
  rows.push({id:JSON.stringify(["section",s.id]),kind:"section",label:s.label,expanded:open.has(s.id),revision});
  if(!open.has(s.id))continue;
  for(const f of s.fields){const present=Object.hasOwn(values,f.key),v=present?values[f.key]:null;if(!present&&f.optional)continue;if(present&&(!scalar(v)||typeof v!==f.type))throw Error("invalid field value");rows.push({id:JSON.stringify(["field",s.id,f.id]),kind:"field",label:f.label,value:v,missing:!present,revision})}
 }
 if([...open].some(x=>!seen.has(x)))throw Error("unknown section");
 return rows;
}
