export function pcm16Wav(samples,sampleRate){
 if(!(samples instanceof Float32Array)||!samples.length||samples.length>480000||!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>48000)throw Error("invalid PCM");
 const size=samples.length*2,out=Buffer.alloc(44+size);
 out.write("RIFF",0);out.writeUInt32LE(36+size,4);out.write("WAVE",8);out.write("fmt ",12);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(sampleRate,24);out.writeUInt32LE(sampleRate*2,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write("data",36);out.writeUInt32LE(size,40);
 for(let i=0;i<samples.length;i++){const v=samples[i];if(!Number.isFinite(v)||v< -1.000001||v>1.000001)throw Error("invalid PCM sample");out.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(v*32767))),44+i*2);}
 return out;
}
