import {assembleModules} from "../lib/modular-attachments.mjs";
import {writeFileSync} from "node:fs";
const socket=(id,position,normal)=>({id,type:"joint",position,normal,up:[0,1,0]});
const catalog=[{id:"block",bounds:{min:[-.5,-.5,-.5],max:[.5,.5,.5]},sockets:[socket("front",[0,0,.5],[0,0,1]),socket("back",[0,0,-.5],[0,0,-1]),socket("right",[.5,0,0],[1,0,0]),socket("left",[-.5,0,0],[-1,0,0])]}];
const result=assembleModules({catalog,root:{id:"root",part:"block"},attachments:[
 {id:"a",parent:"root",socket:"front",childSocket:"back",turns:[0]},
 {id:"b",parent:"a",socket:"front",childSocket:"back",turns:[0]},
 {id:"c",parent:"root",socket:"right",childSocket:"left",turns:[1]}
],seed:7});
if(result.status!=="complete")throw Error("modular fixture failed");
if(process.argv.length!==3)throw Error("Usage: node examples/modular-assembly.mjs OUTPUT.json");
writeFileSync(process.argv[2],JSON.stringify(result,null,2)+"\n",{flag:"wx"});
