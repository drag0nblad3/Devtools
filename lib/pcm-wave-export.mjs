// Serialize bounded interleaved float samples as little-endian PCM16 WAV.
export function encodePCM16Wave({samples,sampleRate=24000,channels=1}){
 if(!(samples instanceof Float32Array)||samples.length>32000000||!Number.isSafeInteger(sampleRate)||sampleRate<8000||sampleRate>48000||!Number.isSafeInteger(channels)||channels<1||channels>8||samples.length%channels)throw Error("invalid PCM");
 const out=new Uint8Array(44+samples.length*2),d=new DataView(out.buffer),tag=(i,s)=>{for(let j=0;j<s.length;j++)out[i+j]=s.charCodeAt(j)};
 tag(0,"RIFF");d.setUint32(4,out.length-8,true);tag(8,"WAVE");tag(12,"fmt ");d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,channels,true);d.setUint32(24,sampleRate,true);d.setUint32(28,sampleRate*channels*2,true);d.setUint16(32,channels*2,true);d.setUint16(34,16,true);tag(36,"data");d.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++){const x=samples[i];if(!Number.isFinite(x)||Math.abs(x)>1)throw Error("invalid sample");d.setInt16(44+i*2,Math.round(x*(x<0?32768:32767)),true)}return out;
}
