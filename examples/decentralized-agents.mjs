import {LocalAgent} from "../lib/local-agent.mjs";
import {sense,ReportQueue} from "../lib/perception.mjs";
import assert from "node:assert/strict";
// Minimal abstract fixture: no game-specific rules. Only a sees the disturbance.
const agents={a:new LocalAgent("a",{weights:{curiosity:2,caution:1}}),b:new LocalAgent("b",{weights:{curiosity:1,caution:2}}),c:new LocalAgent("c",{weights:{curiosity:2,caution:1}})};
const disturbance={id:"disturbance",position:[3,0,0],facts:{disturbance:true}};
const poses={a:[0,0,0],b:[20,0,0],c:[30,0,0]};
for(const [id,a] of Object.entries(agents)){
 const r=sense({id,position:poses[id],forward:[1,0,0]},[disturbance],{range:5});
 for(const o of r.observations)a.observe(o.facts,0);
}
const policy=view=>({goals:[
 {id:"investigate",legal:view.facts.disturbance===true,features:{curiosity:1,caution:0},target:{investigated:true}},
 {id:"withdraw",legal:view.facts.disturbance===true,features:{curiosity:0,caution:1},target:{safe:true}},
 {id:"wait",legal:view.facts.disturbance!==true,features:{curiosity:.1,caution:.1},target:{waiting:true}}
],actions:[
 {id:"approach",requires:{disturbance:true},effects:{investigated:true},cost:1},
 {id:"leave",requires:{disturbance:true},effects:{safe:true},cost:1},
 {id:"hold",requires:{},effects:{waiting:true},cost:1}
]});
const first=Object.fromEntries(Object.entries(agents).map(([id,a])=>[id,a.decide(0,policy)]));
assert.deepEqual(Object.values(first).map(r=>r.action),["approach","hold","hold"]);
for(const [id,a] of Object.entries(agents))a.cancel(first[id].token);
const queue=new ReportQueue();queue.send(agents.a,"b","disturbance",0,{delay:2,trust:.8});
queue.deliver(1,id=>agents[id]);assert.equal(agents.b.view(1).facts.disturbance,undefined);
queue.deliver(2,id=>agents[id]);
const next=Object.fromEntries(Object.entries(agents).map(([id,a])=>[id,a.decide(2,policy)]));
assert.deepEqual(Object.values(next).map(r=>r.action),["approach","leave","hold"]);
console.log(JSON.stringify({before:Object.fromEntries(Object.entries(first).map(([id,r])=>[id,r.action])),afterReport:Object.fromEntries(Object.entries(next).map(([id,r])=>[id,r.action])),untoldAgentKnows:false}));
