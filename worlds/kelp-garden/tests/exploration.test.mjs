import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  density,
  collide,
  lampWanted,
  canyon,
  cave,
  chamber,
  megalodonRoute,
} from "../deep-exploration.js";
import { buildMegalodon } from "../marine-life.js";

test("canyon and cave entry points are in open water", () => {
  for (const site of [canyon, cave, chamber]) {
    assert.ok(density(...site.view.slice(0, 3)) < -0.6);
    assert.ok(density(...site.waypoint) < -0.6);
  }
});
test("headlamp has hysteresis when returning to shallow water", () => {
  assert.equal(lampWanted(0, -50, 0, false), true);
  assert.equal(lampWanted(0, -46, 0, true), true);
  assert.equal(lampWanted(0, -44, 0, true), false);
  assert.equal(lampWanted(0, -46, 0, false), false);
});
test("diver can enter the cave chamber and cannot swim through its wall", () => {
  const points = [
    [115,-89,22],[122,-90,24],[126,-91,24],[131,-94,15],
    [131,-96,6],[130,-99,-7],[126,-101,-15],[126,-102,-20],
  ];
  const state = new Float64Array(6);
  state.set(points[0]);
  for (const target of points.slice(1))
    for (let i = 0; i < 150; i++) {
      const d = target.map((v, k) => v - state[k]),
        length = Math.hypot(...d);
      if (length < 0.2) break;
      for (let k = 0; k < 3; k++) {
        state[k] += (d[k] / length) * 0.2;
        state[k + 3] = d[k] / length;
      }
      collide(state, 0, 1, 2, 3, 4, 5);
      assert.ok(density(...state.slice(0, 3)) < -0.5);
    }
  assert.ok(Math.hypot(...points.at(-1).map((v, k) => v - state[k])) < 0.4);
  for (let i = 0; i < 100; i++) {
    state[0] += 0.2;
    state[3] = 1;
    collide(state, 0, 1, 2, 3, 4, 5);
    assert.ok(density(...state.slice(0, 3)) < -0.5);
  }
});
test("the actual 16 m Megalodon mesh clears the canyon through its whole patrol", () => {
  let result;
  const self = { postMessage: (data) => (result = data) };
  const worker = readFileSync(
    new URL("../marine-worker.js", import.meta.url),
    "utf8",
  ).replace(/export\{[^}]*\};?\s*$/, "");
  new Function("self", worker)(self);
  self.onmessage({ data: { detailed: false } });
  assert.ok(!result.error, result.error);
  const meg = buildMegalodon(result.meshes[2]);
  assert.equal(meg.motion[0], 16);
  let clearance = Infinity;
  for (let sample = 0; sample < 360; sample++) {
    const a = (sample / 360) * Math.PI * 2,
      r = megalodonRoute[3],
      cx = megalodonRoute[0] + Math.cos(a) * r,
      cy = megalodonRoute[1] + 0.65 * Math.sin(a * 1.3 + 0.47 * Math.PI * 2),
      cz = megalodonRoute[2] + Math.sin(a) * r * 1.55;
    const length = Math.hypot(-Math.sin(a), Math.cos(a) * 1.55),
      fx = -Math.sin(a) / length,
      fz = (Math.cos(a) * 1.55) / length;
    for (let i = 0; i < meg.vertices.length; i += 70) {
      const v = meg.vertices,
        x = cx + fz * v[i] + fx * v[i + 2],
        y = cy + v[i + 1],
        z = cz - fx * v[i] + fz * v[i + 2];
      clearance = Math.min(clearance, -density(x, y, z));
    }
  }
  // More than the maximum lateral body-wave displacement, plus a margin.
  assert.ok(clearance > 2, `Only ${clearance} m clearance`);
});
test("local model payloads have complete vertices and valid triangle indices", () => {
  for (const name of ["galleon", "dolphin", "fin-whale", "manta"]) {
    const bytes = gunzipSync(
      readFileSync(new URL(`../${name}.mesh.gz`, import.meta.url)),
    );
    assert.equal(bytes.toString("ascii", 0, 4), "OCN1");
    const nv = bytes.readUInt32LE(4),
      ni = bytes.readUInt32LE(8),
      start = 16 + nv * 40;
    assert.equal(bytes.length, start + ni * 4);
    assert.equal(ni % 3, 0);
    for (let offset = start; offset < bytes.length; offset += 4)
      assert.ok(bytes.readUInt32LE(offset) < nv);
  }
});

test("the canyon leaves the Kestrel hull on a solid support bank",()=>{
  for(let x=51;x<=90;x+=1.5)for(let z=81;z<=96;z+=1.5)
    assert.ok(density(x,-45,z)>5,"Canyon removes the wreck's support shelf");
});
test("both cavern rooms have floor, roof and wide interior space",()=>{
  for(const [x,y,z] of [[131,-95,6],[126,-102,-20]]){
    assert.ok(density(x,y,z)<-1);
    assert.ok(density(x,-75,z)>0,"Missing cavern roof");
    assert.ok(density(x,-116,z)>0,"Missing cavern floor");
  }
  assert.ok(density(134,-95,6)>0,"Cavern pillar is missing");
});
test("disabled headlamps skip lighting math and imported normals use safe normalization",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  assert.ok(html.includes("if(g.lamp.x<.001){return vec3f(0.);}"));
  for(const name of ["ocean-visitors.js","marine-life.js"]){
    const code=readFileSync(new URL("../"+name,import.meta.url),"utf8");
    assert.ok(!code.includes("normalize("),"Unprotected normalization in "+name);
    assert.ok(code.includes("safeUnit("));
  }
});
