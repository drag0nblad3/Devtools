import {test} from "node:test";
import assert from "node:assert/strict";
import {selectFoothold} from "../lib/foothold-selection.mjs";
import {admitSupportSteps} from "../lib/support-step-admission.mjs";
import {gateAssetRelease} from "../lib/asset-release-gate.mjs";
import {blendAnimationPoses} from "../lib/animation-pose-blend.mjs";
import {auditUVOverlap} from "../lib/uv-overlap-audit.mjs";
import {unwrapCurvedStrip} from "../lib/curved-strip-uv.mjs";
import {auditMeshTopology} from "../lib/asset-topology-audit.mjs";
import {buildLimbMesh} from "../lib/limb-mesh.mjs";
test("foothold selection rejects slopes, outside samples and unreachable targets",()=>{
 const terrain={width:4,height:3,heights:new Float64Array([0,0,0,3,0,0,0,3,0,0,0,3])};
 const args={terrain,origin:[.5,1,.5],desired:[1,0,.5],pole:[0,1,0],upper:.75,lower:.75,candidates:[{id:"good",position:[1,0,.5]},{id:"far",position:[1.9,0,1.9]},{id:"steep",position:[2.5,0,.5]},{id:"outside",position:[4,0,.5]}]};
 const r=selectFoothold(args);assert.equal(r.selected.id,"good");assert.deepEqual(r.results.map(x=>x.status),["eligible","unreachable","steep","outside"]);assert.equal(selectFoothold({...args,maxCandidates:1}).status,"budget");
});
test("support admission allows one lift but defers subsequent destabilizing lifts",()=>{
 const contacts=[{id:"a",position:[-1,-1]},{id:"b",position:[1,-1]},{id:"c",position:[1,1]},{id:"d",position:[-1,1]},{id:"e",position:[0,-2]}],requests=[{id:"e",priority:2},{id:"a",priority:1}];
 const r=admitSupportSteps({contacts,requests,center:[0,0],minMargin:.2});assert.deepEqual(r.admitted,["e"]);assert.deepEqual(r.receipts.map(x=>x.status),["admitted","deferred"]);assert.equal(admitSupportSteps({contacts,requests,center:[0,0],maxChecks:0}).status,"budget");
});
test("asset release requires matching revision, settings and complete evidence",()=>{
 const assets=[{id:"mesh",revision:"v2",requires:[{id:"uv",settings:"strict"},{id:"render",settings:"mobile"}]}],uv={asset:"mesh",check:"uv",revision:"v2",settings:"strict",status:"pass"},render={asset:"mesh",check:"render",revision:"v2",settings:"mobile",status:"pass"};
 assert.equal(gateAssetRelease({assets,evidence:[uv,render]}).ok,true);assert.deepEqual(gateAssetRelease({assets,evidence:[uv]}).assets[0].checks.map(c=>c.status),["pass","missing"]);assert.equal(gateAssetRelease({assets,evidence:[uv,{...render,revision:"v1"}]}).assets[0].checks[1].status,"incompatible");assert.equal(gateAssetRelease({assets,evidence:[uv,{...render,status:"incomplete"}]}).ok,false);
});
test("pose blend matches stable IDs and handles equivalent opposite quaternion signs",()=>{
 const a=[{id:"a",translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]},{id:"b",translation:[0,1,0],rotation:[0,0,0,1],scale:[1,1,1]}],b=[{...a[1],rotation:[0,0,0,-1]},{...a[0],translation:[2,0,0],rotation:[0,0,1,0]}];
 const r=blendAnimationPoses({a,b,weight:.5});assert.deepEqual(r.bones[0].translation,[1,0,0]);assert.ok(Math.abs(r.bones[0].rotation[2]-Math.SQRT1_2)<1e-12);assert.deepEqual(r.bones[1].rotation,[0,0,0,1]);assert.equal(blendAnimationPoses({a,b,weight:0,maxBones:1}).status,"budget");
});
test("closed swept source and seam-aware side UVs pass independent checks but missing render blocks release",()=>{
 const source=buildLimbMesh({rings:[{center:[0,0,0],radius:.3},{center:[0,1,0],radius:.25},{center:[0,2,0],radius:.15}],segments:8});
 const topology=auditMeshTopology({...source,requireClosed:true}),side=unwrapCurvedStrip({rings:[0,1,2].map(i=>source.positions.slice(i*8,(i+1)*8))}),uv=auditUVOverlap(side.mesh);
 assert.equal(topology.ok,true);assert.equal(uv.ok,true);assert.equal(side.mesh.positions.length,27);
 const assets=[{id:"limb",revision:"fixture1",requires:[{id:"topology",settings:"closed"},{id:"uv",settings:"side"},{id:"render",settings:"godot"}]}],evidence=[{asset:"limb",check:"topology",revision:"fixture1",settings:"closed",status:topology.ok?"pass":"fail"},{asset:"limb",check:"uv",revision:"fixture1",settings:"side",status:uv.ok?"pass":"fail"}];
 const r=gateAssetRelease({assets,evidence});assert.equal(r.ok,false);assert.deepEqual(r.assets[0].checks.map(x=>x.status),["pass","pass","missing"]);
});
