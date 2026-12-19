import test from 'node:test';
import assert from 'node:assert/strict';
import { saloonBounds, saloonFloor, makeCellarPad, turnSaloonSwitch } from '../home/street2/saloon-floor.js';
import { readBalance } from '../home/street2/casino-rules.js';

test('the saloon has one public entrance and a gated staircase continuous with the cellar',()=>{
  assert.equal(saloonBounds(14.7,13,0),null);
  assert.equal(saloonBounds(14.7,15.65,0),true);
  assert.equal(saloonBounds(16.5,15.65,0),false);
  assert.equal(saloonBounds(24.5,30,0),false);
  assert.equal(saloonBounds(23,30,1),false);
  for(let z=29.5;z<=40;z+=.1) assert.equal(saloonBounds(24.5,z,1),true);
  assert.equal(saloonBounds(18,33,1),false);
  assert.ok(saloonFloor(24.5,33)<-1.5);
  assert.ok(Math.abs(saloonFloor(18,40)+3.3)<1e-8);
});

test('arming the cellar while already on the unmarked pad requires a fresh footfall',()=>{
  const step=makeCellarPad(), w={}, pad={x:23,z:28.3};
  assert.equal(step(pad,w),false);
  assert.equal(turnSaloonSwitch(w,'amp'),false);
  assert.equal(turnSaloonSwitch(w,'switch'),false);
  w.spurLatch=1;
  assert.equal(turnSaloonSwitch(w,'amp'),false);
  assert.equal(turnSaloonSwitch(w,'switch'),true);
  step({x:22,z:28.3},w);
  assert.equal(step(pad,w),false);
  assert.equal(turnSaloonSwitch(w,'amp'),true);
  assert.equal(step(pad,w),false);
  assert.equal(step({x:22,z:28.3},w),false);
  assert.equal(step(pad,w),true);
  assert.equal(w.spurLatch,3);
  assert.equal(step(pad,w),false);
});

test('an order and its earned progress survive reload without charging again',()=>{
  const w={notes:3,coins:2,chips:0};
  for (const spurLatch of [1,2,'armed',3]) for(const spurGlass of ['counter','held']) {
    const paid={...w,spurLatch,spurGlass};
    assert.deepEqual(readBalance(paid),paid);
  }
  assert.deepEqual(readBalance({...w,spurLatch:7,spurGlass:'held'}),w);
});
