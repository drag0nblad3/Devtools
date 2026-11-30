import test from "node:test";
import assert from "node:assert/strict";
import {InputOwnership,GestureTracker} from "../lib/input-ownership.mjs";
test("modal generation invalidates gestures and back only closes top",()=>{
 const m=new InputOwnership(),g=new GestureTracker();
 g.down(0,[0,0],0);const a=m.push("menu"),b=m.push("dialog",{back:"consume"});
 assert.equal(m.pop(a),false);assert.equal(m.back().status,"consumed");
 assert.deepEqual(g.sync(m.generation,1),[{kind:"cancel",mode:"pending"}]);
 assert.deepEqual(g.up(0,[0,0],2),[]);assert.equal(m.allows(null,0),false);
 assert.equal(m.pop(b),true);assert.equal(m.back().status,"closed");assert.equal(m.owner,null);
});
test("tap drag hold and pinch never emit accidental release taps",()=>{
 const g=new GestureTracker({slop:5,holdMs:100});
 g.down(0,[0,0],0);assert.equal(g.up(0,[1,0],10).at(-1).kind,"tap");
 g.down(0,[0,0],20);assert.deepEqual(g.move(0,[10,0],30).map(x=>x.kind),["drag_start","drag"]);assert.equal(g.up(0,[10,0],40).at(-1).kind,"drag_end");
 g.down(0,[0,0],50);assert.deepEqual(g.up(0,[0,0],150).map(x=>x.kind),["hold"]);
 g.down(0,[0,0],160);g.down(1,[10,0],161);assert.equal(g.move(1,[20,0],162)[0].scale,2);
 assert.equal(g.up(1,[20,0],163).at(-1).kind,"pinch_end");assert.deepEqual(g.up(0,[0,0],164),[]);
});
