import { atmPosition, withdrawal } from '../street/cash-machine.js';

// The same cash network as the arcade, with a new terminal on Metro Centre.
export function buildCashMachine(T,scene,{box,face,sprite,lit,glow,obstacles}) {
  const {x,z}=atmPosition,body=new T.Group();
  body.position.set(x,0,z);scene.add(body);
  const slab=(y,d,w,h,l,m)=>box(0,y,d,w,h,l,m,body);
  const print=(y,z,w,h,map)=>{
    map.magFilter=T.LinearFilter;
    const p=face(0,y,z,w,h,map,body);p.material.toneMapped=false;return p;
  };
  const alloy='#345164',night='#080f22',ice=lit('#37fff0'),pink=lit('#ff247d');
  slab(1.14,0,1.03,2.24,.68,alloy);
  slab(1.18,.344,.98,2,.036,night);
  slab(.11,.025,1.12,.15,.82,night);
  slab(.19,.048,1.10,.026,.78,ice);
  for(const s of [-1,1]){
    box(s*.51,1.31,.37,.085,2.23,.16,alloy,body);
    box(s*.51,1.51,.458,.029,1.71,.021,ice,body);
    for(let i=0;i<4;i++) box(s*.51,.32+i*.076,.46,.044,.037,.015,pink,body).rotation.z=-.35;
  }
  slab(2.31,.1,1.17,.38,.86,night);
  for(const y of [2.12,2.50])slab(y,.11,1.19,.022,.88,y>2.2?ice:pink);
  const logo=sprite(600,166,c=>{
    c.fillStyle='#0d1833';c.fillRect(0,0,600,166);
    c.fillStyle='#fb488c';
    for(const x of [24,62,100,471,509,547]){c.save();c.translate(x,30);c.transform(1,0,-.19,1,0,0);c.fillRect(0,0,24,106);c.restore();}
    c.fillStyle='#95fff9';c.font='italic 900 145px Arial';c.textAlign='center';c.fillText('ATM',295,134,314);
  });
  print(2.31,.539,1.136,.331,logo);
  const display=paid=>sprite(640,406,c=>{
    c.fillStyle='#071229';c.fillRect(0,0,640,406);
    c.fillStyle='#203350';for(let i=0;i<406;i+=8)c.fillRect(0,i,640,1);
    c.fillStyle='#58f4ee';c.font='bold 29px monospace';c.fillText('METRO CENTRE  /  07',29,48);
    c.fillRect(29,65,578,3);c.fillStyle=paid?'#61ffbe':'#f4ffff';
    c.font='italic 900 76px Arial';c.fillText(paid?'DISPENSED':'WITHDRAW',27,169,575);
    c.fillStyle='#ff4d99';c.font='900 63px Arial';c.fillText(withdrawal+' NOTES',28,247);
    c.fillStyle='#67fff4';c.font='bold 25px monospace';
    c.fillText(paid?'TRANSACTION COMPLETE':'ARCADE  /  CASINO',31,340);
    c.fillRect(28,363,paid?580:344,8);
  });
  const ready=display(false),paid=display(true);
  slab(1.75,.39,.94,.66,.12,alloy);
  const screen=print(1.75,.456,.878,.555,ready);
  slab(1.22,.45,.88,.19,.31,alloy);
  for(let row=0;row<4;row++) for(let col=0;col<3;col++)
    box(-.28+col*.107,1.325,.388+row*.061,.09,.024,.048,
      row===3 && col===2?ice:night,body);
  box(.22,1.342,.41,.24,.067,.077,night,body);
  box(.22,1.344,.45,.19,.014,.008,ice,body);
  slab(.94,.381,.74,.196,.073,alloy);
  slab(.94,.422,.66,.082,.025,night);
  slab(.882,.435,.64,.013,.02,ice);
  slab(.77,.435,.74,.052,.32,alloy);
  for(let i=0;i<6;i++)slab(.29+.062*i,.375,.71,.029,.05,alloy);
  obstacles.push([x-.58,x+.58,z-.36,z+.6]);
  glow(x,.046,z+.9,2.7,2.6,'#05fff3',.38,true);
  glow(x,2.29,z+.55,1.87,.76,'#41fcff',.16);
  const noteMap=sprite(360,150,c=>{
    c.fillStyle='#18706f';c.fillRect(0,0,360,150);
    c.strokeStyle=c.fillStyle='#98ffcf';c.lineWidth=5;c.strokeRect(8,8,344,134);
    c.font='italic 900 58px Arial';c.fillText('JEDIN',90,96);c.font='bold 38px Arial';c.fillText('1',25,53);c.fillText('1',308,125);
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
