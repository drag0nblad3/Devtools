import {meshHeightfieldChunk} from "./heightfield-chunk-mesh.mjs";
// Trusted pure numeric task for the existing parallel-map worker pool.
export default function buildHeightfieldMesh(input){return meshHeightfieldChunk(input)}
