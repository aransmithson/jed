import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { arcadeView } from '../home/street2/arcade-view.js';
import { makeDemos } from '../home/street2/demos.js';

test('the player can see the street through the arcade front, but not through the back wall',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1.6,.045,100);
  const arcade=arcadeView(T,scene),outside=new T.Mesh(),light=new T.PointLight();
  scene.add(outside,light);
  arcade.register(0,arcade.box(-3,0,5,3,4,8));
  const renderer={shadowMap:{needsUpdate:false}};
  let reflections=0,draws=0;
  const rain={update(){reflections++;return camera;}};
  camera.position.set(0,1.6,-4);
  function view(visible) {
    return arcade.render(renderer,camera,rain,()=>{
      assert.equal(outside.visible,visible);assert.equal(light.visible,true);draws++;
    },0,false);
  }
  assert.ok(view(false));
  assert.equal(reflections,0);
  assert.equal(outside.visible,true,'restore for the next camera');
  camera.rotation.y=Math.PI;
  assert.ok(view(true));
  assert.equal(reflections,1);
  outside.visible=false;
  assert.ok(view(false));assert.equal(outside.visible,false);
  camera.position.z=3;
  assert.equal(view(false),false);assert.equal(draws,3);
});

test('CRT paints have a frame budget, resume when visible, and still serve the security cameras',t=>{
  const ctx={canvas:{},createLinearGradient:()=>({addColorStop(){}})};
  for(const name of ['fillRect','beginPath','closePath','arc','fill','lineTo','drawImage','fillText'])ctx[name]=()=>{};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{delete globalThis.document;});
  const camera=new T.PerspectiveCamera(65,1.6,.045,100);
  camera.position.set(0,1,0);
  const banks=Array.from({length:4},(_,i)=>{
    const screen=new T.Mesh(new T.PlaneGeometry(.8,.6),new T.MeshBasicMaterial({map:new T.Texture()}));
    screen.position.set((i-1.5)*.8,1,-3);
    const game={asset:'fat-bee-meadow',x:screen.position.x,z:-3,color:'#ffc020'};
    return {screen,game,occupant:{name:'Nova',id:i}};
  });
  const idle=banks.map(b=>b.screen.material.map);
  const paint=makeDemos(T,banks);
  function fresh(time,monitoring=false) {
    const snapshot=banks.map(b=>b.screen.material.map.version);
    paint(time,camera.position,false,monitoring,camera);
    return banks.filter((b,i)=>b.screen.material.map.version!==snapshot[i]).length;
  }
  assert.equal(fresh(0),2);
  assert.equal(fresh(.016),2);
  assert.ok(banks.every((b,i)=>b.screen.material.map!==idle[i]));
  camera.rotation.y=Math.PI;
  assert.equal(fresh(.2),0);
  assert.equal(fresh(.3,true),2);
  banks[0].occupant=null;fresh(.32,true);
  assert.equal(banks[0].screen.material.map,idle[0]);
});
