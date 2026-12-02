// Hysteretic quality level advice from measured frame durations. Levels
// ordered lowest to highest. Required gameplay cues must not be disabled.
export class VisualQualityPolicy{
 #level;#levels;#target;#slow=0;#fast=0;#down;#up;#margin;#cooldown;#remaining=0;
 constructor({levels,initial=levels?.length-1,targetMs=1000/60,downFrames=8,upFrames=90,headroom=.7,cooldownFrames=30}){
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  if(!Array.isArray(levels)||!levels.length||levels.length>32||!levels.every(x=>typeof x==="string"&&x.length>0&&x.length<=80)||new Set(levels).size!==levels.length||!count(initial)||initial>=levels.length||!Number.isFinite(targetMs)||targetMs<=0||!count(downFrames)||!downFrames||!count(upFrames)||!upFrames||!Number.isFinite(headroom)||headroom<=0||headroom>=1||!count(cooldownFrames))throw Error("invalid quality policy");
  this.#levels=levels.slice();this.#level=initial;this.#target=targetMs;this.#down=downFrames;this.#up=upFrames;this.#margin=headroom;this.#cooldown=cooldownFrames;
 }
 get level(){return this.#levels[this.#level]}
 observe(duration){
  if(!Number.isFinite(duration)||duration<0)throw Error("invalid frame duration");
  if(this.#remaining){this.#remaining--;return {status:"cooldown",level:this.level}}
  this.#slow=duration>this.#target?this.#slow+1:0;this.#fast=duration<this.#target*this.#margin?this.#fast+1:0;
  const before=this.level;
  if(this.#slow>=this.#down&&this.#level>0)this.#level--;
  else if(this.#fast>=this.#up&&this.#level<this.#levels.length-1)this.#level++;
  if(before!==this.level){this.#slow=0;this.#fast=0;this.#remaining=this.#cooldown;return {status:"changed",from:before,level:this.level}}
  this.#slow=Math.min(this.#slow,this.#down);this.#fast=Math.min(this.#fast,this.#up);
  return {status:"stable",level:this.level};
 }
}
