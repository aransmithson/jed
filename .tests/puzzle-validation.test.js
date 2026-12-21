import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {onRequest} from '../functions/api/puzzle-tap.js';
import {remoteLock} from '../home/street2/puzzle-lock.js';

const env={PUZZLE_CLUB_SEQUENCE:'[3,4]', PUZZLE_PASSAGE_SEQUENCE:'[2,1]'};
const url='https://example.test/api/puzzle-tap';
const request=(data,opts={})=>onRequest({env,...opts.context,request:new Request(url,{method:opts.method??'POST',
  headers:{'content-type':'application/json',...(opts.headers??{})},
  ...(opts.method==='GET'?{}:{body:JSON.stringify(data)})})});
const progress=async data=>{
  const res=await request(data);
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  return res.json();
};
test('server reports only the result and keeps each puzzle independent',async()=>{
  assert.deepEqual(await progress({door:'club',previous:null,item:3}),{progress:1});
  assert.deepEqual(await progress({door:'club',previous:3,item:4}),{progress:2});
  assert.deepEqual(await progress({door:'club',previous:null,item:4}),{progress:0});
  assert.deepEqual(await progress({door:'passage',previous:3,item:4}),{progress:0});
  assert.deepEqual(await progress({door:'passage',previous:2,item:1}),{progress:2});
  assert.deepEqual(await progress({door:'club',previous:3,item:3}),{progress:1});
});
test('malformed, oversized, cross-site and unconfigured requests fail closed',async()=>{
  assert.equal((await request(null)).status,400);
  assert.equal((await request({door:'club',previous:null,item:{a:3}})).status,400);
  assert.equal((await request({door:'bad',previous:null,item:3})).status,400);
  assert.equal((await request({door:'club',previous:null,item:3},{context:{env:{}}})).status,503);
  assert.equal((await request({}, {headers:{origin:'https://elsewhere.test'}})).status,403);
  assert.equal((await request({}, {method:'GET'})).status,405);
  assert.equal((await request({x:'x'.repeat(400)})).status,413);
});
const pad={x:1,z:1,rx:.5,rz:.5};
const away={x:2,z:2};
test('queued interactions still require a fresh footfall; session restoration is preserved',async()=>{
  const check=async data=>(await progress(data)).progress;
  const lock=remoteLock(pad,'club',false,check);
  assert.equal(await lock.touch(4),false);
  assert.equal(lock.step(pad),false);
  const first=lock.touch(3),second=lock.touch(4);
  assert.deepEqual(await Promise.all([first,second]),[true,true]);
  assert.equal(lock.armed,true);
  assert.equal(lock.step(pad),false);
  lock.step(away);
  assert.equal(lock.step(pad),true);
  assert.equal(lock.open,true);
  assert.equal(await lock.touch(3),false);
  lock.reset();
  assert.equal(lock.open,false);
  assert.equal(remoteLock(pad,'club',true,check).open,true);
});
test('reset ignores a delayed answer; stepping on the pad while validation is pending works',async()=>{
  let release,start;
  const started=new Promise(r=>start=r);
  const slow=remoteLock(pad,'club',false,()=>new Promise(r=>{release=r;start()}));
  const pending=slow.touch(3);
  await started;
  slow.reset();release(2);
  assert.equal(await pending,false);
  assert.equal(slow.step(pad),false);
  const check=async data=>(await progress(data)).progress;
  const lock=remoteLock(pad,'club',false,check);
  await lock.touch(3);
  const second=lock.touch(4);
  assert.equal(lock.step(pad),false);
  await second;
  assert.equal(lock.step(pad),true);
});
test('the Pages route preserves sponsorship and the active entry points use remote validation',()=>{
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
  assert.deepEqual(JSON.parse(read('_routes.json')).include,['/api/sponsorship','/api/puzzle-tap']);
  for(const p of ['club-entrance','passage']){
    const code=read('home/street2/'+p+'.js');
    assert.match(code,/remoteLock\(/);
    assert.doesNotMatch(code,/orderedLock|PUZZLE_(?:CLUB|PASSAGE)_SEQUENCE/);
  }
});
