import test from "node:test";import assert from "node:assert/strict";
import {ContentGrammar} from "../lib/content-grammar.mjs";import {curateContent} from "../lib/content-portfolio.mjs";
const leaf={id:"leaf",variants:[{id:"a",data:{shape:"a"}},{id:"b",when:{theme:"dark"},data:{shape:"b"}}]};
const root={id:"root",variants:[{id:"base",children:[{slot:"primary",rule:"leaf",min:2,max:4,context:{theme:"dark"}}]}]};
test("hierarchical structured generation and stable child paths",()=>{
 const a=new ContentGrammar([root,leaf]);const b=new ContentGrammar([{...root,variants:[{...root.variants[0],children:[{slot:"extra",rule:"leaf"},...root.variants[0].children]}]},leaf]);
 for(let seed=0;seed<30;seed++){
  const x=a.generate("root",{seed}),y=b.generate("root",{seed});assert.equal(x.status,"complete");assert.deepEqual(x,a.generate("root",{seed}));assert.deepEqual(x.tree.children,y.tree.children.filter(c=>c.slot==="primary"));assert.ok(x.tree.children.length>=2&&x.tree.children.length<=4)
 }
 assert.equal(a.generate("root",{maxNodes:1}).status,"budget");assert.equal(a.generate("root",{maxNodes:1}).tree,null)
});
test("recursive rule is bounded; context exclusions explicit",()=>{
 const a=new ContentGrammar([{id:"x",variants:[{id:"rec",children:[{slot:"next",rule:"x"}]}]}]);assert.equal(a.generate("x",{maxDepth:5}).status,"budget");
 const b=new ContentGrammar([{id:"x",variants:[{id:"v",when:{a:1}}]}]);assert.equal(b.generate("x").status,"no_variant")
});
test("portfolio deduplicates, filters, preserves bins and reproducibility",()=>{
 const adapter={generate:(seed,i)=>({status:i===8?"budget":"complete",content:{v:i%7}}),evaluate:c=>({valid:c.v!==0,reason:"zero",score:c.v,bin:String(c.v%2)})};
 const a=curateContent(adapter,{attempts:20,capacity:3});assert.deepEqual(a,curateContent(adapter,{attempts:20,capacity:3}));assert.equal(a.bins,2);assert.deepEqual(a.selected.map(x=>x.content.v),[6,5]);assert.equal(a.failed,1);assert.equal(a.duplicates,12);assert.equal(a.rejected["validation:zero"],1)
});
