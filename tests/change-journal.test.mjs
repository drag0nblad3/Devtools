import test from "node:test";
import assert from "node:assert/strict";
import {ChangeJournal} from "../lib/change-journal.mjs";
test("coalesced dirty IDs support independent cursors and repeated edits",()=>{
 const j=new ChangeJournal(5);j.mark(["a","b","a"]);const r=j.revision;
 j.mark(["a","c"]);assert.deepEqual(j.since(0).ids,["b","a","c"]);assert.deepEqual(j.since(r).ids,["a","c"]);
 assert.deepEqual(j.since(j.revision).ids,[]);
});
test("evicted dirty revisions require explicit rescan, not silent omission",()=>{
 const j=new ChangeJournal(2);j.mark(["a"]);j.mark(["b"]);j.mark(["c"]);
 assert.equal(j.since(0).status,"rescan");assert.deepEqual(j.since(1).ids,["b","c"]);
 const r=j.revision;j.mark(["x","y","z"]);assert.equal(j.since(r).status,"rescan");
 assert.throws(()=>j.mark(["x",null]));assert.equal(j.revision,r+1);
});
