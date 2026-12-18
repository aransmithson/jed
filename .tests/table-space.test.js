import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { viewTable, boardCells, localHit, wheelMotion } from '../home/street2/table-space.js';
import { stations } from '../home/street2/casino-floor.js';
import { wheelOrder } from '../home/street2/casino-rules.js';
import { makePerson } from '../home/street2/people.js';
import * as layout from '../home/street2/table-space.js';

test('bus cards stay above their original printed multiplier as new cards arrive',()=>{
  for(const compact of [true,false]) {
    for(let size=1;size<=4;size++)for(let i=0;i<size;i++){
      const expected=(i-1.5)*(compact?.178:.297);
      assert.equal(layout.cardPosition('bus','player',i,size,compact).x,expected);
    }
  }
});

test('the near edge of the action row stays clear of the HUD in portrait and square overhead views',()=>{
  for(const aspect of [.46,.75,1,1.14]){
    const root=new T.Group(),camera=new T.PerspectiveCamera(55,aspect,.045,100);
    for(const id of ['blackjack','poker','bus','roulette']) {
      viewTable(T,camera,root,id,1,0);
      const p=new T.Vector3(.32,.035,.686).project(camera);
      assert.ok(p.y>-.875,[id,aspect,p.y].join(' '));
    }
  }
});

test('a side look never pushes the player controls below the bottom of the screen',()=>{
  for (const aspect of [1.2,1.6,1.78,2.17])for(const mode of [0,.6,1]){
    const root=new T.Group(),camera=new T.PerspectiveCamera(55,aspect,.045,100);
    for(const id of ['blackjack','roulette']) {
      viewTable(T,camera,root,id,mode,-1);
      const p=new T.Vector3(id==='roulette'?-1.17:-.81,.04,id==='roulette'?.587:.493).project(camera);
      assert.ok(p.y>-.86,[id,aspect,mode,p.y].join(' '));
    }
  }
});

test('every roulette bet is on the real table, projects into view and raycasts back to its centre',()=>{
  for(const aspect of [.46,.55,.86,1,1.34,1.78,2.12]){
    const root=new T.Group(),camera=new T.PerspectiveCamera(52,aspect,.035,100);
    root.position.set(0,1.104,21.45);root.rotation.y=Math.PI;root.updateMatrixWorld();
    const cells=boardCells(aspect<1.15);
    assert.equal(new Set(cells.map(r=>r.bet)).size,43);
    for(const overhead of [0,1]){
      viewTable(T,camera,root,'roulette',overhead,0);
      for(const {x,z,bet} of cells){
        const p=new T.Vector3(x,.008,z).applyMatrix4(root.matrixWorld).project(camera);
        assert.ok(Math.abs(p.x)<.98 && Math.abs(p.y)<.96,[aspect,bet,p.x,p.y].join(' '));
        const hit=localHit(T,camera,root,p.x,p.y,.008);
        assert.ok(Math.hypot(hit.x-x,hit.z-z)<1e-6);
      }
    }
  }
});

test('all seats expose the front of the table from above, including the rotated cashier',()=>{
  for(const s of stations){
    const root=new T.Group(),camera=new T.PerspectiveCamera(52,1.6,.04,100);
    root.position.set(s.x,1.104,s.z);root.rotation.y=Math.PI+(s.rotation||0);root.updateMatrixWorld();
    viewTable(T,camera,root,s.id,0,0);
    const relative=root.worldToLocal(camera.position.clone());
    assert.ok(relative.z>.6 && relative.y>.4,s.id);
    const p=new T.Vector3(0,0,s.id==='cashier'?.28:.58).applyMatrix4(root.matrixWorld).project(camera);
    assert.ok(p.y>-.96 && p.y<.95,s.id);
  }
});

test('the physical ball settles in the paid pocket on all 37 outcomes',()=>{
  for(const [i,n] of wheelOrder.entries()){
    const end=wheelMotion(1,n,1.48);
    const local=end.ball+end.rotor;
    assert.ok(Math.abs(Math.cos(local-i*2*Math.PI/37)-1)<1e-7);
    assert.ok(end.radius>.31 && end.radius<.4);
    assert.equal(end.lift,0);
  }
});

test('the croupier follows the deck, pushes a card, then returns the wrist to rest',()=>{
  const rig=makePerson(T,5,{dealer:true});
  const pose=progress=>{
    rig.animate(.12,{mode:'deal',service:{kind:'deal',progress,side:-.6}});
    return rig.root.getObjectByName('Right hand').position.clone();
  };
  const take=pose(.23),pass=pose(.57),rest=pose(1);
  assert.ok(pass.z>take.z+.08);
  assert.ok(pass.x<take.x-.09);
  assert.ok(rest.z<pass.z-.06);
  rig.dispose();
});
