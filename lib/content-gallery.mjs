import {pngRGB} from "./png.mjs";
import {occupancyRegions} from "./occupancy-regions.mjs";
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const label=x=>typeof x==="string"&&x.length>0&&x.length<=240;
const hex=x=>typeof x==="string"&&/^#[0-9a-fA-F]{6}$/.test(x);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Self-contained offline review document. No user-supplied HTML, script,
// external resources, asset paths or filesystem access.
export function renderContentGallery({title,cards,maxBytes=16*1024*1024}){
 if(!label(title)||!Array.isArray(cards)||!cards.length||cards.length>128||!int(maxBytes,1024,64*1024*1024))throw Error("invalid gallery");
 const ids=new Set(),sections=[];let bytes=0;
 const append=s=>{bytes+=Buffer.byteLength(s);if(bytes>maxBytes)throw Error("gallery byte budget");sections.push(s)};
 append('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+esc(title)+'</title><style>body{font:15px system-ui,sans-serif;background:#161c24;color:#e9edf2;margin:24px}h1{font-size:24px}h2{font-size:17px;margin:0 0 8px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}article{border:1px solid #45505f;border-radius:10px;padding:14px;background:#202935;min-width:0}figure{margin:8px 0}img,svg{display:block;width:100%;height:220px;object-fit:contain;background:#121820;border-radius:5px}figcaption,small{color:#abbacb}dl{display:grid;grid-template-columns:1fr auto;gap:5px;margin:8px 0}dt,dd{margin:0;overflow-wrap:anywhere}dd{text-align:right}p{overflow-wrap:anywhere}.meta{font:12px monospace;color:#aebbc8}</style><body><h1>'+esc(title)+'</h1><p>'+cards.length+' candidates / previews. Compare actual generated output; review quality independently.</p><main>');
 for(const c of cards){
  if(!label(c?.id)||ids.has(c.id)||!label(c.title??c.id)||c.seed!==undefined&&!Number.isSafeInteger(c.seed)||c.hash!==undefined&&!(typeof c.hash==="string"&&/^[0-9a-f]{64}$/.test(c.hash))||!Array.isArray(c.previews)||!c.previews.length||c.previews.length>6||c.metrics!==undefined&&(!c.metrics||Object.getPrototypeOf(c.metrics)!==Object.prototype||Object.keys(c.metrics).length>32))throw Error("invalid gallery card");
  ids.add(c.id);append('<article><h2>'+esc(c.title??c.id)+'</h2><p class="meta">'+esc(c.id)+(c.seed!==undefined?' · seed '+c.seed:'')+(c.hash?' · '+c.hash.slice(0,12):'')+'</p>');
  for(const p of c.previews){
   if(!label(p?.label)||!int(p.width,1,1024)||!int(p.height,1,1024)||p.width*p.height>262144)throw Error("invalid preview");
   append('<figure>');
   if(p.kind==="rgb"){
    if(!(p.pixels instanceof Uint8Array)||p.pixels.length!==p.width*p.height*3)throw Error("invalid RGB preview");
    append('<img alt="'+esc(p.label)+'" width="'+p.width+'" height="'+p.height+'" src="data:image/png;base64,'+Buffer.from(pngRGB(p.width,p.height,p.pixels)).toString("base64")+'">');
   }else if(p.kind==="grid"){
    if(!Array.isArray(p.colors)||!p.colors.length||p.colors.length>256||p.colors.some(x=>!hex(x))||!Array.isArray(p.cells)||p.cells.length!==p.width*p.height||p.cells.some(x=>!int(x,0,p.colors.length-1)))throw Error("invalid grid preview");
    // Label 0 is background; coalesce exact same-color occupancy regions.
    append('<svg role="img" aria-label="'+esc(p.label)+'" viewBox="0 0 '+p.width+' '+p.height+'" xmlns="http://www.w3.org/2000/svg"><rect width="'+p.width+'" height="'+p.height+'" fill="'+p.colors[0]+'"/>');
    for(const r of occupancyRegions(p.width,p.height,p.cells))append('<rect x="'+r.x+'" y="'+r.y+'" width="'+r.width+'" height="'+r.height+'" fill="'+p.colors[r.kind]+'"/>');
    append('</svg>');
   }else throw Error("unknown preview type");
   append('<figcaption>'+esc(p.label)+'</figcaption></figure>')
  }
  append('<dl>');
  for(const [k,v] of Object.entries(c.metrics??{})){
   if(!label(k)||!(typeof v==="number"&&Number.isFinite(v)||typeof v==="boolean"||typeof v==="string"&&v.length<=240))throw Error("invalid gallery metric");
   append('<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>')
  }
  append('</dl></article>')
 }
 append('</main></body></html>');
 return {html:sections.join(""),bytes,cards:cards.length}
}
