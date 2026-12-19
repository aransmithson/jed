import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { buildStage } from '../home/street2/saloon-stage.js';

test('the strumming arm clears the guitar throughout the picking cycle',()=>{
  const hall=new T.Group();
  const kit={box:()=>new T.Group(),face:()=>new T.Group(),sprite:()=>new T.Texture(),
    lit:()=>new T.MeshBasicMaterial(),solid:()=>new T.MeshStandardMaterial()};
  const stage=buildStage(T,hall,kit,()=>{});
  stage.update(0,false,0);
  const guitar=hall.getObjectByName('Copperbound six-string');
  const arm=['Embroidered sleeve','Wrist cuff','Strum hand'].map(name=>hall.getObjectByName(name));
  const inverse=new T.Matrix4(),local=new T.Matrix4(),p=new T.Vector3();
  let high=-Infinity,low=Infinity;
  for(const reduced of [false,true]) {
    for(let frame=0;frame<160;frame++){
      stage.update(0,reduced,frame/128);
      hall.updateMatrixWorld(true);
      inverse.copy(guitar.matrixWorld).invert();
      for(const mesh of arm){
        local.multiplyMatrices(inverse,mesh.matrixWorld);
        const vertices=mesh.geometry.attributes.position;
        for(let i=0;i<vertices.count;i++){
          p.fromBufferAttribute(vertices,i).applyMatrix4(local);
          // The guitar's lower bout is wider than the waist; include the
          // string height over the sound hole rather than just the wood.
          if(Math.abs(p.x)>.255 || Math.abs(p.y)>.206 || p.z<-.10) continue;
          const surface=Math.abs(p.y)<.026 ? .027 : .01;
          if(p.z<surface) assert.fail(mesh.name+' intersects guitar at frame '+frame);
        }
      }
      const y=p.setFromMatrixPosition(local).y;
      high=Math.max(high,y);low=Math.min(low,y);
    }
  }
  assert.ok(low<0 && high>.08,'the wrist should sweep across the strings');
});
