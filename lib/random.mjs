// Portable, explicitly seeded PRNG. State may be checkpointed.
export class Random {
 constructor(seed){if(!Number.isSafeInteger(seed))throw Error("invalid seed");this.state=seed>>>0}
 nextUint(){this.state=(Math.imul(this.state,1664525)+1013904223)>>>0;return this.state}
 next(){return this.nextUint()/4294967296}
 int(max){
  if(!Number.isSafeInteger(max)||max<1||max>4294967296)throw Error("invalid integer range");
  const limit=Math.floor(4294967296/max)*max;let x;do{x=this.nextUint()}while(x>=limit);return x%max;
 }
}
