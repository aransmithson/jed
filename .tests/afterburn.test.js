import {test} from 'node:test';
import assert from 'node:assert/strict';
import {launch,flightValue,settleFlight} from '../home/street2/afterburn.js';
import {readBalance} from '../home/street2/casino-rules.js';

const purse=()=>({notes:3,chips:10,coins:2});
test('there is no guaranteed profit before the first possible failure',()=>{
  const w=purse();launch(w,10,1000,0);
  assert.equal(settleFlight(w,w.flight.deadline-1,true).net,0);
});
test('launch debits one stake, blocks duplicate launches, and restores the same deadline',()=>{
  const w=purse();
  for(const stake of [0,1.1,-1,15,NaN])assert.equal(launch(w,stake,1000,.5),false);
  assert.ok(launch(w,5,1000,.65));
  assert.equal(w.chips,5);
  assert.ok(!launch(w,2,2000,.1));
  assert.deepEqual(readBalance(JSON.parse(JSON.stringify(w))),w);
  assert.equal(settleFlight(w,w.flight.deadline-1,false),null);
});
test('the crash wins ties, even after reloading or missing a rendering frame',()=>{
  for(const delay of [0,1,10000]){
    const w=purse();launch(w,5,1000,.55);
    const at=w.flight.deadline+delay;
    assert.equal(settleFlight(w,at,true).net,-5);
    assert.equal(settleFlight(w,at+1,true),null);
    assert.deepEqual(w,{...purse(),chips:5});
  }
});
test('earlier cash out returns the displayed whole-chip payout, exactly once',()=>{
  const w=purse();launch(w,5,1000,.95);
  const before=flightValue(w.flight,2000),after=flightValue(w.flight,5000);
  assert.ok(after.multiplier>before.multiplier && after.payout>before.payout);
  assert.equal(settleFlight(w,5000,true).net,after.payout-5);
  assert.equal(w.chips,5+after.payout);assert.ok(Number.isSafeInteger(w.chips));
  assert.equal(settleFlight(w,5100,true),null);
});
test('the crash is drawn once per flight and corrupted session records do not count',()=>{
  const a=purse(),b=purse();launch(a,1,1000,.15);launch(b,1,1000,.88);
  assert.ok(a.flight.deadline<b.flight.deadline);
  assert.equal(readBalance({...a,flight:{stake:50,deadline:Infinity}}).flight,undefined);
});
