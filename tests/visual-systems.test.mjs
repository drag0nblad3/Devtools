import test from "node:test";
import assert from "node:assert/strict";
import {runModel,validateModel,compareScenarios} from "../studio/visual-systems/model.mjs";
import {templates} from "../studio/visual-systems/examples.mjs";
import {buildStandalone} from "../studio/visual-systems/build.mjs";
const s=(id,initial,capacity=100)=>({id,name:id,initial,capacity});
const p=(stock,units=1)=>({stock,units});
const f=(id,rate,priority,inputs,outputs,gate=null)=>({id,name:id,rate,priority,inputs,outputs,gate});
const m=(stocks,flows)=>({version:1,name:"Fixture",stocks,flows});
test("priority reserves opening resources atomically and does not double spend",()=>{
 const model=m([s("ore",5),s("fuel",2),s("a",0),s("b",0)],[f("low",4,0,[p("ore")],[p("b")]),f("high",3,10,[p("ore",2),p("fuel")],[p("a")])]);
 const r=runModel(model,{ticks:1});
 assert.deepEqual(r.final,{ore:0,fuel:0,a:2,b:1});
 assert.equal(r.totals[0].id,"high");assert.equal(r.totals[0].executed,2);assert.equal(r.totals[1].executed,1);
 assert.deepEqual(r.receipts[0].flows[0].limiting,[{stock:"ore",reason:"input"},{stock:"fuel",reason:"input"}]);
});
test("products and freed capacity are next-tick effects; cycles legal",()=>{
 const model=m([s("a",2,2),s("b",0,2)],[f("ab",2,1,[p("a")],[p("b")]),f("ba",2,0,[p("b")],[p("a")])]);
 const r=runModel(model,{ticks:3});assert.deepEqual(r.series.map(x=>x.stocks),[{a:2,b:0},{a:0,b:2},{a:2,b:0},{a:0,b:2}]);
 assert.ok(r.series.every(x=>x.stocks.a+x.stocks.b===2));
});
test("capacity and missing inputs prevent partial conversion",()=>{
 const model=m([s("ore",7),s("out",9,10),s("bonus",0)],[f("craft",5,0,[p("ore",2)],[p("out",2),p("bonus")])]);
 const r=runModel(model,{ticks:1});assert.deepEqual(r.final,{ore:7,out:9,bonus:0});assert.equal(r.totals[0].executed,0);
});
test("opening stock gates, scenario comparison and deterministic tie breaking",()=>{
 const model=m([s("a",0),s("b",0)],[f("make",1,0,[],[p("a")]),f("use",1,0,[p("a")],[p("b")],{stock:"a",op:"gte",threshold:1})]);
 const r=runModel(model,{ticks:2});assert.deepEqual(r.final,{a:1,b:1});assert.equal(r.totals.find(t=>t.id==="use").gateTicks,1);
 const cmp=compareScenarios(model,{ticks:2,scenarios:[{name:"More",overrides:{make:2}}]});assert.deepEqual(cmp.scenarios[0].delta,{a:2,b:0});assert.equal(model.flows[0].rate,1);
 assert.deepEqual(runModel({...model,flows:[...model.flows].reverse()},{ticks:2}),r);
});
test("reject malformed data and budgets",()=>{
 const model=m([s("a",0)],[f("make",1,0,[],[p("a")])]);
 assert.throws(()=>validateModel({...model,stocks:[s("a",101)]}));
 assert.throws(()=>validateModel({...model,flows:[f("f",1,0,[p("a")],[p("a")])]}));
 assert.throws(()=>runModel(model,{ticks:1001}));assert.throws(()=>runModel(model,{overrides:{unknown:1}}));
 assert.throws(()=>validateModel({...model,flows:[f("x",1,0,[p("missing")],[])]}));
});
test("templates satisfy invariants across ticks and offline bundle parses",()=>{
 for(const model of templates){const a=runModel(model,{ticks:100});assert.deepEqual(a,runModel(model,{ticks:100}));for(const row of a.series)for(const stock of model.stocks)assert.ok(row.stocks[stock.id]>=0&&row.stocks[stock.id]<=stock.capacity);}
 const html=buildStandalone(),script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new Function(script));assert.ok(!html.includes('src="app.mjs"'));
});
