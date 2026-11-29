import {test} from "node:test";
import assert from "node:assert/strict";
import {summarize,compareProbe} from "../lib/probe.mjs";
function fixture(){return {case:"gate",renderer:"gl_compatibility",width:800,height:800,seed:7,camera:"fixed",samples:30,warmup:10,metrics:Object.fromEntries(["mesh_nodes","surfaces","triangles","draw_calls","render_objects","render_primitives","frame_ms_p50","frame_ms_p95","frame_ms_p99"].map(k=>[k,10]))}}
test("nearest rank percentiles",()=>assert.ok((()=>summarize(Array.from({length:100},(_,i)=>i+1)).p95===95)()));
test("single sample",()=>assert.ok((()=>summarize([3]).p99===3)()));
test("reject nonfinite",()=>assert.ok((()=>{try{summarize([0,NaN]);return false}catch{return true}})()));
test("matching probe",()=>assert.ok((()=>{const a=fixture(),b=fixture();b.metrics.draw_calls=4;return compareProbe(a,b).changes.draw_calls.percent===-60})()));
test("reject different renderer",()=>assert.ok((()=>{const a=fixture(),b=fixture();b.renderer="mobile";try{compareProbe(a,b);return false}catch{return true}})()));
test("reject incomplete metadata",()=>assert.ok((()=>{const a=fixture(),b=fixture();delete a.camera;try{compareProbe(a,b);return false}catch{return true}})()));
test("reject invalid metric",()=>assert.ok((()=>{const a=fixture(),b=fixture();b.metrics.frame_ms_p95=Infinity;try{compareProbe(a,b);return false}catch{return true}})()));
