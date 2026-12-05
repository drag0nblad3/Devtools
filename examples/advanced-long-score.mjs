import {planHarmonicProgression} from "../lib/harmonic-progression-plan.mjs";
import {voiceChordSequence} from "../lib/chord-voice-leading.mjs";
import {renderNoteTimeline} from "../lib/long-note-timeline.mjs";
import {synthEffect} from "../lib/audio.mjs";
import {Random} from "../lib/random.mjs";
export function renderLongScore(seed=17){
 const rng=new Random(seed),chords=[{id:"a",pitches:[0,4,7]},{id:"b",pitches:[0,5,9]},{id:"c",pitches:[2,7,11]}];
 const harmony=planHarmonicProgression({chords,transitions:[{from:"a",to:"b",weight:2},{from:"a",to:"c",weight:1},{from:"b",to:"c",weight:1},{from:"c",to:"a",weight:1}],start:"a",length:24,roll:n=>rng.int(n)});
 if(harmony.status!=="complete")throw Error("harmony");
 const voiced=voiceChordSequence({chords:harmony.chords.map(c=>c.pitches),ranges:[{min:48,max:60},{min:52,max:65},{min:55,max:69}],initial:[48,52,55]});
 if(voiced.status!=="complete")throw Error("voicing");
 const notes=voiced.voicings.flatMap((v,i)=>v.map((pitch,j)=>({layer:"voice"+j,tick:i*4,duration:4,pitch,velocity:.6})));
 const instruments=Object.fromEntries([0,1,2].map(i=>["voice"+i,{wave:i===0?"triangle":"sine",gain:.25,attack:.05,release:.2}]));
 const sound=renderNoteTimeline({notes,ticksPerBeat:4,bpm:96,instruments,sampleRate:24000,synthesize:synthEffect});
 if(sound.status!=="complete")throw Error("render "+sound.status);
 return {notes,voicings:voiced.voicings,sound};
}
