import {readFileSync} from "node:fs";
import {compareReports} from "../lib/regression.mjs";
try{
 const [a,b,r,...extra]=process.argv.slice(2);
 if(!a||!b||!r||extra.length)throw Error("Usage: regression.mjs BASELINE.json CURRENT.json RULES.json");
 const read=p=>JSON.parse(readFileSync(p,"utf8"));
 const result=compareReports(read(a),read(b),read(r));console.log(JSON.stringify(result,null,2));
 if(!result.ok)process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=2;}
