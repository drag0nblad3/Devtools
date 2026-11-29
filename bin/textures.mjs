import {mkdirSync,writeFileSync,existsSync,readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {texture} from "../lib/texture.mjs";
import {pngRGB} from "../lib/png.mjs";
try{
 const [source,dest,...extra]=process.argv.slice(2);
 if(!source||!dest||extra.length)throw Error("Usage: textures.mjs RECIPES.json NEW_DIRECTORY");
 const dir=resolve(dest),spec=JSON.parse(readFileSync(source,"utf8"));
 if(existsSync(dir)||!Array.isArray(spec.materials)||!spec.materials.length||spec.materials.length>32)throw Error("invalid output or recipes");
 const ids=new Set(),outputs=[],manifest={schema:1,materials:[]};
 for(const m of spec.materials){
   if(typeof m.id!=="string"||! /^[a-z][a-z0-9_-]{0,40}$/.test(m.id)||ids.has(m.id))throw Error("invalid material ID");
   ids.add(m.id);const t=texture(m),maps={};
   for(const [key,pixels] of Object.entries(t.maps)){const file=m.id+"_"+key+".png";maps[key]=file;outputs.push([file,pngRGB(t.width,t.height,pixels)]);}
   manifest.materials.push({id:m.id,kind:t.kind,seed:t.seed,width:t.width,height:t.height,maps,normalConvention:"OpenGL +Y",orm:"R=neutral AO,G=roughness,B=metallic"});
 }
 mkdirSync(dir,{recursive:true});
 for(const [file,data] of outputs)writeFileSync(join(dir,file),data,{flag:"wx"});
 writeFileSync(join(dir,"materials.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({materials:manifest.materials.length,maps:outputs.length}));
}catch(e){console.error(e.message);process.exitCode=1;}
