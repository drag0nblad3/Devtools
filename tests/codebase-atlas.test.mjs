import test from "node:test";
import assert from "node:assert/strict";
import {buildDevelopmentIndex,allowedSourcePath,analyzeDevelopmentIndex} from "../lib/development-index.mjs";
import {buildHealth,checkIndex,compareIndexes} from "../studio/codebase-atlas/health.mjs";
import {sampleIndex,collect} from "../studio/codebase-atlas/sources.mjs";
import {buildStandalone} from "../studio/codebase-atlas/build.mjs";
test("atlas demo identifies real indexed cycle, large file and impacted test",()=>{
 const index=sampleIndex(),h=buildHealth(index);
 assert.equal(h.summary.indexed,7);
 assert.deepEqual(h.components,[["src/combat.ts","src/effects.ts"]]);
 assert.equal(h.rows.find(x=>x.path==="src/legacy.ts").lines,520);
 assert.ok(h.rows.find(x=>x.path==="src/legacy.ts").reasons.includes("large file"));
 assert.equal(h.rows.find(x=>x.path==="src/combat.ts").incoming,4);
 assert.ok(h.unresolved.includes("src/ai.ts"));
 assert.ok(analyzeDevelopmentIndex({index,changed:["src/combat.ts"]}).tests.includes("tests/combat.test.ts"));
 assert.ok(h.boundaries.some(x=>x.from==="tests"&&x.to==="src"));
});
test("JSX and TSX included; source and docs are distinguished",()=>{
 assert.ok(allowedSourcePath("src/Board.tsx"));
 assert.ok(allowedSourcePath("src/Board.jsx"));
 const index=buildDevelopmentIndex({files:[{path:"src/Board.tsx",source:"export function Board(){}"}]});
 assert.equal(index.files[0].type,"source");
});
test("deep graph, self-cycle, duplicate references and unknown targets",()=>{
 const files=Array.from({length:3000},(_,i)=>({path:"src/"+i+".ts",type:"source",lines:1,chars:1,revision:"a",symbols:[],terms:[],dependencies:i===2999?["src/2999.ts","outside.ts"]:["src/"+(i+1)+".ts","src/"+(i+1)+".ts"]}));
 const h=buildHealth({version:1,files,omitted:[],complete:false});
 assert.equal(h.summary.edges,3000);
 assert.deepEqual(h.components,[["src/2999.ts"]]);
 assert.equal(h.summary.complete,false);
 assert.deepEqual(h.unresolved,["outside.ts"]);
});
test("baseline differences do not claim deletion on partial scope",()=>{
 const old=sampleIndex(),cur={...old,complete:false,files:old.files.filter(x=>x.path!=="src/ui.ts").map(x=>x.path==="src/main.ts"?{...x,lines:x.lines+1}:x)};
 const diff=compareIndexes(cur,old);
 assert.equal(diff.comparableCoverage,false);
 assert.ok(diff.rows.some(x=>x.path==="src/ui.ts"&&x.state==="not in current"));
 assert.ok(diff.rows.some(x=>x.path==="src/main.ts"&&x.delta===1));
 assert.throws(()=>checkIndex({...old,files:[old.files[0],old.files[0]]}),/Malformed/);
});
test("collector filters secrets, respects capacity, bounds concurrency and reports failures",async()=>{
 const entries=Array.from({length:510},(_,i)=>({path:"src/"+String(i).padStart(3,"0")+".ts",size:100}));
 entries.push({path:"secrets/password.ts",size:1});
 let active=0,peak=0,read=0;
 const index=await collect(entries,async e=>{read++;active++;peak=Math.max(peak,active);await Promise.resolve();active--;if(e.path.endsWith("001.ts"))throw Error("read");return "export const x=1";});
 assert.equal(read,500);assert.equal(peak,6);assert.equal(index.files.length,499);assert.equal(index.complete,false);
 assert.equal(index.omitted.length,11);
 assert.ok(!index.files.some(x=>x.path.includes("secrets")));
});
test("collector cancellation and binary rejection",async()=>{
 const entries=[{path:"src/a.ts",size:20}];
 const index=await collect(entries,async()=>String.fromCharCode(0));
 assert.equal(index.files.length,0);assert.equal(index.omitted[0].reason,"non-text");
 const c=new AbortController();c.abort();
 await assert.rejects(collect(entries,async()=>"",{signal:c.signal}),{name:"AbortError"});
});
test("standalone HTML contains the complete application and parses as JavaScript",()=>{
 const html=buildStandalone();
 assert.ok(html.includes("Codebase Atlas"));
 assert.ok(!html.includes('src="app.mjs"'));
 assert.ok(!html.includes('href="style.css"'));
 const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
 const nodes=new Map();
 const element=()=>({children:[],style:{},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items}});
 const doc={createElement:element,getElementById(id){if(!nodes.has(id))nodes.set(id,Object.assign(element(),{value:({large:"500",fanout:"12",fanin:"15",filter:"",sort:"priority"})[id]??""}));return nodes.get(id)}};
 assert.doesNotThrow(()=>new Function("document",script)(doc));
 assert.match(nodes.get("status").textContent,/Synthetic demonstration loaded/);
 assert.equal(nodes.get("files").children.length,6);
});

test("extensionless resolution is unique and refreshed when the indexed target changes",()=>{
 const a={path:"src/app.tsx",source:'import {foo} from "./foo";'};
 const f={path:"src/foo.ts",source:"export const foo=1"};
 const j={path:"src/foo.js",source:"export const foo=1"};
 const deps=i=>i.files.find(x=>x.path===a.path).dependencies;
 const one=buildDevelopmentIndex({files:[a,f]});
 assert.deepEqual(deps(one),["src/foo.ts"]);
 const two=buildDevelopmentIndex({files:[a,f,j],previous:one});
 assert.deepEqual(deps(two),["src/foo"]);
 const three=buildDevelopmentIndex({files:[a,j],previous:two});
 assert.deepEqual(deps(three),["src/foo.js"]);
 assert.equal(three.reused,2);
});
