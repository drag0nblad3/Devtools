import {performance} from "node:perf_hooks";
import {readFileSync} from "node:fs";
import {platform,arch,cpus} from "node:os";
import {collectBenchmarkSamples} from "../lib/benchmark-samples.mjs";
import {comparePerformance} from "../lib/performance-regression.mjs";
import {TerrainPatchHistory} from "../lib/terrain-patch-history.mjs";
import {reduceHeightfieldMesh} from "../lib/heightfield-lod.mjs";
import {meshHeightfieldChunk,chunkWindowBounds} from "../lib/heightfield-chunk-mesh.mjs";
import {createTerrainRebuildSession} from "./workshop-terrain-rebuild.mjs";
const width=257,height=257,chunkSize=32,base=new Int32Array(width*height);
function edited(){
 const h=new TerrainPatchHistory({width,height,chunkSize,heights:base,maxEntries:128});
 for(let i=0;i<128;i++){const index=1+i*2;const r=h.commit({expected:i,patch:[{index,from:0,to:3}]});if(r.status!=="committed")throw Error("edit invariant")}
 return h;
}
const editedHistory=edited(),snapshot=editedHistory.checkpoint({baseId:"flat-v1",base});
function rebuild(){
 const s=createTerrainRebuildSession({width,height,chunkSize,heights:base});
 const r=s.edit({expected:0,stamps:[{x:32,y:32,radius:0,delta:3}]});
 if(r.chunks.length!==4)throw Error("dirty baseline");
 const tasks=s.take();let vertices=0;
 for(const t of tasks){const result=s.build(t);vertices+=result.value.vertices.length;if(!s.finish(t,result).publish)throw Error("publish invariant")}
 if(vertices!==4356||s.stats().queue.dirty!==0)throw Error("mesh baseline");
 return {dirtyChunks:tasks.length,vertices};
}
const mesh=meshHeightfieldChunk({worldWidth:width,worldHeight:height,chunkSize,x:0,y:0,window:editedHistory.readWindow(chunkWindowBounds({width,height,chunkSize,x:0,y:0}))});
function lod(){
 const reduced=reduceHeightfieldMesh(mesh,{step:8});
 if(reduced.status!=="complete"||reduced.faces.length!==176)throw Error("LOD baseline");
 return reduced;
}
const counts={sourceTriangles:mesh.faces.length,lodTriangles:lod().faces.length,worldSamples:base.length,overrides:snapshot.overrides.length,journalChanges:edited().stats().storedChanges,...rebuild()};
if(counts.overrides!==128||counts.journalChanges!==128)throw Error("sparse storage baseline");
const cases=[
 {id:"sparse-edit",workload:"257x257-128-single-vertex-v1",run:edited},
 {id:"sparse-checkpoint",workload:"257x257-128-overrides-v1",run:()=>editedHistory.checkpoint({baseId:"flat-v1",base})},
 {id:"sparse-restore",workload:"257x257-128-overrides-v1",run:()=>TerrainPatchHistory.restore({baseId:"flat-v1",base,checkpoint:snapshot})},
 {id:"chunk-rebuild",workload:"257x257-four-32-cell-chunks-v1",run:rebuild},
 {id:"visual-lod",workload:"32-cell-chunk-step8-full-edges-v1",run:lod}
];
const environment={node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0]?.model??"unknown"};
const report={schema:1,environment,counts,...collectBenchmarkSamples({cases,clock:()=>performance.now(),warmups:3,repetitions:20})};
if(process.argv[2]){
 const old=JSON.parse(readFileSync(process.argv[2],"utf8"));
 if(old.schema!==1||JSON.stringify(old.environment)!==JSON.stringify(environment))throw Error("incompatible benchmark environment");
 report.comparison=comparePerformance({baseline:old.benchmarks,candidate:report.benchmarks,limits:cases.map(c=>({id:c.id,metric:"median",maxRatio:1.5,absoluteTolerance:0.25}))});
 if(!report.comparison.ok)process.exitCode=1;
}
console.log(JSON.stringify(report,null,2));
