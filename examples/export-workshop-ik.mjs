import {mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {generateIKCreature} from "./workshop-ik-creature.mjs";
import {synthesizeAmbientLayers} from "../lib/ambient-layer-synthesis.mjs";
import {encodePCM16Wave} from "../lib/pcm-wave-export.mjs";
const dir=process.argv[2];if(!dir)throw Error("Usage: export-workshop-ik.mjs NEW_DIRECTORY");
const r=generateIKCreature();if(r.summary.failedPoses||r.summary.maxFKError>1e-6)throw Error("IK validation failed");
const ambient=synthesizeAmbientLayers({seed:17,seconds:4,layers:[{gain:.5,noiseMix:.95,smoothing:.98,pan:-.3,cycles:23,modulationCycles:2},{gain:.3,noiseMix:.6,smoothing:.9,pan:.5,cycles:120,modulationCycles:3}]});
mkdirSync(dir);writeFileSync(join(dir,"ik-creature.gltf"),JSON.stringify(r.rig.gltf),{flag:"wx"});writeFileSync(join(dir,"ik-creature.bin"),r.rig.binary,{flag:"wx"});writeFileSync(join(dir,"manifest.json"),JSON.stringify({summary:r.summary,metrics:r.metrics}),{flag:"wx"});writeFileSync(join(dir,"ambience.wav"),encodePCM16Wave(ambient),{flag:"wx"});console.log(JSON.stringify({...r.summary,ambientFrames:ambient.frames,ambientPeak:ambient.peak}));
