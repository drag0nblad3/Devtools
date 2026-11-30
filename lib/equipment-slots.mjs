import {fingerprint} from "./simulation.mjs";
const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
function tags(v){if(!Array.isArray(v)||v.length>128||v.some(x=>!id(x))||new Set(v).size!==v.length)throw Error("invalid tags");return v.slice().sort()}
export class EquipmentSlots{
 #slots=new Map();#items=new Map();#occupied=new Map();#revision=0;#hash;
 constructor(slots,items){
  if(!Array.isArray(slots)||slots.length>256||!Array.isArray(items)||items.length>10000)throw Error("invalid equipment definitions");
  for(const s of slots){if(!id(s?.id)||this.#slots.has(s.id))throw Error("invalid slot");this.#slots.set(s.id,{id:s.id,all:tags(s.all??[]),any:tags(s.any??[]),none:tags(s.none??[])})}
  for(const i of items){if(!id(i?.id)||this.#items.has(i.id))throw Error("invalid item");this.#items.set(i.id,{id:i.id,tags:tags(i.tags??[])})}
  this.#hash=fingerprint({slots:[...this.#slots.values()],items:[...this.#items.values()]})
 }
 get revision(){return this.#revision}
 #fits(slot,item){const s=this.#slots.get(slot),i=this.#items.get(item);return !!s&&!!i&&s.all.every(t=>i.tags.includes(t))&&(!s.any.length||s.any.some(t=>i.tags.includes(t)))&&!s.none.some(t=>i.tags.includes(t))}
 view(){return [...this.#slots.keys()].map(slot=>({slot,item:this.#occupied.get(slot)??null}))}
 plan(changes){
  if(!Array.isArray(changes)||!changes.length||changes.length>this.#slots.size)return {status:"invalid",revision:this.#revision};
  const next=new Map(this.#occupied),seen=new Set();
  for(const c of changes){
   if(!this.#slots.has(c?.slot)||seen.has(c.slot)||c.item!==null&&!this.#fits(c.slot,c.item))return {status:"invalid",revision:this.#revision};
   seen.add(c.slot);if(c.item===null)next.delete(c.slot);else next.set(c.slot,c.item)
  }
  const unique=new Set();for(const item of next.values()){if(unique.has(item))return {status:"duplicate_item",revision:this.#revision};unique.add(item)}
  return {status:"ready",revision:this.#revision,slots:[...this.#slots.keys()].map(slot=>({slot,item:next.get(slot)??null}))}
 }
 commit(changes,expectedRevision=this.#revision){
  if(expectedRevision!==this.#revision)return {status:"stale",revision:this.#revision};
  const p=this.plan(changes);if(p.status!=="ready")return p;
  if(!Number.isSafeInteger(this.#revision+1))throw Error("equipment revision exhausted");
  if(fingerprint(p.slots)!==fingerprint(this.view())){this.#occupied=new Map(p.slots.filter(x=>x.item!==null).map(x=>[x.slot,x.item]));this.#revision++}
  return {status:"committed",revision:this.#revision,slots:this.view()}
 }
 checkpoint(){return {version:1,definitions:this.#hash,revision:this.#revision,slots:this.view()}}
 restore(saved){
  if(saved?.version!==1||saved.definitions!==this.#hash||!Number.isSafeInteger(saved.revision)||saved.revision<0||!Array.isArray(saved.slots)||saved.slots.length!==this.#slots.size)return false;
  if(!saved.slots.length){this.#revision=saved.revision;return true}
  const p=this.plan(saved.slots);if(p.status!=="ready")return false;
  this.#occupied=new Map(p.slots.filter(x=>x.item!==null).map(x=>[x.slot,x.item]));this.#revision=saved.revision;return true
 }
}
