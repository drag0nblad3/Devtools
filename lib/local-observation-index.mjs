// Revisioned local subscriptions. Changes wake only interested agents;
// no assumption that the observation is correct or globally available.
export class LocalObservationIndex{
 #topics=new Map();#agents=new Map();#revisions=new Map();#capacity;#size=0;
 constructor(capacity=1000000){if(!Number.isSafeInteger(capacity)||capacity<1||capacity>10000000)throw Error("invalid subscriptions");this.#capacity=capacity}
 #tag(x){return typeof x==="string"&&x.length>0&&x.length<=160}
 subscribe(agent,topic){if(!this.#tag(agent)||!this.#tag(topic))throw Error("invalid subscription");const current=this.#topics.get(topic);if(current?.has(agent))return true;if(this.#size>=this.#capacity)return false;if(!current)this.#topics.set(topic,new Set());if(!this.#agents.has(agent))this.#agents.set(agent,new Set());this.#topics.get(topic).add(agent);this.#agents.get(agent).add(topic);this.#size++;return true}
 unsubscribe(agent,topic){const s=this.#topics.get(topic);if(!s?.delete(agent))return false;const a=this.#agents.get(agent);a.delete(topic);if(!a.size)this.#agents.delete(agent);if(!s.size)this.#topics.delete(topic);this.#size--;return true}
 removeAgent(agent){const list=[...(this.#agents.get(agent)??[])];for(const t of list)this.unsubscribe(agent,t);return list.length}
 publish(topic,revision){if(!this.#tag(topic)||!Number.isSafeInteger(revision)||revision<0)throw Error("invalid observation");const prior=this.#revisions.get(topic);if(prior!==undefined&&revision<=prior)return [];if(prior===undefined&&this.#revisions.size>=this.#capacity)throw Error("revision capacity");this.#revisions.set(topic,revision);return [...(this.#topics.get(topic)??[])].sort()}
 forgetTopic(topic){if(this.#topics.has(topic))return false;return this.#revisions.delete(topic)}
 snapshot(){return {capacity:this.#capacity,subscriptions:[...this.#topics].flatMap(([topic,agents])=>[...agents].map(agent=>({agent,topic}))),revisions:[...this.#revisions].map(([topic,revision])=>({topic,revision}))}}
 static restore(s){if(!s||!Array.isArray(s.subscriptions)||!Array.isArray(s.revisions))throw Error("invalid observation snapshot");const x=new LocalObservationIndex(s.capacity);if(s.subscriptions.length>s.capacity||s.revisions.length>s.capacity)throw Error("observation capacity");for(const a of s.subscriptions){if(x.#topics.get(a.topic)?.has(a.agent)||!x.subscribe(a.agent,a.topic))throw Error("duplicate subscription")}for(const r of s.revisions){if(x.#revisions.has(r.topic))throw Error("duplicate revision");x.publish(r.topic,r.revision)}return x}
}
