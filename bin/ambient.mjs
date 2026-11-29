import {readFileSync,mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {ambientLoop} from "../lib/ambient.mjs";
import {pcm16Wav} from "../lib/wav.mjs";
try{
 const [source,dest,...extra]=process.argv.slice(2);
 if(!source||!dest||extra.length)throw Error("Usage: ambient.mjs RECIPES.json NEW_DIRECTORY");
 const dir=resolve(dest),spec=JSON.parse(readFileSync(source,"utf8"));
 if(existsSync(dir)||!Array.isArray(spec.loops)||!spec.loops.length||spec.loops.length>32)throw Error("invalid output or loops");
 const outputs=[],manifest={schema:1,loops:[]},ids=new Set();
 for(const item of spec.loops){
  if(typeof item.id!=="string"||! /^[a-z][a-z0-9_-]{0,40}$/.test(item.id)||ids.has(item.id))throw Error("invalid loop ID");
  ids.add(item.id);const a=ambientLoop(item),file=item.id+".wav",bytes=pcm16Wav(a.samples,a.sampleRate);
  const {samples,...report}=a;outputs.push([file,bytes]);manifest.loops.push({id:item.id,file,...report,loopBegin:0,loopEnd:samples.length,bytes:bytes.length});
 }
 mkdirSync(dir,{recursive:true});for(const [file,data] of outputs)writeFileSync(join(dir,file),data,{flag:"wx"});
 writeFileSync(join(dir,"ambient.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({loops:manifest.loops.length,seconds:manifest.loops.reduce((n,r)=>n+r.duration,0)}));
}catch(e){console.error(e.message);process.exitCode=1;}
