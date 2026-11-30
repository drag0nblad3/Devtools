import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url));
test("grouped index points to existing docs and primary files",()=>{
 const index=readFileSync(join(root,"docs/tool-index.md"),"utf8");
 for(const match of index.matchAll(/\]\(([^)]+\.md)\)/g))assert.ok(existsSync(join(root,"docs",match[1])),match[1]);
 const rows=index.split("\n").filter(s=>s.startsWith("| ")&&!s.startsWith("| Goal"));
 assert.ok(rows.length>=63);
 for(const row of rows)for(const match of row.split("|")[3].matchAll(/`([^`]+)`/g)){
  const p=match[1];assert.ok(existsSync(join(root,p.startsWith("runtime/")?"godot-lab/"+p:p)),p);
 }
});
