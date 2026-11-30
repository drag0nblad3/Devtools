import {fingerprint} from "./simulation.mjs";
const id=v=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,159}$/.test(v);
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const clone=v=>structuredClone(v);
const compare=(a,b)=>a<b?-1:a>b?1:0;
function checkType(v,d){
 switch(d.type){
 case "string":return typeof v==="string"&&(d.maxLength===undefined||v.length<=d.maxLength);
 case "number":return typeof v==="number"&&Number.isFinite(v)&&(d.min===undefined||v>=d.min)&&(d.max===undefined||v<=d.max);
 case "integer":return Number.isSafeInteger(v)&&(d.min===undefined||v>=d.min)&&(d.max===undefined||v<=d.max);
 case "boolean":return typeof v==="boolean";
 case "id":case "ref":return id(v);
 case "enum":return d.values.includes(v);
 case "object":return plain(v);
 case "list":case "refs":return Array.isArray(v)&&v.length<=(d.maxLength??1024)&&v.every(x=>d.type==="refs"?id(x):checkType(x,d.items));
 default:return false;
 }
}
function validateDescriptor(d,depth=0){
 if(!plain(d)||depth>4||!["string","number","integer","boolean","id","ref","enum","object","list","refs"].includes(d.type)||d.required!==undefined&&typeof d.required!=="boolean")throw Error("invalid field descriptor");
 if(["ref","refs"].includes(d.type)&&!id(d.target))throw Error("invalid reference target");
 if(d.type==="enum"&&(!Array.isArray(d.values)||!d.values.length||d.values.some(x=>typeof x!=="string")))throw Error("invalid enum values");
 if(d.type==="list")validateDescriptor(d.items,depth+1);
 if(d.maxLength!==undefined&&(!Number.isSafeInteger(d.maxLength)||d.maxLength<0||d.maxLength>100000))throw Error("invalid length");
 for(const k of ["min","max"])if(d[k]!==undefined&&!Number.isFinite(d[k]))throw Error("invalid range");
 if(d.min!==undefined&&d.max!==undefined&&d.min>d.max)throw Error("invalid range");
}
export class ContentRegistry{
 #schemas=new Map();#types=new Map();#aliases=new Map();#revision=0;
 constructor(schemas){
  if(!Array.isArray(schemas)||!schemas.length||schemas.length>256)throw Error("invalid schemas");
  for(const s of schemas){
   if(!plain(s)||!id(s.type)||this.#schemas.has(s.type)||!plain(s.fields)||Object.keys(s.fields).length>256||s.allowExtra!==undefined&&typeof s.allowExtra!=="boolean")throw Error("invalid schema");
   for(const [key,d] of Object.entries(s.fields)){if(!id(key)||key==="id")throw Error("invalid field");validateDescriptor(d)}
   this.#schemas.set(s.type,clone(s))
  }
  function visit(d,types){if(["ref","refs"].includes(d.type)&&!types.has(d.target))throw Error("unknown schema reference target");if(d.type==="list")visit(d.items,types)}
  for(const s of this.#schemas.values())for(const d of Object.values(s.fields))visit(d,this.#schemas);
 }
 get revision(){return this.#revision}
 // Entire registry replacement is atomic; references resolved only after all types are indexed.
 replace(groups,{aliases=[],maxIssues=100}={}){
  if(!Array.isArray(groups)||groups.length>256||!Array.isArray(aliases)||aliases.length>100000||!Number.isSafeInteger(maxIssues)||maxIssues<1||maxIssues>10000)throw Error("invalid content batch");
  const types=new Map(),aliasMap=new Map(),issues=[];let total=0,count=0;
  const issue=(code,type,recordId,field)=>{total++;if(issues.length<maxIssues)issues.push({code,type,id:recordId,field})};
  for(const group of groups){
   const type=group?.type;
   if(!this.#schemas.has(type)||types.has(type)||!Array.isArray(group.records))throw Error("invalid content group");
   count+=group.records.length;if(count>100000)throw Error("content capacity");
   const map=new Map();types.set(type,map);
   for(const row of group.records){
    if(!plain(row)||!id(row.id)){issue("invalid_id",type,null,null);continue}
    if(map.has(row.id)){issue("duplicate_id",type,row.id,null);continue}
    try{fingerprint(row);map.set(row.id,clone(row))}catch{issue("invalid_data",type,row.id,null)}
   }
  }
  for(const a of aliases){
   if(!a||!this.#schemas.has(a.type)||!id(a.from)||!id(a.to)){issue("invalid_alias",null,null,null);continue}
   const map=types.get(a.type),table=aliasMap.get(a.type)??new Map();aliasMap.set(a.type,table);
   // Deliberately one hop: no cycles, chains or shadowing of live IDs.
   if(map?.has(a.from)||!map?.has(a.to)||table.has(a.from)){issue("invalid_alias",a.type,a.from,null);continue}
   table.set(a.from,a.to)
  }
  const resolve=(type,key)=>types.get(type)?.has(key)?key:aliasMap.get(type)?.get(key);
  const references=(v,d,type,row,field)=>{
   if(d.type==="ref"&&!resolve(d.target,v))issue("missing_reference",type,row,field);
   else if(d.type==="refs"){for(const key of v)if(!resolve(d.target,key))issue("missing_reference",type,row,field)}
   else if(d.type==="list")for(const x of v)references(x,d.items,type,row,field)
  };
  for(const [type,records] of types){
   const schema=this.#schemas.get(type);
   for(const [key,row] of records){
    for(const [field,d] of Object.entries(schema.fields)){
     if(!Object.hasOwn(row,field)){if(d.required!==false)issue("missing_field",type,key,field);continue}
     if(!checkType(row[field],d)){issue("wrong_type",type,key,field);continue}
     references(row[field],d,type,key,field)
    }
    if(!schema.allowExtra)for(const field of Object.keys(row))if(field!=="id"&&!Object.hasOwn(schema.fields,field))issue("unknown_field",type,key,field)
   }
  }
  if(total)return {status:"invalid",issues,total,truncated:issues.length<total,revision:this.#revision};
  if(!Number.isSafeInteger(this.#revision+1))throw Error("content revision exhausted");
  this.#types=types;this.#aliases=aliasMap;this.#revision++;
  return {status:"published",records:count,revision:this.#revision}
 }
 resolve(type,key){return this.#types.get(type)?.has(key)?key:this.#aliases.get(type)?.get(key)??null}
 get(type,key){const resolved=this.resolve(type,key);return resolved===null?null:clone(this.#types.get(type).get(resolved))}
 ids(type){return [...(this.#types.get(type)?.keys()??[])].sort(compare)}
 snapshot(){
  const groups=[...this.#types].sort((a,b)=>compare(a[0],b[0])).map(([type])=>({type,records:this.ids(type).map(key=>this.get(type,key))}));
  const aliases=[...this.#aliases].sort((a,b)=>compare(a[0],b[0])).flatMap(([type,table])=>[...table].sort((a,b)=>compare(a[0],b[0])).map(([from,to])=>({type,from,to})));
  return {groups,aliases,revision:this.#revision,hash:fingerprint({groups,aliases})}
 }
 // Explicit reference audit, including aliased targets, with no hidden rewriting.
 references(type,key){
  const row=this.get(type,key);if(row===null)return null;
  const result=[];function add(v,d,field){
   if(d.type==="ref")result.push({field,type:d.target,id:v});
   else if(d.type==="refs")for(const id of v)result.push({field,type:d.target,id});
   else if(d.type==="list")for(const x of v)add(x,d.items,field)
  }
  for(const [field,d] of Object.entries(this.#schemas.get(type).fields))if(Object.hasOwn(row,field))add(row[field],d,field);
  return result.map(r=>({...r,resolved:this.resolve(r.type,r.id)}))
 }
}
