import {readFileSync,statSync} from "node:fs";
import {ContentRegistry} from "../lib/content-registry.mjs";
const MAX_BYTES=32*1024*1024;
function read(path){
 if(statSync(path).size>MAX_BYTES)throw Error("content file exceeds size limit");
 const bytes=readFileSync(path);
 if(bytes.length>MAX_BYTES)throw Error("content file exceeds size limit");
 return JSON.parse(bytes.toString("utf8"))
}
try{
 const [schemaPath,contentPath,rawLimit="100",...extra]=process.argv.slice(2);
 if(!schemaPath||!contentPath||extra.length)throw Error("Usage: content-check.mjs SCHEMA.json CONTENT.json [MAX_ISSUES]");
 const schemas=read(schemaPath),data=read(contentPath),registry=new ContentRegistry(schemas);
 const result=registry.replace(data.groups,{aliases:data.aliases??[],maxIssues:Number(rawLimit)});
 if(result.status==="published")console.log(JSON.stringify({...result,hash:registry.snapshot().hash},null,2));
 else{console.log(JSON.stringify(result,null,2));process.exitCode=1}
}catch(e){console.error(String(e?.message??e).slice(0,500));process.exitCode=1}
