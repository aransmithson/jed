import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { makePerson } from '../home/street2/people.js';
import { trackLook } from '../home/street2/head-look.js';
import { emotes } from '../home/street2/cast.js';

test('emote five raises the right middle finger, curls the others and relaxes afterwards',()=>{
  const actor=makePerson(T,0);
  assert.equal(emotes[4].label,'Fuck you!');
  assert.equal(emotes[4].icon,'🖕');
  actor.animate(.08,{gesture:emotes[4].kind,progress:.5});
  const tip=i=>actor.root.getObjectByName('Right finger '+i).localToWorld(new T.Vector3(0,0,.084));
  assert.ok(tip(1).y>1.57);
  for(const i of [0,2,3]) assert.ok(tip(1).y>tip(i).y+.052);
  actor.animate(.1,{phase:1});
  assert.ok(tip(1).y<1.1);
  actor.dispose();
});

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
