import test from "node:test";import assert from "node:assert/strict";
import {ProceduralFields} from "../lib/procedural-fields.mjs";import {placeContent} from "../lib/content-placement.mjs";
test("independent environmental channels and seamless lattice boundaries",()=>{
 const c=[{id:"height",frequency:.03,octaves:4,warp:2},{id:"wet",frequency:.05,octaves:3}],a=new ProceduralFields(7,c,[{id:"low",ranges:[{channel:"height",max:.4}]},{id:"other",priority:-1,ranges:[]}]),b=new ProceduralFields(7,[...c,{id:"extra",frequency:.1}]);
 const left=a.lattice({origin:[-8,-4],width:9,height:9,spacing:.3}),right=a.lattice({origin:[0,-4],width:9,height:9,spacing:.3});
 for(let j=0;j<9;j++)assert.deepEqual(left.cells[j*9+8],right.cells[j*9]);
 for(let i=-10;i<10;i++){const x=a.sample(i,i*2),y=b.sample(i,i*2);assert.equal(x.fields.height,y.fields.height);assert.equal(x.fields.wet,y.fields.wet);assert.ok(Object.values(x.fields).every(v=>v>=0&&v<=1));assert.ok(["low","other"].includes(x.region))}
});
test("mixed footprints, restricted zones, quotas and budget",()=>{
 const sites=Array.from({length:100},(_,i)=>({id:String(i),at:[i%10,Math.floor(i/10)],tags:[i%2?"a":"b"]})),types=[{id:"large",radius:.75,min:4,max:6,cost:3,all:["a"]},{id:"small",radius:.3,min:5,max:20,cost:1,all:["b"]}],spec={sites,types,obstacles:[{at:[0,0],radius:1}],budget:30,seed:8};
 const a=placeContent(spec);assert.equal(a.status,"complete");assert.deepEqual(a,placeContent({...spec,sites:[...sites].reverse()}));assert.ok(a.spent<=30);assert.equal(new Set(a.placed.map(p=>p.site)).size,a.placed.length);
 for(const [i,p] of a.placed.entries()){assert.equal(Number(p.site)%2,p.type==="large"?1:0);assert.ok(Math.hypot(...p.at)>=p.radius+1);for(const q of a.placed.slice(0,i))assert.ok(Math.hypot(p.at[0]-q.at[0],p.at[1]-q.at[1])>=p.radius+q.radius-1e-12)}
 assert.equal(placeContent({...spec,budget:0}).status,"shortfall");assert.equal(placeContent({...spec,maxChecks:1}).status,"budget")
});
