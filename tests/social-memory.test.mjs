import test from "node:test";import assert from "node:assert/strict";
import {SocialMemory} from "../lib/social-memory.mjs";import {LocalAgent} from "../lib/local-agent.mjs";
test("private context-specific trust, decay, expiry and exact replay",()=>{
 const a=new SocialMemory({capacity:2,halfLife:10,maxAge:40}),b=new SocialMemory();
 assert.equal(a.inspect("peer","route",0).trust,.5);
 assert.equal(a.verify("peer","route",1,0,2).trust,.75);
 assert.equal(a.inspect("peer","route",10).trust,2/3);
 assert.equal(a.verify("peer","stock",0,10,2).trust,.25);
 assert.equal(b.inspect("peer","route",10).trust,.5);
 const c=SocialMemory.restore(JSON.parse(JSON.stringify(a.checkpoint())));
 assert.deepEqual(a.verify("other","route",1,11),c.verify("other","route",1,11));
 assert.deepEqual(a.checkpoint(),c.checkpoint());assert.equal(a.inspect("peer","route",11).trust,.5);
 assert.equal(a.inspect("peer","stock",51).trust,.5)
});
test("explicit integration does not teach reliability merely by receiving reports",()=>{
 const memory=new SocialMemory(),sender=new LocalAgent("sender"),recipient=new LocalAgent("recipient");
 sender.observe({food:true},0);memory.verify("sender","food",1,0,8);
 const trust=memory.inspect("sender","food",1).trust,before=memory.checkpoint();
 assert.equal(recipient.receive(sender.report("food",1),1,trust),true);
 assert.deepEqual(memory.checkpoint(),before);assert.equal(recipient.view(1).facts.food,true)
});
