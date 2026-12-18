// Node 24, from this directory:
// wrangler dev --port 8974 --infer-origin-from-routes=false
// node --test smoke.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

const url='ws://127.0.0.1:8974/api/neon-room';
test('private rooms: admission, poses, chat, resumption and cleanup', {timeout:20000}, async t=>{
  async function enter(room,name,token=crypto.randomUUID()) {
    const ws=new WebSocket(url, {protocols:['neon-v1',room],headers:{Origin:'http://127.0.0.1:8974'}});
    t.after(()=>ws.close());
    const received=[];
    const send=data=>ws.send(JSON.stringify(data));
    ws.onmessage=event=>received.push(JSON.parse(event.data));
    ws.onopen=()=>send({t:'hello',token,name});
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

  const a=await enter('new','Drift');
  const {code,peers}=await a.take('welcome');
  assert.deepEqual(peers,[]);
  assert.match(code,/^[A-HJ-NP-Z2-9]{12}$/);
  a.send({t:'pose',x:2,z:8,yaw:1,cabinet:-1});
  const b=await enter('join.'+code,'Sunny');
  const guest=await b.take('welcome');
  assert.equal(guest.peers[0].pose.x,2);
  assert.equal((await a.take('arrive')).peer.name,'Sunny');
  const other=await enter('new','Sunny');
  assert.notEqual((await other.take('welcome')).code,code);
  b.send({t:'chat',id:0,text:'Hello <b>world</b>'});
  assert.equal((await a.take('chat')).id,guest.me.id);
  assert.equal((await b.take('chat')).text,'Hello <b>world</b>');
  a.send({t:'pose',x:5000,z:4,yaw:0,cabinet:-1});
  a.send({t:'pose',x:-34,z:4,yaw:1.5,cabinet:6});
  assert.equal((await b.take('pose')).pose.cabinet,6);
  const duplicate=await enter('join.'+code,'drift');
  assert.match((await duplicate.take('error')).text,/nickname/);
  const resumed=await enter('back.'+code,'Sunny',b.token);
  assert.equal((await resumed.take('welcome')).me.id,guest.me.id);
  assert.equal(a.received.length,0);
  resumed.ws.close();
  assert.equal((await a.take('depart')).id,guest.me.id);
  assert.equal(other.received.length,0);
  for(let i=1;i<=5;i++) {
    const friend=await enter('join.'+code,'Friend '+i);
    assert.equal((await friend.take('welcome')).peers.length,i);
  }
  const extra=await enter('join.'+code,'Seventh');
  assert.match((await extra.take('error')).text,/full/);
});
