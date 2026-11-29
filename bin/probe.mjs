import {readFileSync} from "node:fs";
import {compareProbe} from "../lib/probe.mjs";
try{
 const [before,after,...extra]=process.argv.slice(2);
 if(!before||!after||extra.length)throw Error("Usage: probe.mjs BEFORE.json AFTER.json");
 console.log(JSON.stringify(compareProbe(JSON.parse(readFileSync(before,"utf8")),JSON.parse(readFileSync(after,"utf8"))),null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
