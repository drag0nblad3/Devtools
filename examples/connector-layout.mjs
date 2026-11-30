import {cutFloorOpenings} from "../lib/floor-openings.mjs";
import {writeFileSync} from "node:fs";
const width=10,height=6,cells=Array(width*height).fill(1),openings=[{id:"flight",x:0,y:1,width:7,height:3}],anchors=[{id:"upper",x:7,y:2},{id:"far",x:8,y:4}];
const cut=cutFloorOpenings({width,height,cells,openings,anchors});
if(cut.status!=="complete")throw Error("connector floor failed");
if(process.argv.length!==3)throw Error("Usage: connector-layout.mjs OUTPUT.json");
writeFileSync(process.argv[2],JSON.stringify({width,height,full:cells,upper:cut.cells,regions:cut.regions,removed:cut.removed,anchors,start:[1,0,2.5],finish:[7,2,2.5],stairWidth:1.2,maxRise:.25,minTread:.5},null,2)+"\n",{flag:"wx"});
