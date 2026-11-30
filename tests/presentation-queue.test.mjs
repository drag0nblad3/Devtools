import test from "node:test";import assert from "node:assert/strict";
import {PresentationQueue} from "../lib/presentation-queue.mjs";
test("bounded playback, speed, pause, skip and cancellation",()=>{
 const q=new PresentationQueue(4),entries=[{kind:"move",duration:1},{kind:"impact",duration:0},{kind:"settle",duration:.5}];
 assert.deepEqual(q.enqueue(entries),[1,2,3]);assert.equal(q.enqueue(entries),null);
 assert.equal(q.advance(.25).active.progress,.25);q.setSpeed(2);
 const b=q.advance(.5,{budget:1});assert.equal(b.completed,1);assert.equal(b.unused,.25);
 assert.equal(q.advance(.125).active.progress,.5);q.setSpeed(0);
 assert.equal(q.advance(1).active.progress,.5);assert.equal(q.advance(0,{skip:true}).status,"complete");
 q.enqueue(entries);assert.equal(q.cancel().length,3);assert.equal(q.size,0)
});
test("positive time subdivision preserves presentation progress",()=>{
 const a=new PresentationQueue(),b=new PresentationQueue(),entries=[{kind:"a",duration:1},{kind:"b",duration:1}];
 a.enqueue(entries);b.enqueue(entries);a.advance(.5);assert.deepEqual(a.advance(.75).active,b.advance(1.25).active);
});
