import test from "node:test";import assert from "node:assert/strict";
import {renderContentGallery} from "../lib/content-gallery.mjs";
test("actual grid and RGB previews, safe text and exact output size",()=>{
 const cards=[{id:"<script>",title:"A & B",seed:3,previews:[{kind:"grid",label:'" map',width:2,height:2,cells:[0,1,1,1],colors:["#000000","#ffffff"]},{kind:"rgb",label:"pixels",width:1,height:1,pixels:new Uint8Array([255,0,0])}],metrics:{note:"<img src=x>"}}];
 const a=renderContentGallery({title:"Review",cards});assert.equal(a.bytes,Buffer.byteLength(a.html));assert.equal(a.cards,1);assert.ok(a.html.includes("data:image/png;base64,iVBOR"));assert.ok(a.html.includes("&lt;script&gt;")&&a.html.includes("&lt;img src=x&gt;")&&a.html.includes("A &amp; B"));assert.ok(!a.html.includes("<script>"));assert.throws(()=>renderContentGallery({title:"Review",cards,maxBytes:1024}),/budget/);assert.throws(()=>renderContentGallery({title:"Review",cards:[{...cards[0],previews:[{...cards[0].previews[0],colors:["red","blue"]}]}]}),/grid/)
});
