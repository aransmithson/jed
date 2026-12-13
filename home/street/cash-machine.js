export const withdrawal = 3;
export const atmPosition = { x: 5.92, z: 2.59 };

export function buildCashMachine(T, scene, {box, face, sign, sprite, lit, glow, obstacles}) {
  const { x, z } = atmPosition;
  const body = new T.Group();
  body.position.set(x, 0, z);
  scene.add(body);
  const slab = (y, depth, w, h, d, material) => box(0, y, depth, w, h, d, material, body);
  const print = (y, depth, w, h, map) => face(0, y, depth, w, h, map, body);
  const enamel = '#24394a', alloy = '#789195', ink = '#10242c', green = lit('#adf7c8');
  slab(1.12, 0, 1.02, 2.15, .68, enamel);
  slab(.11, .04, 1.08, .14, .78, '#18252e');
  slab(2.08, .08, 1.12, .29, .80, alloy);
  print(2.08, .486, 1.05, .235, sign('ATM', '#b8ffe0', '#133c40', 192)).material.toneMapped = false;
  slab(1.66, .35, .88, .61, .09, alloy);
  slab(1.65, .40, .75, .48, .04, ink);
  const display = label => sprite(384, 224, ctx => {
    ctx.fillStyle = '#102e31'; ctx.fillRect(0,0,384,224);
    ctx.fillStyle = '#8bc7b1'; ctx.font = 'bold 22px monospace'; ctx.fillText('JEDIN / CASH',22,40);
    ctx.fillRect(22,55,340,2);
    ctx.fillStyle = '#c2ffce'; ctx.font = 'bold 39px monospace'; ctx.fillText(label,22,120);
    ctx.font = '24px monospace'; ctx.fillText(withdrawal + ' ARCADE NOTES',22,175);
    ctx.fillStyle = '#09242b2e'; for(let row=0;row<224;row+=4) ctx.fillRect(0,row,384,1);
  });
  const ready = display('WITHDRAW'), paid = display('DISPENSED');
  const screen = print(1.65, .426, .68, .415, ready);
  screen.material.toneMapped = false;
  slab(1.17, .38, .88, .15, .30, alloy);
  for(let row=0;row<4;row++) for(let col=0;col<3;col++) {
    box(-.27+col*.086, 1.25, .35+row*.048, .073,.024,.039,
      row===3 && col===2 ? green : '#314758', body);
  }
  box(.226,1.29,.356,.20,.061,.045,ink,body);
  box(.226,1.292,.38,.13,.015,.007,green,body);
  slab(.91,.348,.71,.18,.055,alloy);
  slab(.94,.380,.59,.057,.014,ink);
  slab(.78,.40,.74,.036,.22,enamel);
  obstacles.push([x-.56,x+.56,z-.36,z+.53]);
  glow(x, .046, z+.8, 1.85, 2.15, '#8ef7d1', .22, true);

  const noteMap = sprite(240,100, ctx => {
    ctx.fillStyle='#a8c7a2';ctx.fillRect(0,0,240,100);
    ctx.strokeStyle=ctx.fillStyle='#315c54';ctx.lineWidth=4;ctx.strokeRect(7,7,226,86);
    ctx.textAlign='center';ctx.font='bold 37px Georgia';ctx.fillText('JEDIN',120,63);
    ctx.font='bold 20px Georgia';ctx.fillText('1',24,32);ctx.fillText('1',215,80);
  });
  const notes = Array.from({length:withdrawal}, () => {
    const note=print(.94,.39,.39,.18,noteMap);note.material.side=T.DoubleSide;
    note.visible=false;return note;
  });
  let time = 0;
  return {
    kind: 'atm',
    inReach(p) {
      const dx=p.x-x, dz=p.z-(z+.39), distance=Math.hypot(dx,dz);
      return dz>0 && distance<2.3 && (dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))>distance*.68;
    },
    dispense() { time=1.2; screen.material.map=paid; },
    update(dt, reduced) {
      if(time<=0)return;
      time=Math.max(0,time-dt);
      if(!time)screen.material.map=ready;
      notes.forEach((note,index)=>{
        const progress=Math.min(1,Math.max(0,(1.2-time-index*.13)/.72));
        note.visible=!reduced && progress>0 && progress<1;
        note.position.set((index-1)*.085*progress,.94+.14*Math.sin(progress*Math.PI)-.18*progress,.39+.47*progress);
        note.rotation.set(-1.12+.36*progress,0,(index-1)*.16*progress);
      });
    }
  };
}
