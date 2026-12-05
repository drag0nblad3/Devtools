// Revision-checked immutable editor transactions with bounded undo/redo.
// Plain top-level fields, no arbitrary callbacks or automatic persistence.
export class EditorHistory{
 #state;#undo=[];#redo=[];#revision=0;#capacity;
 constructor(state,capacity=100){if(!state||typeof state!=="object"||Array.isArray(state)||!Number.isSafeInteger(capacity)||capacity<0||capacity>10000)throw Error("invalid editor");this.#state=structuredClone(state);this.#capacity=capacity}
 view(){return {revision:this.#revision,state:structuredClone(this.#state),undo:this.#undo.length,redo:this.#redo.length}}
 apply({expected,changes}){
  if(!Number.isSafeInteger(expected)||!Array.isArray(changes)||changes.length>10000)throw Error("invalid edit");
  if(expected!==this.#revision)return {status:"stale",revision:this.#revision};const seen=new Set(),next=structuredClone(this.#state);
  for(const c of changes){if(!c||typeof c.field!=="string"||!c.field||["__proto__","constructor","prototype"].includes(c.field)||seen.has(c.field)||!Object.hasOwn(next,c.field)||!Object.hasOwn(c,"value"))throw Error("invalid field change");seen.add(c.field);next[c.field]=structuredClone(c.value)}
  if(!changes.length)return {status:"unchanged",revision:this.#revision};
  if(this.#capacity){this.#undo.push(this.#state);if(this.#undo.length>this.#capacity)this.#undo.shift()}this.#redo=[];this.#state=next;this.#revision++;return {status:"committed",revision:this.#revision};
 }
 undo(expected){if(expected!==this.#revision)return {status:"stale",revision:this.#revision};if(!this.#undo.length)return {status:"empty",revision:this.#revision};this.#redo.push(this.#state);this.#state=this.#undo.pop();this.#revision++;return {status:"committed",revision:this.#revision}}
 redo(expected){if(expected!==this.#revision)return {status:"stale",revision:this.#revision};if(!this.#redo.length)return {status:"empty",revision:this.#revision};this.#undo.push(this.#state);this.#state=this.#redo.pop();this.#revision++;return {status:"committed",revision:this.#revision}}
}
