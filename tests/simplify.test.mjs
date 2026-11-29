import {test} from "node:test";
import assert from "node:assert/strict";
import {simplify} from "../lib/simplify.mjs";
import {inspect,buildMesh} from "../lib/geometry.mjs";
function cylinder(n=16,rings=5){
 const vertices=[],faces=[],smooth=[];
 for(let j=0;j<rings;j++)for(let i=0;i<n;i++){const a=2*Math.PI*i/n;vertices.push([Math.cos(a),j/(rings-1)*2,Math.sin(a)])}
 const add=(a,b,c,s)=>{faces.push([a,b,c]);smooth.push(s)};
 for(let j=0;j<rings-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=b+n,d=a+n;add(a,c,b,1);add(a,d,c,1);}
 const bot=vertices.length,top=bot+1,last=(rings-1)*n;vertices.push([0,0,0],[0,2,0]);for(let i=0;i<n;i++){const b=(i+1)%n;add(bot,i,b,0);add(top,last+b,last+i,0);}
 return {vertices,faces,smooth};
}
const sample=simplify(cylinder(24,7),{targetTriangles:140,maxDeviation:.2});
test("reduces closed cylinder",()=>assert.ok((()=>sample.report.triangles<sample.report.originalTriangles*.8)()));
test("preserves cap feature vertices",()=>assert.ok((()=>{const m=cylinder(12,4),r=simplify(m,{targetTriangles:40});return m.vertices.slice(0,12).every(v=>r.mesh.vertices.some(w=>v.every((x,i)=>x===w[i])))})()));
test("deterministic",()=>assert.ok((()=>JSON.stringify(simplify(cylinder(12,4),{targetTriangles:50}))===JSON.stringify(simplify(cylinder(12,4),{targetTriangles:50})))()));
test("zero displacement limit",()=>assert.ok((()=>simplify(cylinder(12,4),{targetTriangles:30,maxDeviation:0}).report.collapses===0)()));
test("target not overshot",()=>assert.ok((()=>simplify(cylinder(12,4),{targetTriangles:51}).report.triangles>=51)()));
test("reject open mesh",()=>assert.ok((()=>{const m=cylinder(12,4);m.faces.pop();try{simplify(m,{targetTriangles:30});return false}catch{return true}})()));
test("bounded representative displacement",()=>assert.ok((()=>sample.report.maxRepresentativeDeviation<=sample.report.deviationLimit)()));
test("input untouched",()=>assert.ok((()=>{const m=cylinder(12,4),before=JSON.stringify(m);simplify(m,{targetTriangles:50});return JSON.stringify(m)===before})()));
test("closed output topology",()=>assert.ok(inspect(sample.mesh).ok));
test("beveled profile",()=>{const m=buildMesh({segments:24,rings:[{y:0,rx:1,rz:1},{y:.15,rx:.8,rz:.8},{y:.5,rx:.7,rz:.7},{y:1,rx:.65,rz:.65},{y:1.5,rx:.55,rz:.55},{y:2,rx:.4,rz:.4}]});const r=simplify(m,{targetTriangles:180});assert.ok(inspect(r.mesh).ok);assert.ok(r.report.triangles<m.faces.length);});
