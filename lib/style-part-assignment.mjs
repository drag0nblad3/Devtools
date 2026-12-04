// Portable reference kernel; see docs/advanced-game-systems-stage2.md.
export function assignStyleParts({tokens,roles,parts,roll,maxChecks=100000}){
 const str=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 const scalar=v=>typeof v==="string"||typeof v==="boolean"||typeof v==="number"&&Number.isFinite(v);
 if(!tokens||typeof tokens!=="object"||Array.isArray(tokens)||Object.values(tokens).some(v=>!scalar(v))||!Array.isArray(roles)||roles.length>128||new Set(roles).size!==roles.length||!roles.every(str)||!Array.isArray(parts)||parts.length>10000||typeof roll!=="function"||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid style assignment");
 const ids=new Set(),by=new Map(roles.map(r=>[r,[]]));let checks=0;
 for(const p of parts){if(!str(p?.id)||ids.has(p.id)||!str(p.role)||!p.requires||typeof p.requires!=="object"||Array.isArray(p.requires)||!Object.values(p.requires).every(scalar)||!Number.isSafeInteger(p.weight)||p.weight<0)throw Error("invalid style part");ids.add(p.id);if(!by.has(p.role))continue;let match=true;for(const [k,v] of Object.entries(p.requires)){if(++checks>maxChecks)return {status:"budget",parts:[],checks:maxChecks};if(!Object.hasOwn(tokens,k)||tokens[k]!==v)match=false}if(match&&p.weight)by.get(p.role).push(p)}
 const result=[];
 for(const role of roles){const choices=by.get(role).sort((a,b)=>a.id<b.id?-1:1);if(!choices.length)return {status:"infeasible",role,parts:[],checks};const total=choices.reduce((s,p)=>s+p.weight,0);if(!Number.isSafeInteger(total)||total>4294967296)throw Error("weight overflow");let n=roll(total);if(!Number.isInteger(n)||n<0||n>=total)throw Error("invalid random receipt");let i=0;while(n>=choices[i].weight)n-=choices[i++].weight;result.push({role,id:choices[i].id})}
 return {status:"complete",parts:result,checks};
}
