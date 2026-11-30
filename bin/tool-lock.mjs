import {readFileSync} from "node:fs";
import {createToolLock,auditToolLock} from "../lib/tool-lock.mjs";
try{
 const [command,root,revision,...args]=process.argv.slice(2);
 if(command==="create"&&args.length)console.log(JSON.stringify(createToolLock(root,args,revision),null,2));
 else if(command==="audit"&&(args.length===1||args.length===2)){
  const result=auditToolLock(root,JSON.parse(readFileSync(args[0],"utf8")),{revision,destination:args[1]??null});
  console.log(JSON.stringify(result,null,2));if(!result.ok)process.exitCode=1
 }else throw Error("Usage: tool-lock.mjs create ROOT COMMIT ROOT_FILE... | audit ROOT COMMIT LOCK_JSON [DESTINATION]");
}catch(e){console.error(e.message);process.exitCode=1}
