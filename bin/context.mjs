import {readdirSync,readFileSync,lstatSync,realpathSync} from "node:fs";
import {resolve,join,relative} from "node:path";
// Local, read-only source inventory. No network, no implicit model context injection.
const allowed=/\.(?:gd|gdshader|tscn|mjs|cjs|js|ts|py|rs|cs|cpp|h|json|md|toml|yaml|yml)$/i;
const skip=new Set([".git",".godot","node_modules","vendor","build","dist","generated","shots","assets","secrets","ci"]);
try{
 const [rootArg,query="",budgetArg="16000",...extra]=process.argv.slice(2),budget=Number(budgetArg);
 if(!rootArg||extra.length||!Number.isSafeInteger(budget)||budget<1000||budget>100000)throw Error("Usage: context.mjs ROOT QUERY [MAX_CHARS]");
 const root=realpathSync(rootArg),words=query.toLowerCase().split(/[^a-z0-9_]+/).filter(x=>x.length>1),stack=[root],found=[];
 let scanned=0,visited=0,truncated=false;
 while(stack.length&&visited<30000){
   const dir=stack.pop();for(const entry of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,"en"))){
     if(++visited>30000){truncated=true;break}
     const name=entry.name,path=join(dir,name),rel=relative(root,path).replaceAll("\\","/");
     if(entry.isSymbolicLink()||name.startsWith(".")||skip.has(name)||/secret|credential|keystore|password|token|private[_-]?key/i.test(name))continue;
     if(entry.isDirectory()){stack.push(path);continue}
     if(!entry.isFile()||!allowed.test(name)||lstatSync(path).size>512*1024)continue;
     scanned++;const text=readFileSync(path,"utf8"),lines=text.split(/\r?\n/),lower=rel.toLowerCase(),matches=[];
     let score=words.reduce((n,w)=>n+(lower.includes(w)?8:0),0);
     if(/(?:^|\/)(?:AGENTS|CLAUDE)\.md$/i.test(rel))score+=12;
     for(let i=0;i<lines.length&&matches.length<8;i++)if(words.some(w=>lines[i].toLowerCase().includes(w))){matches.push(i+1);score++}
     if(score>0)found.push({path:rel,score,lines:lines.length,matches});
   }
 }
 if(stack.length)truncated=true;
 found.sort((a,b)=>b.score-a.score||a.path.localeCompare(b.path,"en"));
 // Emit filenames/line locations only; agents retrieve narrow source slices separately.
 const result={query,scanned,truncated,estimatedTokenNote:"Character budget is not a tokenizer or actual usage measurement",files:[]};
 for(const f of found){result.files.push(f);if(JSON.stringify(result,null,2).length>budget){result.files.pop();break}}
 console.log(JSON.stringify(result,null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
