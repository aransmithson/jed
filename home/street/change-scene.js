import { makeAttendant } from './cashier-model.js?v=jed-idle';

export const exchangeDuration = 3.35;
export const firstCoin = 1.32;
export const coinInterval = .14;
const glide = t => { t=Math.max(0,Math.min(1,t));return t*t*(3-2*t); };

export function makeChangeScene(T, scene, sprite, cashier, count) {
  const root=new T.Group();root.position.z=cashier.z;scene.add(root);
  const jed=makeAttendant(T,root,sprite);
  const labels=['READY','1 NOTE',...Array.from({length:count},(_,i)=>(i+1)+(i===0?' COIN':' COINS'))];
  const screens=labels.map(label=>sprite(224,50,ctx=>{
    ctx.fillStyle='#112822';ctx.fillRect(0,0,224,50);
    ctx.fillStyle='#91ffc5';ctx.font='bold 34px monospace';ctx.textAlign='right';ctx.fillText(label,215,37);
  }));
  const readout=new T.MeshBasicMaterial({map:screens[0],toneMapped:false});
  const display=new T.Mesh(new T.PlaneGeometry(.50,.115),readout);display.position.set(-.70,1.58,-.087);root.add(display);
  const paper=sprite(512,240,ctx=>{
    ctx.fillStyle='#bbd0ad';ctx.fillRect(0,0,512,240);
    ctx.strokeStyle='#407766';ctx.lineWidth=4;ctx.strokeRect(10,10,492,220);ctx.strokeRect(18,18,476,204);
    for(let k=0;k<24;k++){
      ctx.beginPath();
      for(let x=19;x<494;x+=2){
        const y=29+k*7.8+Math.sin(x/15+k*.36)*6+Math.cos(x/39-k*.16)*5;
        if(x===19)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.lineWidth=.9;ctx.stroke();
    }
    ctx.fillStyle='#346957';ctx.beginPath();ctx.ellipse(256,118,57,74,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#d6dfb4';ctx.textAlign='center';ctx.font='italic bold 98px Georgia';ctx.fillText('J',254,148);
    ctx.fillStyle='#284c43';ctx.font='bold 42px Georgia';
    for(const [x,y] of [[51,69],[459,201]])ctx.fillText('1',x,y);
    ctx.font='bold 21px monospace';ctx.fillText('ARCADE NOTE',256,204);ctx.font='15px monospace';ctx.fillText('JDN • 1986',409,52);
  });
  const sheet=new T.PlaneGeometry(.245,.115,18,4);
  const ps=sheet.attributes.position;
  for(let i=0;i<ps.count;i++) ps.setZ(i,.009*Math.sin(ps.getX(i)*25)+.005*Math.cos(ps.getY(i)*38));
  sheet.computeVertexNormals();
  const note=new T.Mesh(sheet,new T.MeshBasicMaterial({map:paper,side:T.DoubleSide}));root.add(note);
  const stamp=sprite(128,128,ctx=>{
    ctx.fillStyle='#eab75d';ctx.fillRect(0,0,128,128);ctx.strokeStyle='#704926';ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(64,64,52,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#815328';ctx.font='bold italic 74px Georgia';ctx.textAlign='center';ctx.fillText('J',63,88);
  });
  const rim=new T.MeshStandardMaterial({color:'#e1a647',roughness:.36,metalness:.28});
  const mint=new T.MeshBasicMaterial({map:stamp});
  const disc=new T.CylinderGeometry(.052,.052,.012,32);
  const coins=Array.from({length:count},()=>{const m=new T.Mesh(disc,[rim,mint,mint]);root.add(m);return m;});
  const hide=()=>{note.visible=false;coins.forEach(c=>c.visible=false);};
  hide();jed.pose(1,0,0,0);
  const start=new T.Vector3(), finish=new T.Vector3(), look=new T.Vector3();
  const facing=new T.Quaternion(), endFacing=new T.Quaternion(), matrix=new T.Matrix4();
  const take=new T.Vector3(-.31,1.30,.30), till=new T.Vector3(-.44,1.43,-.013);
  let clock=1;
  let guestNearby=false, greetTime=1;
  return {
    watch(playerEye,dt) { jed.watch(playerEye,dt); },
    idle(dt, reduced, playerEye) {
      if(reduced) { jed.pose(1,0,0,0); return; }
      clock+=dt;
      const distance = Math.hypot(playerEye.x-cashier.x,playerEye.z-cashier.z);
      const approaching = playerEye.z > cashier.z && distance < 3.2;
      if(approaching && !guestNearby) { guestNearby=true; greetTime=0; }
      else if(distance > 4.1) guestNearby=false;
      greetTime=Math.min(1,greetTime+dt/1.05);
      jed.pose(clock,0,0,0,clock-1,Math.sin(Math.PI*greetTime)**2);
    },
    start(camera) {
      readout.map=screens[1];
      start.copy(camera.position);facing.copy(camera.quaternion);
      finish.set(.11,1.79,cashier.z+Math.max(1.23,.85/camera.aspect));
      look.set(.10,1.54,cashier.z-.04);
      endFacing.setFromRotationMatrix(matrix.lookAt(finish,look,camera.up));
    },
    frame(camera,t) {
      const shot=glide(t/.44)*(1-glide((t-2.96)/.39));
      camera.position.lerpVectors(start,finish,shot);camera.quaternion.slerpQuaternions(facing,endFacing,shot);
      const receive=glide((t-.24)/.55), transfer=glide((t-.83)/.54);
      const reach=receive*(1-transfer), pass=transfer*(1-glide((t-1.41)/.44));
      const sweep=glide((t-1.14)/.36)*(1-glide((t-2.46)/.35));
      jed.pose(clock+t,reach,pass,sweep);
      note.visible=t>.17 && t<1.44;
      if(note.visible) {
        note.position.set(-.19,1.29,.91).lerp(take,receive).lerp(till,transfer);
        note.position.y+=.042*Math.sin(receive*Math.PI);
        note.rotation.set(-.82+.24*Math.sin(receive*Math.PI)-.48*transfer,-.12+.20*transfer,.13-.30*receive);
        note.scale.setScalar(1-.84*glide((t-1.28)/.16));
      }
      const arrived=Math.min(count,Math.max(0,Math.floor((t-firstCoin-.34)/coinInterval)+1));
      readout.map=screens[arrived+1];
      coins.forEach((coin,i)=>{
        const raw=(t-firstCoin-i*coinInterval)/.34;
        coin.visible=raw>=0;
        if(!coin.visible)return;
        const f=glide(raw), x=.37+(i%5)*.12, z=.15+Math.floor(i/5)*.125;
        coin.position.set(.56+(x-.56)*f,1.214+.116*(1-f)+.045*Math.sin(f*Math.PI),.035+(z-.035)*f);
        coin.rotation.set(.9*(1-f),i*.64+f*2.7,.4*(1-f));
      });
    },
    end(){hide();readout.map=screens[count+1];jed.pose(clock,0,0,0);}
  };
}
