import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const id=s=>typeof s==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,159}$/.test(s);
const version=n=>Number.isSafeInteger(n)&&n>=1;
const copy=v=>structuredClone(v);
// Consumers own component capture, dependencies, and application of a restored world.
export class SaveManifest {
 #game;#schemas=new Map();
 constructor(game,schemas){
  if(!id(game)||!Array.isArray(schemas)||!schemas.length||schemas.length>1024)throw Error("invalid save manifest schema");
  this.#game=game;
  for(const s of schemas){
   if(!s||!id(s.id)||this.#schemas.has(s.id)||!version(s.version)||typeof s.validate!=="function"||typeof(s.required??true)!=="boolean")throw Error("invalid component schema");
   const migrations=new Map();
   for(const m of s.migrations??[]){
    if(!version(m.from)||m.from>=s.version||migrations.has(m.from)||typeof m.apply!=="function")throw Error("invalid migration");
    migrations.set(m.from,m.apply)
   }
   this.#schemas.set(s.id,{version:s.version,required:s.required??true,validate:s.validate,migrations})
  }
 }
 #validate(id,state,schema){
  // Validation must not mutate the candidate or have external side effects.
  if(schema.validate(copy(state))!==true)throw Error("invalid component "+id)
 }
 capture(components,{sequence=0}={}){
  if(!Number.isSafeInteger(sequence)||sequence<0||!Array.isArray(components)||components.length>1024)throw Error("invalid save capture");
  const seen=new Set(),out=[];
  for(const c of components){
   const schema=this.#schemas.get(c?.id);
   if(!schema||seen.has(c.id))throw Error("unknown or duplicate component");
   seen.add(c.id);this.#validate(c.id,c.state,schema);out.push({id:c.id,version:schema.version,state:copy(c.state)})
  }
  for(const [id,s] of this.#schemas)if(s.required&&!seen.has(id))throw Error("missing component "+id);
  out.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  return sealCheckpoint("game-save",1,{game:this.#game,sequence,components:out})
 }
 prepare(packet){
  const body=openCheckpoint(packet,"game-save",1);
  if(body.game!==this.#game||!Number.isSafeInteger(body.sequence)||body.sequence<0||!Array.isArray(body.components)||body.components.length>1024)throw Error("wrong or invalid save");
  const seen=new Set(),components=[],migrated=[];
  for(const c of body.components){
   const s=this.#schemas.get(c?.id);
   if(!s||seen.has(c.id)||!version(c.version)||c.version>s.version)throw Error("unknown, duplicate or future component");
   seen.add(c.id);
   let state=copy(c.state),v=c.version;
   while(v<s.version){
    const migration=s.migrations.get(v);if(!migration)throw Error("missing migration "+c.id+" "+v);
    state=migration(copy(state));v++;
    // Enforce JSON-safe intermediate state, not just the final shape.
    sealCheckpoint("migration",1,state);
   }
   this.#validate(c.id,state,s);
   if(v!==c.version)migrated.push({id:c.id,from:c.version,to:v});
   components.push({id:c.id,state:copy(state)})
  }
  for(const [id,s] of this.#schemas)if(s.required&&!seen.has(id))throw Error("missing component "+id);
  // Return detached candidate only; caller constructs a fresh world and publishes after all restore steps succeed.
  return {sequence:body.sequence,migrated,components,packet:this.capture(components,{sequence:body.sequence})}
 }
}
