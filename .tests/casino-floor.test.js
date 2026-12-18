import test from 'node:test';
import assert from 'node:assert/strict';
import { casinoTarget, casinoBounds, insideCasino, stations } from '../home/street2/casino-floor.js';

test('crossing leads through a wide door, not through glass, station or back wall',()=>{
  for(let z=13.1;z<19;z+=.1) assert.ok(casinoBounds(0,z));
  assert.ok(!insideCasino(0,13.12));
  assert.ok(insideCasino(0,17));
  assert.ok(!casinoBounds(3,15.55));
  assert.ok(!casinoBounds(14,16));
  assert.ok(!casinoBounds(0,30));
  assert.ok(!casinoBounds(11,21));
  assert.ok(casinoBounds(21,13.6));
});

test('each station has a clear approach, a solid footprint and a directional prompt',()=>{
  assert.deepEqual(stations.map(s=>s.id),['cashier','roulette','blackjack','poker','bus','rocket']);
  for(const {id,x,z,rotation=0} of stations) {
    const pos={x:x-1.6*Math.sin(rotation),z:z-1.6*Math.cos(rotation),yaw:Math.PI+rotation};
    assert.ok(casinoBounds(pos.x,pos.z),id);
    assert.ok(!casinoBounds(x,z));
    assert.equal(casinoTarget(pos)?.id,id);
    assert.equal(casinoTarget({...pos,yaw:rotation}),null);
  }
  assert.equal(casinoTarget({x:0,z:13.12,yaw:Math.PI}),null);
});

test('the cashier faces the doorway without obscuring the blackjack aisle',()=>{
  // Check the view line from the entrance to the dealer, not just to the sign.
  for(let i=0;i<80;i++) assert.ok(casinoBounds(5.55*i/100,16.13+9.43*i/100));
  const clerk=stations[0];
  assert.ok(casinoBounds(clerk.x-1.48,clerk.z-.96));
  assert.equal(casinoTarget({x:clerk.x+1.48,z:clerk.z+.96,yaw:1}),null);
});
