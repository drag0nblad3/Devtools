import {partitionRuleSources} from "./rule-source-partition.mjs";
import {compileRuleProgram} from "./declarative-rule-program.mjs";
// Serialized source packet, validated by the existing compiler on every load.
export function compileEventRuleProgram(source){
 const packet=partitionRuleSources(source);
 const events=new Map(packet.events.map(e=>[e.event,compileRuleProgram(e.program)]));
 return Object.freeze({
  packet:()=>JSON.parse(JSON.stringify(packet)),
  dependencies:event=>[...(events.get(event)?.dependencies??[])],
  evaluate(event,context,options){
   if(typeof event!=="string"||!event||!context||typeof context!=="object"||Array.isArray(context))throw Error("invalid event context");
   return events.has(event)?events.get(event).evaluate(event,context,options):{status:"complete",intents:[]};
  }
 });
}
export function loadEventRuleProgram(packet){
 if(packet?.version!==1||!Array.isArray(packet.events)||packet.events.length>1000)throw Error("invalid packet");
 const facts=new Map(),operations=new Map(),rules=[],seen=new Set();
 for(const e of packet.events){
  if(typeof e?.event!=="string"||seen.has(e.event)||!e.program||!Array.isArray(e.program.rules)||!e.program.rules.length||e.program.rules.some(r=>r.event!==e.event))throw Error("invalid packet event");seen.add(e.event);
  for(const [k,v] of Object.entries(e.program.facts??{})){if(facts.has(k)&&facts.get(k)!==v)throw Error("fact conflict");facts.set(k,v)}
  for(const [k,v] of Object.entries(e.program.operations??{})){const s=JSON.stringify(Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)));if(operations.has(k)&&operations.get(k)!==s)throw Error("operation conflict");operations.set(k,s)}
  rules.push(...e.program.rules);if(rules.length>1000)throw Error("too many rules");
 }
 return compileEventRuleProgram({facts:Object.fromEntries(facts),operations:Object.fromEntries([...operations].map(([k,v])=>[k,JSON.parse(v)])),rules});
}
