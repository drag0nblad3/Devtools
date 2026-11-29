import {readFileSync,mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {synthEffect} from "../lib/audio.mjs";
import {pcm16Wav} from "../lib/wav.mjs";
try{
 const [source,dest,...extra]=process.argv.slice(2);
 if(!source||!dest||extra.length)throw Error("Usage: audio.mjs RECIPES.json NEW_DIRECTORY");
 const dir=resolve(dest),spec=JSON.parse(readFileSync(source,"utf8"));
 if(existsSync(dir)||!Array.isArray(spec.effects)||!spec.effects.length||spec.effects.length>64)throw Error("invalid output or effects");
 const outputs=[],manifest={schema:1,effects:[]},ids=new Set();
 for(const e of spec.effects){
   if(typeof e.id!=="string"||! /^[a-z][a-z0-9_-]{0,40}$/.test(e.id)||ids.has(e.id))throw Error("invalid effect ID");
   ids.add(e.id);const a=synthEffect(e),file=e.id+".wav",bytes=pcm16Wav(a.samples,a.sampleRate);
   outputs.push([file,bytes]);manifest.effects.push({id:e.id,file,duration:a.duration,sampleRate:a.sampleRate,peak:a.peak,rms:a.rms,gainReduction:a.gainReduction,bytes:bytes.length});
 }
 mkdirSync(dir,{recursive:true});
 for(const [file,data] of outputs)writeFileSync(join(dir,file),data,{flag:"wx"});
 writeFileSync(join(dir,"audio.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({effects:manifest.effects.length,seconds:manifest.effects.reduce((n,e)=>n+e.duration,0)}));
}catch(e){console.error(e.message);process.exitCode=1;}
