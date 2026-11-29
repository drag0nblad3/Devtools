// Small deterministic simulation used only to exercise parallel execution.
export default {
 create:(_rng,seed)=>({seed,position:0,steps:0}),
 step:(s,rng)=>({...s,position:s.position+rng.int(7)-3,steps:s.steps+1}),
 done:s=>s.steps===100,
 invariant:s=>Number.isInteger(s.position)&&s.steps<=100,
 metrics:s=>({score:s.position,steps:s.steps})
};
