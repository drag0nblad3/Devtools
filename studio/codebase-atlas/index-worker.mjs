import {runAtlasTask} from "./worker-tasks.mjs";
// The worker only accepts data, never user-supplied code or function bodies.
self.onmessage=event=>{
 const {kind,payload}=event.data??{};
 try{self.postMessage({ok:true,result:runAtlasTask(kind,payload)});}
 catch(e){self.postMessage({ok:false,error:String(e?.message??e)});}
};
