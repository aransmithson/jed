import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readBalance } from '../home/street2/casino-rules.js';
import { orderedLock, streetPad, relaxPad, entrance, clubFloor, clubSpace, clubPoint, canEnter, clubTarget, useItem, seatAt } from '../home/street2/club-floor.js';

test('each lock requires its own two inputs in order and a fresh footfall',()=>{
  for(const [pad,first,second] of [[streetPad,'can',0],[relaxPad,0,1]]){
    const lock=orderedLock(pad,first,second),away={x:pad.x+1.5,z:pad.z};
    const stepOn=()=>{lock.step(away);return lock.step(pad);};
    assert.equal(lock.touch(second),false);
    assert.equal(lock.touch(first),true);
    assert.equal(stepOn(),false);
    assert.equal(lock.touch('decoy'),false);
    assert.equal(lock.touch(second),false);
    assert.equal(stepOn(),false);
    lock.touch(first);lock.touch(second);lock.touch('decoy');
    assert.equal(stepOn(),false);
    lock.touch(first);assert.equal(lock.touch(second),true);
    assert.equal(lock.armed,true);
    assert.equal(lock.step(pad),false);
    assert.equal(stepOn(),true);
    assert.equal(lock.open,true);
    assert.equal(lock.step(pad),false);
    assert.equal(lock.touch(first),false);
    lock.reset();
    assert.equal(stepOn(),false);
    assert.equal(lock.open,false);
    assert.equal(orderedLock(pad,first,second,true).open,true);
  }
});
test('club coordinates round-trip and walking the stairs never clips or skips a step',()=>{
  const {x,z}=entrance;
  assert.equal(canEnter(x,z,0),false);
  assert.equal(canEnter(x,z,.5),false);
  assert.equal(canEnter(x,z+1.32,1),false);
  let y=0;
  for(let a=x+.2;a>-29;a-=.09){
    const next=clubFloor(a,z);
    assert.ok(next<=y && next>y-.09);
    assert.ok(canEnter(a,z,1));
    y=next;
  }
  assert.ok(y < -3.75);
  assert.equal(clubFloor(0,12),0);
  assert.equal(canEnter(-32,1,1),false);
  assert.equal(canEnter(-36,z,1),false);
  assert.equal(canEnter(-19,z+3,1),false);
  const local=clubSpace(clubPoint(3.75,-2.5));
  assert.ok(Math.abs(local.x-3.75)+Math.abs(local.z+2.5)<1e-7);
});
test('club counter sells one portion; no coins, no duplicate charges or skipped stages',()=>{
  const wallet={coins:0};
  assert.equal(useItem(wallet,'buy'),false);
  assert.equal(useItem(wallet,'pack'),false);
  wallet.coins=2;
  assert.ok(useItem(wallet,'buy'));
  assert.equal(useItem(wallet,'buy'),false);
  assert.equal(useItem(wallet,'smoke'),false);
  assert.equal(useItem(wallet,'pack'),false);
  assert.equal(wallet.coins,1);
  assert.ok(useItem(wallet,'take'));
  assert.ok(useItem(wallet,'grind'));
  assert.equal(useItem(wallet,'grind'),false);
  assert.ok(useItem(wallet,'pack'));
  assert.ok(useItem(wallet,'smoke'));
  assert.equal(useItem(wallet,'smoke'),false);
  assert.equal(wallet.coins,1);
  assert.ok(useItem(wallet,'return'));
});
test('reachable club stations have distinct prompts; seats are recognised after pose rounding',()=>{
  const look=(x,z,turn=0)=>clubTarget({...clubPoint(x,z),yaw:Math.PI/2+turn});
  assert.equal(look(0,-1.9).kind,'buy');
  assert.equal(look(-1.9,-1.9).kind,'take');
  assert.equal(look(1.85,-1.9).kind,'grind');
  assert.equal(look(4.65,0,-Math.PI/2).kind,'console');
  assert.equal(look(-5,-3).kind,'stereo');
  const seat=look(-4.5,0,Math.PI/2);
  assert.equal(seat.kind,'sofa');
  assert.ok(seatAt(clubPoint(seat.x+.001,seat.z)));
  assert.equal(seatAt(clubPoint(0,0)),undefined);
});

test('reload restores only valid club items and never charges twice',()=>{
  const wallet=readBalance(null);
  for(const action of ['take','buy','grind','pack'])assert.ok(useItem(wallet,action));
  const restored=readBalance(JSON.parse(JSON.stringify(wallet)));
  assert.deepEqual(restored,wallet);
  assert.equal(useItem(restored,'buy'),false);
  assert.ok(useItem(restored,'smoke'));
  assert.equal(restored.coins,2);
  assert.equal(readBalance({...wallet,bong:false}).bud,undefined);
  assert.equal(readBalance({...wallet,bud:'counterfeit'}).bud,undefined);
});
