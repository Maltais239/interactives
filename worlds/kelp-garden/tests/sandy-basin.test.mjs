import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as basin from '../sandy-basin.js';

test('the western swimming extension is fully carved and bounded', () => {
  for (let x = -174; x <= -146; x += .5) for (let z = -20; z <= 20; z += .5) {
    assert.equal(basin.weight(x,z),1);
    assert.ok(basin.floor(x,z)>-47 && basin.floor(x,z)<-38);
    assert.ok(basin.usesAnalyticCollision(x-.001,z));
  }
  assert.equal(basin.weight(0,0),0);
  assert.equal(basin.weight(-155,45),0);
});

test('movement stays in the original circle or the connected western passage', () => {
  assert.deepEqual(basin.restrict(-165,5),[-165,5]);
  assert.deepEqual(basin.restrict(0,160),[0,150]);
  for (let i=0;i<2000;i++) {
    const [x,z]=basin.restrict(Math.sin(i*3.1)*250,Math.cos(i*4.7)*250);
    assert.ok(Math.hypot(x,z)<=150.000001 || (x>=-174 && x<=-125 && Math.abs(z)<=20));
  }
});

test('analytic collision keeps the diver above the rendered sand floor', () => {
  const state=[-160,-50,0,0,-4,0];
  basin.collide(state,0,1,2,3,4,5);
  assert.equal(state[1],basin.floor(-160,0)+.85);
  assert.equal(state[4],0);
});

test('carving matches the analytic floor and leaves unrelated samples intact', () => {
  const field=new Float32Array(3*5*3).fill(1);
  basin.carve(field,3,5,3,-156,-48,-1,1);
  assert.ok(Math.abs(field[1+3*(1+5)]-(basin.floor(-155,0)+47))<1e-5);
  assert.ok(field[1+3*(3+5)]>0);
  assert.equal(field[0],1);
});

test('additional ray records preserve the original population', () => {
  const original=new Float32Array(48).fill(2),result=basin.addRays(original);
  assert.equal(result.length,64);
  assert.deepEqual(result.slice(0,48),original);
  for(let i=48;i<result.length;i+=8) {
    assert.ok(Math.abs(result[i])+result[i+3]<148);
    assert.ok(result[i+5]!==0);
  }
});

test('new entry points and habitat labels agree with the basin', () => {
  assert.equal(basin.biome(...[basin.site.waypoint[0],basin.site.waypoint[2]]),'Sandy Basin');
  assert.equal(basin.biome(0,0),'Kelp Garden');
  assert.ok(basin.site.view[1]>basin.floor(basin.site.view[0],basin.site.view[2])+1);
});
