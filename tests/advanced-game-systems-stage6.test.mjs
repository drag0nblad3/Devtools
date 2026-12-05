import test from "node:test";
import assert from "node:assert/strict";
import {migrateRegionMember} from "../lib/region-member-migration.mjs";
import {renderNoteTimeline} from "../lib/long-note-timeline.mjs";
import {selectNarrativeOffers} from "../lib/narrative-offer-selection.mjs";
import {runMigrationCycle} from "../examples/advanced-migrating-regions.mjs";
import {renderLongScore} from "../examples/advanced-long-score.mjs";
function verify(){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const hero={id:"hero",pinned:true,weights:{food:1}},worker={id:"worker",pinned:false,weights:{food:1}};
 const from={id:"a",revision:0,mode:"individual",totals:{food:8},roster:[hero,worker],records:[{id:"hero",values:{food:3}},{id:"worker",values:{food:5}}]};
 const to={id:"b",revision:0,mode:"aggregate",totals:{food:4},roster:[{id:"local",pinned:false,weights:{food:1}}],records:[]};
 const request={from,to,memberId:"hero",fromRevision:0,toRevision:0,authorize:()=>true};
 const moved=migrateRegionMember(request);eq(moved.status,"committed");eq(moved.from.totals,{food:5});eq(moved.to.totals,{food:7});eq(moved.to.records,[{id:"hero",values:{food:3}}]);eq(from.revision,0);
 const back=migrateRegionMember({from:moved.to,to:moved.from,memberId:"hero",fromRevision:1,toRevision:1,authorize:()=>true});eq(back.to.totals,from.totals);eq(back.to.records.find(r=>r.id==="hero"),from.records[0]);
 eq(migrateRegionMember({...request,fromRevision:1}).status,"stale");eq(migrateRegionMember({...request,authorize:()=>false}).status,"unauthorized");
 const score={notes:[{layer:"a",tick:0,duration:4,pitch:69,velocity:.5},{layer:"a",tick:0,duration:4,pitch:69,velocity:.5}],ticksPerBeat:4,bpm:120,sampleRate:8000,instruments:{a:{wave:"sine",gain:1,attack:0,release:0}},peak:.5,synthesize:s=>({samples:new Float32Array(Math.round(s.duration*s.sampleRate)).fill(.5)})};
 const r=renderNoteTimeline(score);eq(r.frames,4000);eq(r.work,8000);eq(r.peak,.5);eq(r.gainReduction,.5);eq(renderNoteTimeline({...score,maxSampleWork:7999}).status,"budget");
 const offers=[{id:"a",recipient:"hero",sponsor:"smith",conflict:"bridge",cost:2,priority:5,evidence:["damage"]},{id:"b",recipient:"hero",sponsor:"mayor",conflict:"bridge",cost:1,priority:4,evidence:["damage"]},{id:"c",recipient:"hero",sponsor:"guard",conflict:"gate",cost:1,priority:8,evidence:["secret"]}];
 eq(selectNarrativeOffers({offers,actor:"hero",known:["damage"],capacity:3}).selected.map(x=>x.id),["a"]);eq(selectNarrativeOffers({offers,actor:"hero",known:[],capacity:3}).selected,[]);
}
test("stage 6 portable contracts",verify);
test("200 mixed detail migration cycles conserve identity and stock",()=>{
 const r=runMigrationCycle();assert.equal(r.transfers,200);assert.equal(r.total,50);assert.equal(r.a.records[0].id,"hero");assert.deepEqual(runMigrationCycle(),r);
});
test("original long score exceeds single-effect limits without clipping",()=>{
 const a=renderLongScore(17),b=renderLongScore(17);
 assert.equal(a.notes.length,72);assert.equal(a.sound.frames,360000);assert.equal(a.sound.work,1080000);
 assert.ok(a.sound.peak>0&&a.sound.peak<=.850001);assert.deepEqual(a.sound.samples,b.sound.samples);assert.equal(a.sound.samples[0],0);assert.equal(a.sound.samples.at(-1),0);
});
