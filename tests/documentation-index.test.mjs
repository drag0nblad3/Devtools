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

test("native workflow smoke commands stay inside shell steps and target existing scripts",()=>{
 const lines=readFileSync(join(root,".github/workflows/geometry.yml"),"utf8").split("\n");
 let shell=false,checks=0;
 for(const line of lines){
  if(/^      - /.test(line))shell=false;
  if(/^        [a-zA-Z-]+:/.test(line))shell=/^        run: \|/.test(line);
  // Guard the exact class of insertion error that can prevent workflow startup.
  // Not a general YAML parser or GitHub Actions schema validator.
  if(/^          (godot |grep -q |if grep |node bin\/adoption-smoke\.mjs )/.test(line))assert.ok(shell,"shell command outside run step: "+line.trim());
  const match=line.match(/godot --headless --path godot-lab -s (check_[a-z_]+\.gd)/);
  if(match){checks++;assert.ok(existsSync(join(root,"godot-lab",match[1])),match[1])}
 }
 assert.ok(checks>=40);
});
