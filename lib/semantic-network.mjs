import {solveContent} from "./constraint-content.mjs";
const id=x=>typeof x==="string"&&x.length>0&&x.length<=120;
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const tags=x=>Array.isArray(x)&&x.length<=64&&x.every(id)&&new Set(x).size===x.length;
const fits=(have,all,none)=>all.every(x=>have.has(x))&&none.every(x=>!have.has(x));
// Generate an attributed, possibly asymmetric relationship graph over explicit
// entities. Each unordered pair has exactly one variant (or no relationship).
export function generateRelationships({entities,types,quotas=[],pins=[],allowEmpty=true},options={}){
 if(!Array.isArray(entities)||entities.length<2||entities.length>32||!Array.isArray(types)||!types.length||types.length>127||!Array.isArray(quotas)||quotas.length>64||!Array.isArray(pins)||pins.length>496||typeof allowEmpty!=="boolean")throw Error("invalid relationship specification");
 const people=new Map();
 for(const e of entities){if(!id(e?.id)||people.has(e.id)||!tags(e.tags??[]))throw Error("invalid entity");people.set(e.id,new Set(e.tags??[]))}
 const ordered=[...people.keys()].sort(),seen=new Set(),variants=[],byVariant=new Map();
 if(allowEmpty){variants.push({id:"empty",weight:1});byVariant.set("empty",null)}
 for(const t of types){
  if(!id(t?.id)||seen.has(t.id)||!int(t.weight??1,1,1000000)||typeof(t.symmetric??false)!=="boolean"||!tags(t.fromAll??[])||!tags(t.fromNone??[])||!tags(t.toAll??[])||!tags(t.toNone??[])||!id(t.forward??t.id)||!id(t.reverse??t.id))throw Error("invalid relationship type");
  seen.add(t.id);
  for(const flipped of (t.symmetric?[false]:[false,true])){
   const key=JSON.stringify([t.id,flipped]);if(key.length>160)throw Error("relationship ID too long");
   variants.push({id:key,weight:t.weight??1});byVariant.set(key,{type:t.id,flipped,forward:t.forward??t.id,reverse:t.reverse??t.id,fromAll:t.fromAll??[],fromNone:t.fromNone??[],toAll:t.toAll??[],toNone:t.toNone??[],symmetric:t.symmetric??false})
  }
 }
 const pairs=[],variables=[],pairMap=new Map();
 for(let i=0;i<ordered.length;i++)for(let j=i+1;j<ordered.length;j++){
  const a=ordered[i],b=ordered[j],key=String(pairs.length),domain=[];
  for(const v of variants){
   const t=byVariant.get(v.id);
   if(!t){domain.push(v.id);continue}
   const x=people.get(t.flipped?b:a),y=people.get(t.flipped?a:b);
   if(fits(x,t.fromAll,t.fromNone)&&fits(y,t.toAll,t.toNone)&&(!t.symmetric||fits(y,t.fromAll,t.fromNone)&&fits(x,t.toAll,t.toNone)))domain.push(v.id)
  }
  const pair={a,b,key,domain};pairs.push(pair);pairMap.set(JSON.stringify([a,b]),pair)
 }
 const pinned=new Set();
 for(const p of pins){
  if(!p||!people.has(p.from)||!people.has(p.to)||p.from===p.to||p.type!==null&&!seen.has(p.type))throw Error("invalid relationship pin");
  const pair=pairMap.get(JSON.stringify([p.from,p.to].sort()));
  if(pinned.has(pair.key))throw Error("duplicate relationship pin");pinned.add(pair.key);
  pair.domain=pair.domain.filter(k=>{const v=byVariant.get(k);return p.type===null?v===null:v?.type===p.type&&(v.symmetric||(v.flipped?pair.b:pair.a)===p.from)})
 }
 // Quotas count the number of pair relationships incident on an entity or
 // all pairs. Optional endpoint role counts require orientation-specific scopes.
 const limits=[];
 for(const q of quotas){
  if(!q||q.entity!==undefined&&!people.has(q.entity)||q.type!==undefined&&!seen.has(q.type)||!int(q.min??0,0,496)||!int(q.max??496,q.min??0,496))throw Error("invalid relationship quota");
  const scope=pairs.filter(p=>q.entity===undefined||p.a===q.entity||p.b===q.entity).map(p=>p.key);
  const costs=Object.fromEntries(variants.filter(v=>{const t=byVariant.get(v.id);return t&&(q.type===undefined||t.type===q.type)}).map(v=>[v.id,1]));
  limits.push({scope,costs,min:q.min??0,max:q.max??496})
 }
 for(const p of pairs){if(!p.domain.length)return {status:"unsatisfiable",relationships:null,work:0,nodes:0,backtracks:0};variables.push({id:p.key,domain:p.domain})}
 const {assignment,...stats}=solveContent({values:variants,variables,limits},{propagation:"dirty",...options});
 if(!assignment)return {...stats,relationships:null};
 const relationships=[];
 for(const row of assignment){
  const v=byVariant.get(row.value);if(!v)continue;
  const p=pairs[Number(row.id)],from=v.flipped?p.b:p.a,to=v.flipped?p.a:p.b;
  relationships.push({from,to,type:v.type,forward:v.forward,reverse:v.reverse})
 }
 return {...stats,relationships}
}
