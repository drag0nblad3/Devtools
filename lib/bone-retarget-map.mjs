// Explicit skeleton semantic-role mapping. Report compatible hierarchy and
// scale ratios; does not generate animation transforms or skin weights.
export function mapSkeletonRoles({source,target,roles}){
 const t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(source)||source.length>10000||!Array.isArray(target)||target.length>10000||!Array.isArray(roles)||roles.length>10000)throw Error("invalid skeleton");
 function index(bones){const ids=new Map(),byRole=new Map();for(const b of bones){if(!b||!t(b.id)||ids.has(b.id)||b.parent!==null&&!t(b.parent)||!t(b.role)||byRole.has(b.role)||!Number.isFinite(b.length)||b.length<=0)throw Error("invalid bone");ids.set(b.id,b);byRole.set(b.role,b)}
  for(const b of bones){if(b.parent!==null&&!ids.has(b.parent))throw Error("unknown parent");let p=b,visited=new Set();while(p){if(visited.has(p.id))throw Error("cyclic skeleton");visited.add(p.id);p=p.parent===null?null:ids.get(p.parent)}}return {ids,byRole}}
 const a=index(source),b=index(target),seen=new Set(),mapping=[],missing=[];
 for(const role of roles){if(!t(role)||seen.has(role))throw Error("invalid role");seen.add(role);const x=a.byRole.get(role),y=b.byRole.get(role);if(!x||!y){missing.push(role);continue}const ap=x.parent===null?null:a.ids.get(x.parent).role,bp=y.parent===null?null:b.ids.get(y.parent).role,scale=y.length/x.length;if(!Number.isFinite(scale))throw Error("scale overflow");mapping.push({role,source:x.id,target:y.id,scale,parentCompatible:ap===bp})}
 return {mapping,missing,compatible:!missing.length&&mapping.every(x=>x.parentCompatible)};
}
