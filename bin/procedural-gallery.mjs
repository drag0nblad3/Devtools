import {readFileSync,writeFileSync,statSync} from "node:fs";
import {renderContentGallery} from "../lib/content-gallery.mjs";
import {generateMaterialFamily} from "../lib/material-family.mjs";
try{
 const [source,output,...extra]=process.argv.slice(2);
 if(!source||!output||extra.length||statSync(source).size>64*1024*1024)throw Error("Usage: procedural-gallery.mjs PORTFOLIO.json NEW.html");
 const portfolio=JSON.parse(readFileSync(source,"utf8"));
 if(!Array.isArray(portfolio.selected)||!portfolio.selected.length||portfolio.selected.length>64)throw Error("invalid example portfolio");
 const cards=portfolio.selected.map((c,i)=>{
  const l=c.content.layout,roles=c.content.roles,mask=l.floor.slice();
  for(const room of l.rooms){const role=roles.find(r=>Number(r.id)===room.id)?.value;if(!role)continue;const [x,y]=room.center;mask[y*l.width+x]=role==="destination"?2:role==="resource"?3:4}
  return {id:"layout-"+i,title:"Layout "+(i+1),seed:c.seed,hash:c.hash,previews:[{kind:"grid",label:"Realized floor plan and role centers",width:l.width,height:l.height,cells:mask,colors:["#171d26","#a0b4b7","#d8a64a","#61ae91","#6e98ce"]}],metrics:{score:c.score,bin:c.bin,rooms:l.rooms.length,floorRegions:l.floorRegions.length,wallRegions:l.wallRegions.length,witness:c.content.solvability.witness.length}}
 });
 const family=generateMaterialFamily({seed:17,size:64,palette:{surface:[108,124,139],trim:[156,114,72],wear:[68,72,76]},materials:[{id:"surface",kind:"metal",color:"surface",variants:3,variation:.15,wear:{color:"wear",coverage:.35}},{id:"trim",kind:"wood",color:"trim",variants:2,variation:.1}]});
 for(const m of family.materials)cards.push({id:m.id,title:m.material+" / "+m.variant,seed:m.seed,previews:["albedo","normal","orm","wear"].map(key=>({kind:"rgb",label:key,width:m.width,height:m.height,pixels:m.maps[key]})),metrics:{kind:m.kind,coverage:m.coverage.toFixed(3),base:m.base.join(", ")}});
 const gallery=renderContentGallery({title:"Procedural content review",cards});
 writeFileSync(output,gallery.html,{flag:"wx"});console.log(JSON.stringify({cards:gallery.cards,bytes:gallery.bytes,output}));
}catch(e){console.error(String(e?.message??e));process.exitCode=1}
