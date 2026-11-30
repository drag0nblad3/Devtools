import {writeFileSync} from 'node:fs';
import {buildRouteRibbon} from '../lib/route-ribbon.mjs';
import {buildJunctionPatch} from '../lib/junction-patch.mjs';
const junction=buildJunctionPatch({center:[0,1,0],radius:3,approaches:[{id:'east',direction:[1,0],width:2},{id:'north',direction:[0,-1],width:2},{id:'west',direction:[-1,0],width:2},{id:'south',direction:[0,1],width:2}]});
const mouth=junction.mouths.find(m=>m.id==='east');
const ribbon=buildRouteRibbon({points:[mouth.center,[9,3,0]],width:2});
writeFileSync(process.argv[2]??'godot-lab/route-surfaces.json',JSON.stringify({junction,ribbon}));
