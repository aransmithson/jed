import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { makePerson } from '../home/street2/people.js';
import { trackLook } from '../home/street2/head-look.js';

test('a small shake keeps feet planted, including across the yaw wrap',()=>{
  const p={yaw:Math.PI-.08};
  trackLook(p,.04,false);
  p.yaw=-Math.PI+.32;
  trackLook(p,.04,false);
  assert.ok(Math.abs(p.headYaw-.4)<.001);
  p.yaw=Math.PI-.43;
  trackLook(p,.04,false);
  assert.ok(Math.abs(p.headYaw+.35)<.001);
  for(let i=0;i<25;i++) trackLook(p,.03,true);
  assert.ok(Math.abs(p.headYaw)<.01);
  p.yaw+=2;
  trackLook(p,.016,false);
  assert.ok(p.headYaw>0 && p.headYaw<=.95);
});

test('the +Z-facing avatar nods with the camera, eyes attached, without rotating the root',()=>{
  const actor=makePerson(T,2);
  const head=actor.root.getObjectByName('Head'), eyes=actor.root.getObjectByName('Eyes');
  actor.animate(.1,{pitch:.55,look:.43});
  assert.ok(head.rotation.x<-.4 && head.rotation.y>.3);
  actor.animate(.3,{pitch:-.5,look:-.4});
  assert.ok(head.rotation.x>.4 && head.rotation.y<-.27);
  assert.ok(eyes.quaternion.equals(head.quaternion));
  assert.equal(actor.root.rotation.y,0);
  actor.dispose();
});
