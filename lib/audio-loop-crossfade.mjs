// Convert an explicitly supplied interleaved float clip into a shorter
// cyclic clip using overlapping tail/head samples. No codec or playback.
export function crossfadeAudioLoop({samples,channels=1,overlapFrames,maxFrames=4000000}){
 if(!(samples instanceof Float32Array)||!Number.isSafeInteger(channels)||channels<1||channels>8||samples.length%channels!==0||!Number.isSafeInteger(overlapFrames)||overlapFrames<2||!Number.isSafeInteger(maxFrames)||maxFrames<1||samples.length/channels>maxFrames||overlapFrames*2>=samples.length/channels)throw Error("invalid loop");
 for(const x of samples)if(!Number.isFinite(x)||Math.abs(x)>1)throw Error("invalid PCM sample");
 const frames=samples.length/channels,outFrames=frames-overlapFrames,out=new Float32Array(outFrames*channels);
 // Begin in the original middle; overlap tails into the original head.
 // The end of the blend is head[overlap-1], followed cyclically by head[overlap].
 out.set(samples.subarray(overlapFrames*channels,(frames-overlapFrames)*channels));
 const base=frames-2*overlapFrames;
 for(let i=0;i<overlapFrames;i++){const a=i/(overlapFrames-1),w=a*a*(3-2*a);for(let k=0;k<channels;k++)out[(base+i)*channels+k]=samples[(frames-overlapFrames+i)*channels+k]*(1-w)+samples[i*channels+k]*w}
 return {samples:out,frames:outFrames,channels,overlapFrames};
}
