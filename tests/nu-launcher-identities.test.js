"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const root=p=>fs.readFileSync(require.resolve("../"+p),"utf8");
const launcher=root("launcher.html"),script=root("nu-launcher.js"),home=root("index.html"),studio=root("pixel-art-studio.html");
const build=JSON.parse(root("build-info.json"));

test("Launcher exposes a compact accessible Identities tab",()=>{
 assert.match(launcher,/data-launcher-tab="identities"/);
 assert.match(launcher,/id="identity-view"/);
 assert.match(launcher,/id="public-identity-list"/);
 assert.match(launcher,/id="candidate-identity-list"/);
 assert.match(script,/function initLauncherTabs\(\)/);
});
test("Only independently verified records can appear as public identities",()=>{
 assert.ok(Array.isArray(build.identities.public));
 assert.ok(Array.isArray(build.identities.candidates));
 assert.equal(build.identities.public.length,0);
 assert.ok(build.identities.candidates.some(x=>x.candidateId==="NU-STUDIO-FADING-COLOR-MIXING-BRUSH-2026-11-29"));
 const launcherCandidate=build.identities.candidates.find(x=>x.candidateId==="NU-LAUNCHER-IDENTITY-TAB-2026-11-29");
 assert.ok(launcherCandidate);
 assert.equal(launcherCandidate.buildSha,"bdb2d3d43f84614c13ae1dcbde3f19b1ba649dec");
 assert.equal(launcherCandidate.machineRunId,46247995551);
 assert.match(script,/liveDeploymentVerified===true/);
});
test("Copied identity includes exact build, machine and human QA references",()=>{
 assert.match(script,/navigator\.clipboard\.writeText/);
 assert.match(script,/machineRunUrl/);
 assert.match(script,/humanQaReportUrl/);
 assert.match(script,/sourceFiles/);
 assert.match(script,/buildSha/);
});
test("Public pages do not carry persistent candidate banners",()=>{
 assert.doesNotMatch(home,/nu-candidate-status|TEST CANDIDATE — NOT HUMAN-APPROVED/);
 assert.doesNotMatch(studio,/nu-studio-test-candidate|TEST CANDIDATE — NOT HUMAN-APPROVED/);
 assert.match(build.identities.candidates[0].displayStatus,/TEST CANDIDATE — NOT HUMAN-APPROVED/);
});
test("Identity data remains machine-readable and explicitly unverified",()=>{
 assert.equal(build.identities.schemaVersion,"1.0.0");
 const c=build.identities.candidates[0];
 assert.equal(c.buildSha,"2b80544b35e2be4145c6b696521859fcc46399d6");
 assert.equal(c.machineRunId,46232246972);
 assert.equal(c.humanQaStatus,"HUMAN-QA-PENDING");
 assert.equal(c.deploymentStatus,"UNVERIFIED — NOT CONFIRMED ON LIVE DEMO");
});

test("Current runtime identity is resolved from the exact active pack passport",()=>{
 assert.match(launcher,/id="runtime-identity-list"/);
 assert.match(launcher,/id="runtime-identity-empty"/);
 assert.match(script,/fetch\("\.\.\/pack-registry\.json/);
 assert.match(script,/fetch\("\.\/pack-passport\.json/);
 assert.match(script,/pack\.packCommit!==passport\.packCommit/);
 assert.match(script,/runtimeIdentity/);
 assert.match(script,/packCommit:passport\.packCommit/);
});
