// Dense numeric component storage. IDs are stable, row indices are not.
const label=s=>typeof s==="string"&&s.length>0&&s.length<=120;
const valid=n=>Number.isFinite(n);
export class EntityTable{
 #names;#bits=new Map();#columns=new Map();#masks;#ids;#rows=new Map();#count=0;#serial=0;#capacity;#revision=0;
 constructor(components,{capacity=10000}={}){
  if(!Array.isArray(components)||!components.length||components.length>30||components.some(n=>!label(n))||new Set(components).size!==components.length||!Number.isSafeInteger(capacity)||capacity<1||capacity>1000000||capacity*components.length>10000000)throw Error("invalid entity schema");
  this.#names=components.slice();this.#capacity=capacity;this.#ids=new Float64Array(capacity);this.#masks=new Uint32Array(capacity);
  components.forEach((n,i)=>{this.#bits.set(n,1<<i);this.#columns.set(n,new Float64Array(capacity))})
 }
 get size(){return this.#count}
 get revision(){return this.#revision}
 #entries(values){
  if(!values||![Object.prototype,null].includes(Object.getPrototypeOf(values)))throw Error("invalid components");
  const entries=Object.entries(values);
  for(const [k,v] of entries)if(!this.#bits.has(k)||!valid(v))throw Error("invalid component "+k);
  return entries
 }
 create(values={}){
  const entries=this.#entries(values);if(this.#count>=this.#capacity)return null;
  if(!Number.isSafeInteger(this.#serial+1))throw Error("entity IDs exhausted");
  const id=++this.#serial,row=this.#count++;
  this.#rows.set(id,row);this.#ids[row]=id;this.#masks[row]=0;
  for(const [k,v] of entries){this.#columns.get(k)[row]=v;this.#masks[row]|=this.#bits.get(k)}
  this.#revision++;return id
 }
 remove(id){
  const row=this.#rows.get(id);if(row===undefined)return false;
  const last=--this.#count;this.#rows.delete(id);
  if(row!==last){const moved=this.#ids[last];this.#ids[row]=moved;this.#rows.set(moved,row);this.#masks[row]=this.#masks[last];for(const col of this.#columns.values())col[row]=col[last]}
  this.#ids[last]=0;this.#masks[last]=0;this.#revision++;return true
 }
 has(id,name){const r=this.#rows.get(id);return r!==undefined&&this.#bits.has(name)&&(this.#masks[r]&this.#bits.get(name))!==0}
 get(id,name){return this.has(id,name)?this.#columns.get(name)[this.#rows.get(id)]:undefined}
 set(id,values){
  const entries=this.#entries(values),row=this.#rows.get(id);if(row===undefined)return false;
  if(entries.length){for(const [k,v] of entries){this.#columns.get(k)[row]=v;this.#masks[row]|=this.#bits.get(k)}this.#revision++}
  return true
 }
 unset(id,name){
  if(!this.has(id,name))return false;
  const r=this.#rows.get(id);this.#masks[r]&=~this.#bits.get(name);this.#revision++;return true
 }
 #mask(names){if(!Array.isArray(names)||names.some(n=>!this.#bits.has(n)))throw Error("unknown query component");return names.reduce((m,n)=>m|this.#bits.get(n),0)}
 query(required=[],{exclude=[],cursor=0,budget=this.#capacity,revision=this.#revision}={}){
  if(revision!==this.#revision)return {status:"stale",revision:this.#revision};
  if(!Number.isSafeInteger(cursor)||cursor<0||cursor>this.#count||!Number.isSafeInteger(budget)||budget<1)throw Error("invalid entity query");
  const mask=this.#mask(required),not=this.#mask(exclude),end=Math.min(this.#count,cursor+budget),ids=[];
  for(let i=cursor;i<end;i++)if((this.#masks[i]&mask)===mask&&(this.#masks[i]&not)===0)ids.push(this.#ids[i]);
  return {status:end===this.#count?"complete":"pending",ids,cursor:end,scanned:end-cursor,revision:this.#revision}
 }
 // Detached snapshot of selected columns; use a revision-bound query for incremental scanning.
 read(id){
  const row=this.#rows.get(id);if(row===undefined)return null;
  return Object.fromEntries(this.#names.filter(n=>this.has(id,n)).map(n=>[n,this.#columns.get(n)[row]]))
 }
}
