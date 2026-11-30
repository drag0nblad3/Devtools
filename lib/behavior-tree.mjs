// Memory sequence/selector trees with bounded traversal and explicit action receipts.
// Conditions are evaluated by the caller from permitted observations.
const label=s=>typeof s==="string"&&s.length>0&&s.length<=120;
const positive=n=>Number.isSafeInteger(n)&&n>0;
export class BehaviorTree {
 #nodes=new Map();#root;#stack=[];#out=null;#pending=null;#serial=0;#terminal=null;#running=false;
 constructor({root,nodes}={}){
  if(!label(root)||!Array.isArray(nodes)||!nodes.length||nodes.length>10000)throw Error("invalid behavior tree");
  const parents=new Map();
  for(const n of nodes){
   if(!n||!label(n.id)||this.#nodes.has(n.id)||!["sequence","selector","condition","action"].includes(n.type))throw Error("invalid behavior node");
   if(n.type==="sequence"||n.type==="selector"){
    if(!Array.isArray(n.children)||!n.children.length||n.children.length>10000||!n.children.every(label))throw Error("invalid children");
    for(const c of n.children){if(parents.has(c))throw Error("node must have one parent");parents.set(c,n.id)}
    this.#nodes.set(n.id,{id:n.id,type:n.type,children:n.children.slice()})
   }else{
    if(!label(n.name))throw Error("invalid leaf");
    this.#nodes.set(n.id,{id:n.id,type:n.type,name:n.name})
   }
  }
  if(!this.#nodes.has(root)||parents.has(root)||[...parents.keys()].some(id=>!this.#nodes.has(id)))throw Error("invalid tree links");
  const visited=new Set(),todo=[root];
  while(todo.length){const id=todo.pop();if(visited.has(id))throw Error("cycle");visited.add(id);const n=this.#nodes.get(id);if(n.children)for(const c of n.children)todo.push(c)}
  if(visited.size!==this.#nodes.size)throw Error("unreachable behavior nodes");
  this.#root=root;this.#stack=[{id:root,index:0}]
 }
 #finish(success){this.#stack.pop();this.#out=success}
 advance(budget,condition){
  if(this.#running||!positive(budget)||budget>100000||typeof condition!=="function")throw Error("invalid behavior tick");
  if(this.#pending)return {status:"awaiting_receipt",...this.#pending,used:0};
  if(this.#terminal!==null)return {status:this.#terminal?"success":"failure",used:0};
  let used=0;this.#running=true;
  try{
   while(used<budget){
    if(this.#out!==null){
     const success=this.#out;this.#out=null;used++;
     if(!this.#stack.length){this.#terminal=success;return {status:success?"success":"failure",used}}
     const parent=this.#stack.at(-1),n=this.#nodes.get(parent.id);
     if(n.type==="sequence"&&!success||n.type==="selector"&&success)this.#finish(success);
     else parent.index++;
     continue
    }
    const frame=this.#stack.at(-1),n=this.#nodes.get(frame.id);used++;
    if(n.type==="sequence"||n.type==="selector"){
     if(frame.index===n.children.length)this.#finish(n.type==="sequence");
     else this.#stack.push({id:n.children[frame.index],index:0});
    }else if(n.type==="condition"){
     const value=condition(n.name);if(typeof value!=="boolean")throw Error("condition must return boolean");this.#finish(value);
    }else{
     if(!positive(this.#serial+1))throw Error("action token exhausted");
     this.#pending={token:++this.#serial,node:n.id,action:n.name};
     return {status:"proposed",...this.#pending,used}
    }
   }
   return {status:"budget",used}
  }finally{this.#running=false}
 }
 acknowledge(token,success){
  if(this.#running||!this.#pending||this.#pending.token!==token||typeof success!=="boolean")return false;
  this.#pending=null;this.#finish(success);return true
 }
 reset(){
  if(this.#running||this.#pending)return false;
  this.#stack=[{id:this.#root,index:0}];this.#out=null;this.#terminal=null;return true
 }
 cancel(token){
  if(this.#running||!this.#pending||this.#pending.token!==token)return false;
  this.#pending=null;return this.reset()
 }
 view(){return {path:this.#stack.map(x=>x.id),pending:this.#pending?{...this.#pending}:null,terminal:this.#terminal}}
}
