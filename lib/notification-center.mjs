// Caller-clocked notification aggregation. Coalescing replaces only matching
// keys within a time window. UI rendering and authoritative events are separate.
const tag=v=>typeof v==="string"&&v.length>0&&v.length<=160,qty=v=>Number.isFinite(v)&&v>=0;
export class NotificationCenter{
 #rows=[];#serial=0;#time=0;#capacity;#window;
 constructor({capacity=64,mergeWindow=1}={}){if(!Number.isSafeInteger(capacity)||capacity<1||capacity>10000||!qty(mergeWindow))throw Error("invalid notification center");this.#capacity=capacity;this.#window=mergeWindow}
 #advance(now){if(!qty(now)||now<this.#time)throw Error("nonmonotonic notification clock");this.#time=now;this.#rows=this.#rows.filter(r=>r.expires>now)}
 publish({now,key,text,priority=0,duration=3,amount=1}){
  if(!tag(key)||typeof text!=="string"||!text||text.length>2000||!Number.isFinite(priority)||!qty(duration)||duration===0||!Number.isFinite(amount)||!Number.isFinite(now+duration))throw Error("invalid notification");
  this.#advance(now);const found=this.#rows.find(r=>r.key===key&&now-r.updated<=this.#window);
  if(found){if(!Number.isFinite(found.amount+amount)||!Number.isSafeInteger(found.count+1))throw Error("notification overflow");found.amount+=amount;found.count++;found.text=text;found.priority=Math.max(found.priority,priority);found.updated=now;found.expires=Math.max(found.expires,now+duration);return {status:"merged",id:found.id}}
  const next={id:this.#serial+1,key,text,priority,amount,count:1,created:now,updated:now,expires:now+duration};
  if(!Number.isSafeInteger(next.id))throw Error("notification identity exhausted");
  let evicted=null;if(this.#rows.length>=this.#capacity){const worst=[...this.#rows].sort((a,b)=>a.priority-b.priority||a.updated-b.updated||a.id-b.id)[0];if(priority<worst.priority)return {status:"rejected"};this.#rows=this.#rows.filter(r=>r.id!==worst.id);evicted=worst.id}
  this.#serial=next.id;this.#rows.push(next);return {status:"added",id:next.id,evicted};
 }
 visible({now,limit=8}){if(!Number.isSafeInteger(limit)||limit<0||limit>10000)throw Error("invalid notification limit");this.#advance(now);return this.#rows.slice().sort((a,b)=>b.priority-a.priority||b.updated-a.updated||b.id-a.id).slice(0,limit).map(r=>({...r}))}
 dismiss(id){const n=this.#rows.length;this.#rows=this.#rows.filter(r=>r.id!==id);return n!==this.#rows.length}
}
