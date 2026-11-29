import {readFileSync} from "node:fs";
import {createPack,verifyPack} from "../lib/pack.mjs";
try{
 const [cmd,...args]=process.argv.slice(2);
 if(cmd==="create"&&args.length===3)console.log(JSON.stringify(createPack(args[0],JSON.parse(readFileSync(args[1],"utf8")),args[2])));
 else if(cmd==="verify"&&args.length===1)console.log(JSON.stringify(verifyPack(args[0])));
 else throw Error("Usage: pack.mjs create SOURCE_ROOT RECIPE.json NEW_DIR | verify PACK_DIR");
}catch(e){console.error(e.message);process.exitCode=1;}
