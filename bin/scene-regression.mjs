import {readFileSync,statSync} from "node:fs";
import {runSceneRegression} from "../lib/scene-regression.mjs";
try{
 const [root,plan,engine="godot",...extra]=process.argv.slice(2);
 if(!root||!plan||extra.length||statSync(plan).size>1024*1024)throw Error("Usage: scene-regression.mjs PROJECT PLAN.json [GODOT]");
 const result=runSceneRegression(root,JSON.parse(readFileSync(plan,"utf8")),{godot:engine});
 console.log(JSON.stringify(result,null,2));if(!result.ok)process.exitCode=1
}catch(e){console.error(String(e?.message??e).slice(0,500));process.exitCode=2}
