import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { buildPigeons } from '../home/street2/pigeons.js';
import { buildPopcorn } from '../home/street2/popcorn.js';

function testWorld(){
  const scene=new T.Scene(), pigeons=buildPigeons(T,scene);
  const theatre={floor:()=>0,canStand:()=>true};
  const popcorn=buildPopcorn(T,scene,pigeons,theatre,[]);
  const player={x:9,z:4,yaw:Math.PI,pitch:-.1};
  let time=0;
  function run(seconds) {
    for(let i=0;i<seconds*60;i++){
      time+=1/60;popcorn.update(1/60);pigeons.update(time,1/60,player,false);
    }
  }
  return {player,popcorn,pigeons,run};
}

test('street throws arc forward, gather several birds, get eaten once and disperse',()=>{
  const {player,popcorn,pigeons,run}=testWorld();
  assert.ok(!popcorn.toss(player));
  popcorn.fill();assert.equal(popcorn.remaining,12);
  assert.ok(popcorn.toss(player));assert.equal(popcorn.remaining,11);
  run(.25);const piece=popcorn.pieces[0];assert.ok(piece.mesh.position.y>1 && piece.mesh.position.z>4);
  run(1.15);assert.ok(piece.landed);assert.ok(piece.mesh.position.z>6);
  const group=pigeons.birds.filter(b=>b.meal);
  assert.ok(group.length>=3);
  run(1.6);
  assert.ok(group.some(b=>b.root.position.distanceTo(piece.mesh.position)<.45));
  run(5);
  assert.equal(popcorn.pieces.length,0);assert.ok(!pigeons.birds.some(b=>b.meal));
});
test('movie theatre throws remain indoor, never summon birds and can be refilled',()=>{
  const {player,popcorn,pigeons,run}=testWorld();
  Object.assign(player,{x:12,z:1,yaw:0});
  popcorn.fill();popcorn.toss(player);run(2);
  assert.ok(popcorn.pieces[0].landed);assert.ok(!pigeons.birds.some(b=>b.meal));
  popcorn.fill();assert.equal(popcorn.remaining,12);
  run(15);assert.equal(popcorn.pieces.length,0);
});
