// Node 24: wrangler dev --port 8974 --infer-origin-from-routes=false
// Then run: node --test smoke.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

const url='ws://127.0.0.1:8974/api/neon-room';
const headers={Origin:'http://127.0.0.1:8974'};
test('the old private protocol never silently becomes public',async()=>{
  const ws=new WebSocket(url,{protocols:['neon-v1','new'],headers});
  await new Promise((resolve,reject)=>{
    ws.onerror=resolve;
    ws.onopen=()=>{ws.close();reject(Error('legacy client connected'));};
  });
});
test('one lobby: arrivals, characters, gestures, movement, chat and recovery', {timeout:20000}, async t=>{
  async function enter(name,look=0,token=crypto.randomUUID()) {
    const ws=new WebSocket(url, {protocols:['quay-public-v2'],headers});
    t.after(()=>ws.close());
    const received=[];
    const send=data=>ws.send(JSON.stringify(data));
    ws.onmessage=event=>received.push(JSON.parse(event.data));
    ws.onopen=()=>send({t:'hello',token,name,look});
    async function take(type) {
      for(let i=0;i<250;i++) {
        const j=received.findIndex(frame=>frame.t===type);
        if(j>=0) return received.splice(j,1)[0];
        await delay(10);
      }
      assert.fail(name+' did not receive '+type);
    }
    return {ws,send,take,received,token};
  }
  const a=await enter('Drift',3);
  const {me,peers}=await a.take('welcome');
  assert.deepEqual(peers,[]);
  a.send({t:'pose',x:2,z:8,yaw:1,cabinet:-1});
  const b=await enter('Sunny',5);
  const guest=await b.take('welcome');
  assert.equal(guest.peers[0].pose.x,2);
  assert.equal(guest.peers[0].look,3);
  assert.equal((await a.take('arrive')).peer.look,5);
  // Bad angles or poses outside the venue cannot displace the avatar.
  a.send({t:'pose',x:0,z:23,yaw:3,pitch:8,headYaw:0,cabinet:-1});
  a.send({t:'pose',x:0,z:23,yaw:3,pitch:0,headYaw:-9,cabinet:-1});
  a.send({t:'pose',x:28,z:23,yaw:3,cabinet:-1});
  a.send({t:'pose',x:18,z:33,yaw:3,cabinet:-1});
  for (const [x,z] of [[17,23],[24.5,33],[19,40]]) {
    const pose={x,z,yaw:1,pitch:0,headYaw:0,cabinet:-1};
    a.send({t:'pose',...pose});
    assert.deepEqual((await b.take('pose')).pose,pose);
  }
  for (const pitch of [.45,-.42]) {
    const pose={x:0,z:23,yaw:3,pitch,headYaw:-.35,cabinet:-1};
    a.send({t:'pose',...pose});
    assert.deepEqual((await b.take('pose')).pose,pose);
  }
  b.send({t:'profile',name:'Skye',look:8});
  assert.equal((await a.take('profile')).peer.name,'Skye');
  assert.equal((await b.take('profile')).peer.look,8);
  b.send({t:'emote',id:me.id,kind:'not-an-emote'});
  b.send({t:'emote',kind:'heart'});
  b.send({t:'emote',id:me.id,kind:'finger'});
  assert.deepEqual(await a.take('emote'),{t:'emote',id:guest.me.id,kind:'finger'});
  b.send({t:'emote',kind:'wave'});
  b.send({t:'chat',id:me.id,text:'Hello <b>world</b>'});
  assert.equal((await a.take('chat')).id,guest.me.id);
  assert.equal((await b.take('chat')).text,'Hello <b>world</b>');
  a.send({t:'pose',x:5000,z:4,yaw:0,cabinet:-1});
  a.send({t:'pose',x:-34,z:4,yaw:1.5,cabinet:6});
  assert.equal((await b.take('pose')).pose.cabinet,6);
  const resumed=await enter('Skye',8,b.token);
  assert.equal((await resumed.take('welcome')).me.id,guest.me.id);
  assert.equal((await a.take('profile')).peer.id,guest.me.id);
  assert.equal(a.received.length,0);
  const duplicate=await enter('drift',99);
  const other=(await duplicate.take('welcome')).me;
  assert.notEqual(other.name.toLowerCase(),'drift');
  assert.equal(other.look,0);
  resumed.ws.close();
  assert.equal((await a.take('depart')).id,guest.me.id);
  for(let i=1;i<=6;i++) {
    const friend=await enter('Friend '+i);
    const welcome=await friend.take('welcome');
    assert.equal(welcome.peers.length,i+1);
    assert.ok(!JSON.stringify(welcome).includes('Hello <b>'));
  }
});
