const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");

test("Home has one conditional independent Pack Switcher and no permanent two-card selector",()=>{
  assert.match(html,/id="nu-pack-switcher"[^>]*hidden/);
  assert.match(html,/class="nu-pack-switcher"/);
  assert.doesNotMatch(html,/data-nu-pack-select/);
  assert.doesNotMatch(html,/Emergency-Live-Pack\/emergency-demo\.html/);
  assert.doesNotMatch(html,/nu-live-pack-selection/);
  assert.match(html,/new URL\("\.\/emergency\/",window\.location\.href\)/);
  assert.match(html,/deployment\.pages!=="CANONICAL-SAME-ORIGIN-ONLY"/);
  assert.match(html,/record\.manifestGitBlobSha/);
  assert.match(html,/record\.wrapperGitBlobSha/);
  assert.match(html,/status=ok/);
});

test("Emergency entry is two-step and navigates away so Main unloads",()=>{
  assert.match(html,/if\(!armed\)/);
  assert.match(html,/تأیید ورود به Emergency/);
  assert.match(html,/window\.location\.assign\(emergencyBase\.href\)/);
  assert.match(html,/Main بسته و متوقف می‌شود/);
});

test("Cleanup failure returns with a visible warning without clearing Main data",()=>{
  assert.match(html,/params\.get\("emergency-cleanup"\)==="pending"/);
  assert.match(html,/ذخیره‌های Main دست‌نخورده هستند/);
  assert.match(html,/nu\.emergency\.cleanup\.pending/);
});

test("Pack Switcher does not reuse Gateway or persisted pack-selection state",()=>{
  const start=html.lastIndexOf("<script>");
  const end=html.lastIndexOf("</script>");
  const script=html.slice(start+8,end);
  assert.doesNotMatch(script,/nu-gateway|nu-hex-gateway|data-nu-pack-select/);
  assert.doesNotMatch(script,/nu-live-pack-selection/);
  assert.doesNotMatch(script,/localStorage\\.setItem/);
});

test("Pack Switcher inline JavaScript parses",()=>{
  const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).filter(x=>x.trim());
  assert.ok(scripts.length>0);
  assert.doesNotThrow(()=>new vm.Script(scripts[scripts.length-1]));
});
