import {readFileSync,mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {normalizeClip,sampleClip} from "../lib/animation.mjs";
try{
 const [source,dest,...extra]=process.argv.slice(2);
 if(!source||!dest||extra.length)throw Error("Usage: animation.mjs CLIPS.json NEW_DIRECTORY");
 const dir=resolve(dest),spec=JSON.parse(readFileSync(source,"utf8"));
 if(existsSync(dir)||!Array.isArray(spec.clips)||!spec.clips.length||spec.clips.length>64)throw Error("invalid output or clip library");
 const clips=spec.clips.map(normalizeClip),ids=new Set();
 for(const c of clips){if(ids.has(c.id.toLowerCase()))throw Error("duplicate clip");ids.add(c.id.toLowerCase());}
 const checks=clips.flatMap(c=>[0,.23,.5,.77].map(f=>({id:c.id,time:c.duration*f,pose:sampleClip(c,c.duration*f)})));
 mkdirSync(dir,{recursive:true});
 writeFileSync(join(dir,"clips.json"),JSON.stringify({schema:1,clips,checks},null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({clips:clips.length,tracks:clips.reduce((n,c)=>n+c.tracks.length,0),samples:checks.length}));
}catch(e){console.error(e.message);process.exitCode=1;}
