import {EventAgenda} from "./event-agenda.mjs";
import {sealCheckpoint,openCheckpoint} from "./checkpoint-format.mjs";
// Sparse keyed actor wake queue; one scheduled event per actor, no full scan.
// Drained actors are caller-owned until explicitly scheduled again.
export class ActorAgenda{
 #agenda;#ids=new Map();#capacity;#now=0;
 constructor(capacity=100000){this.#agenda=new EventAgenda(capacity);this.#capacity=capacity}
 schedule(actor,due,priority=0){
  if(typeof actor!=="string"||!actor||actor.length>160||!Number.isSafeInteger(due)||due<this.#now||!Number.isSafeInteger(priority))throw Error("invalid wake");
  const prior=this.#ids.get(actor);
  if(prior!==undefined){if(!this.#agenda.reschedule(prior,due,{priority}))throw Error("missing wake");return true}
  const id=this.#agenda.add("actor",due,{actor},{priority});if(id===null)return false;this.#ids.set(actor,id);return true;
 }
 invalidate(actor,priority=0){return this.schedule(actor,this.#now,priority)}
 cancel(actor){const id=this.#ids.get(actor);if(id===undefined)return false;if(!this.#agenda.cancel(id))throw Error("missing wake");this.#ids.delete(actor);return true}
 drain(tick,budget=100){const r=this.#agenda.drain(tick,budget);this.#now=tick;const ready=r.events.map(e=>{if(this.#ids.get(e.payload.actor)!==e.id)throw Error("wake mismatch");this.#ids.delete(e.payload.actor);return {actor:e.payload.actor,due:e.due,priority:e.priority}});return {ready,pending:r.pending,dueRemaining:r.dueRemaining,nextDue:r.nextDue}}
 peek(){return this.#agenda.peek()?.due??null}
 checkpoint(){return sealCheckpoint("actor-agenda",1,{capacity:this.#capacity,now:this.#now,agenda:this.#agenda.checkpoint()})}
 static restore(packet){const s=openCheckpoint(packet,"actor-agenda",1),a=new ActorAgenda(s.capacity);a.#agenda=EventAgenda.restore(s.agenda);const inner=openCheckpoint(s.agenda,"event-agenda",1);if(inner.capacity!==s.capacity||inner.now!==s.now)throw Error("agenda metadata mismatch");a.#now=s.now;for(const e of inner.events){const actor=e.payload?.actor;if(e.kind!=="actor"||typeof actor!=="string"||!actor||actor.length>160||a.#ids.has(actor))throw Error("invalid wake checkpoint");a.#ids.set(actor,e.id)}return a}
}
