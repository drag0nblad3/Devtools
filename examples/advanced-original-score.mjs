import {planHarmonicProgression} from "../lib/harmonic-progression-plan.mjs";
import {voiceChordSequence} from "../lib/chord-voice-leading.mjs";
import {scheduleSynthNotes} from "../lib/note-synth-schedule.mjs";
import {synthEffect} from "../lib/audio.mjs";
import {Random} from "../lib/random.mjs";
export function renderAdvancedOriginalScore(seed=17){
 const rng=new Random(seed);
 const chords=[{id:"a",pitches:[0,4,7]},{id:"b",pitches:[0,5,9]},{id:"c",pitches:[2,7,11]}];
 const transitions=[{from:"a",to:"b",weight:2},{from:"a",to:"c",weight:1},{from:"b",to:"c",weight:1},{from:"c",to:"a",weight:1}];
 const harmony=planHarmonicProgression({chords,transitions,start:"a",length:4,roll:n=>rng.int(n)});
 const voiced=voiceChordSequence({chords:harmony.chords.map(c=>c.pitches),ranges:[{min:48,max:60},{min:52,max:65},{min:55,max:69}],initial:[48,52,55]});
 if(voiced.status!=="complete")throw Error("voicing failed");
 const notes=voiced.voicings.flatMap((v,i)=>v.map((pitch,j)=>({layer:"voice"+j,tick:i*4,duration:4,pitch,velocity:.7})));
 const instruments=Object.fromEntries([0,1,2].map(i=>["voice"+i,{wave:i===0?"triangle":"sine",gain:.2,attack:.05,release:.15}]));
 const plan=scheduleSynthNotes({notes,ticksPerBeat:4,bpm:96,instruments});
 if(plan.status!=="complete")throw Error("score scheduling failed");
 const sound=synthEffect({sampleRate:24000,duration:plan.duration,layers:plan.layers,seed,peak:.85});
 return {harmony:harmony.chords.map(c=>c.id),voicings:voiced.voicings,notes,sound};
}
