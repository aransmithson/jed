import { batchStaticScenery } from '../street/scenery-batching.js';
import { saloonPlay, field, pockets, dartOrder } from './saloon-play.js?v=bar2p';

const tau=Math.PI*2;
const walnut='#613723', edge='#42261d', brass='#bb8750', ivory='#f6dfac';
const poolPaint=['#faf2da','#daa82d','#315c98','#aa332d','#654166','#d66a26','#377454'];

// Marquetry, baize, maple and the bristle board are painted locally so
// these games never depend on a remote texture or a separate game page.
export function buildSaloonGames(T,scene,kit){
  const root=new T.Group(),fixed=new T.Group(),moving=new T.Group();
  root.name='Saloon game floor';root.add(fixed,moving);
  const unitDrum=new T.CylinderGeometry(1,1,1,32),sphere=new T.SphereGeometry(1,24,16);
  function group(parent,x,y,z,name){
    const g=new T.Group();g.position.set(x,y,z);g.name=name;parent.add(g);return g;
  }
  function box(parent,x,y,z,w,h,d,mat){return kit.box(x,y,z,w,h,d,mat,parent);}
  function mesh(parent,geometry,mat,x,y,z){
    const m=new T.Mesh(geometry,typeof mat==='string'?kit.solid(mat):mat);
    m.position.set(x,y,z);parent.add(m);return m;
  }
  function drum(parent,x,y,z,r,h,mat){
    const m=mesh(parent,unitDrum,mat,x,y,z);m.scale.set(r,h,r);return m;
  }
  function map(w,h,paint){
    const tex=kit.sprite(w,h,paint);tex.magFilter=T.LinearFilter;tex.anisotropy=4;return tex;
  }
  function print(parent,x,y,z,w,h,tex){
    return kit.face(x,y,z,w,h,tex,parent);
  }
  function flat(parent,x,y,z,w,h,tex){
    const p=print(parent,x,y,z,w,h,tex);p.rotation.x=-Math.PI/2;return p;
  }
  function write(c,value,x,y,size,colour=ivory){
    c.font='bold '+size+'px Georgia, serif';c.fillStyle=colour;
    c.textAlign='center';c.textBaseline='middle';c.fillText(value,x,y);
  }
  function plate(parent,x,y,z,width,title,yaw=0){
    const tex=map(640,96,c=>{
      c.fillStyle='#452a22';c.fillRect(0,0,640,96);
      c.strokeStyle='#c99c62';c.lineWidth=3;c.strokeRect(4,4,632,88);
      c.strokeRect(11,11,618,74);write(c,title,320,50,46,'#f6d79d');
      for(const u of [31,609]){c.beginPath();c.arc(u,47,4,0,tau);c.fillStyle='#c99c62';c.fill();}
    });
    const p=print(parent,x,y,z,width,width*.15,tex);p.rotation.y=yaw;
  }
  function feet(parent,xs,zs,y){
    for(const x of xs)for(const z of zs){
      for(const [cy,r,h,m] of [[.075,.135,.12,edge],[.157,.115,.045,brass],[.32,.087,.32,walnut],
        [.51,.111,.145,walnut],[.6,.120,.052,brass],[y-.17,.139,.24,edge]]){
        drum(parent,x,cy,z,r,h,m);
      }
    }
  }
  function guide(parent,count,span,colour){
    const g=group(parent,0,0,0,'Shot direction');
    const mark=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,10),kit.lit(colour),count);
    const pose=new T.Object3D();
    for(let i=0;i<count;i++){
      pose.position.set(0,0,(i+.8)/count);
      pose.scale.set(.012,.003,.010/span);pose.updateMatrix();mark.setMatrixAt(i,pose.matrix);
    }
    g.add(mark);g.visible=false;return g;
  }
  const pool=group(fixed,field.pool.x,0,field.pool.z,'Walnut pocket billiard table');
  const livePool=group(moving,field.pool.x,0,field.pool.z,'Billiards');
  const {w:pw,d:pd,top:pt}=field.pool;
  feet(pool,[-.78,.78],[-1.52,1.52],pt);
  box(pool,0,.67,0,pw*2+.20,.27,pd*2+.23,edge);
  box(pool,0,.815,0,pw*2+.25,.10,pd*2+.25,walnut);
  box(pool,0,.854,0,pw*2+.27,.023,pd*2+.26,brass);
  box(pool,0,pt-.049,0,pw*2,.094,pd*2,'#275642');
  const baize=map(480,880,c=>{
    c.fillStyle='#236248';c.fillRect(0,0,480,880);
    for(let i=0;i<880;i+=3){c.fillStyle=i%2?'#ffffff08':'#0d34210c';c.fillRect(0,i,480,1);}
    for(let i=0;i<480;i+=3){c.fillStyle='#dad6af06';c.fillRect(i,0,1,880);}
    for(const v of [235,645]){c.fillStyle='#b1b394';c.beginPath();c.arc(240,v,2.2,0,tau);c.fill();}
  });
  flat(pool,0,pt,0,pw*2,pd*2,baize);
  for(const s of [-1,1]){
    for(const end of [-1,1]){
      box(pool,s*(pw+.071),pt+.018,end*pd/2,.142,.108,pd-.20,walnut);
      box(pool,s*(pw+.001),pt+.022,end*pd/2,.065,.065,pd-.23,'#335b42');
      for(let j=1;j<=3;j++)box(pool,s*(pw+.085),pt+.074,end*pd*j/4,.023,.004,.023,ivory).rotation.y=Math.PI/4;
    }
    box(pool,0,pt+.018,s*(pd+.066),pw*2-.19,.108,.132,walnut);
    box(pool,0,pt+.022,s*pd,pw*2-.25,.065,.067,'#335b42');
    for(let j=-1;j<=1;j++)box(pool,pw*j/2,pt+.074,s*(pd+.08),.023,.004,.023,ivory).rotation.y=Math.PI/4;
    plate(pool,0,.685,s*(pd+.117),.82,'CROWN BILLIARDS',s===1?0:Math.PI);
  }
  for(const [x,z] of pockets){
    drum(pool,x,pt+.012,z,.137,.036,'#8a5935');
    drum(pool,x,pt+.031,z,.107,.009,'#211e19');
  }
  const poolBalls=poolPaint.map((colour,i)=>{
    const tex=map(384,192,c=>{
      c.fillStyle=colour;c.fillRect(0,0,384,192);
      if(i)for(const u of [96,288]){
        c.fillStyle='#f9ebca';c.beginPath();c.ellipse(u,96,20,25,0,0,tau);c.fill();
        write(c,i,u,98,31,'#29231f');
      }
    });
    const m=mesh(livePool,sphere,new T.MeshStandardMaterial({map:tex,roughness:.28}),0,0,0);
    m.name=i?'Object ball '+i:'Cue ball';m.scale.setScalar(field.pool.radius);return m;
  });
  const cue=group(livePool,0,pt+.054,0,'Shooting cue');
  // Local +Z is the direction of each shot; the tip sits behind the ball.
  for(const [z,r1,r2,len,mat] of [[-.115,.009,.010,.058,'#cee0cf'],[-.49,.010,.015,.72,'#dab481'],
    [-1.01,.015,.022,.32,'#664124'],[-1.23,.022,.023,.14,'#412921']]){
    mesh(cue,new T.CylinderGeometry(r1,r2,len,12),mat,0,0,z).rotation.x=Math.PI/2;
  }
  cue.visible=false;
  const poolLine=guide(livePool,16,1.5,'#e4d5a3');

  const shuffle=group(fixed,field.shuffle.x,0,field.shuffle.z,'Long maple shuffleboard');
  const liveShuffle=group(moving,field.shuffle.x,0,field.shuffle.z,'Shuffle weights');
  const {w:sw,d:sd,top:st}=field.shuffle;
  feet(shuffle,[-.42,.42],[-1.61,1.61],st);
  box(shuffle,0,.63,0,2*sw+.44,.23,2*sd+.4,edge);
  box(shuffle,0,st-.107,0,2*sw+.38,.055,2*sd+.34,'#365548');
  box(shuffle,0,st-.045,0,2*sw,.089,2*sd,'#a87548');
  for(const s of [-1,1]){
    box(shuffle,s*(sw+.20),st-.092,0,.105,.23,2*sd+.49,walnut);
    box(shuffle,s*(sw+.20),st+.02,0,.107,.015,2*sd+.48,brass);
    box(shuffle,0,st-.087,s*(sd+.20),2*sw+.50,.23,.10,walnut);
    plate(shuffle,0,.65,s*(sd+.206),.89,'FOUR WEIGHTS',s===1?0:Math.PI);
  }
  const maple=map(320,1280,c=>{
    const colours=['#ce9e65','#dab178','#d5a66f','#e1b985','#d2a772','#dbb27b','#cfa16d','#dfb480'];
    for(let i=0;i<8;i++){
      c.fillStyle=colours[i];c.fillRect(i*40,0,40,1280);
      for(let k=0;k<8;k++){
        c.strokeStyle=k%2?'#985f3329':'#fff1c81f';c.lineWidth=1.2;c.beginPath();
        for(let v=0;v<=1280;v+=16){
          const u=i*40+2+k*4.9+1.5*Math.sin(v*.017+i+k)+.8*Math.sin(v*.045+k);
          if(v)c.lineTo(u,v);else c.moveTo(u,v);
        }c.stroke();
      }
    }
    // Texture row zero is the -Z end. Match the painted lines to the
    // scoring boundaries in world metres, including the puck radius.
    const zones=field.shuffle.lines.map(z=>1280*(z+sd)/(2*sd));
    let previous=0;
    for(const [i,v] of zones.entries()){
      c.fillStyle='#633f31';c.fillRect(0,v-2,320,4);
      write(c,3-i,160,(previous+v)/2,i?36:40,'#674430');previous=v;
    }
    c.fillStyle='#855d3d';c.fillRect(0,1120,320,3);
    write(c,'COPPER RAIL',160,759,31,'#966f4b');
    c.fillRect(90,785,140,2);write(c,'S H U F F L E',160,810,17,'#956e47');
  });
  flat(shuffle,0,st+.001,0,2*sw,2*sd,maple);
  // 8 weights: even indices are P1 (copper/crimson), odd indices are P2 (steel/teal).
  const pucks=Array.from({length:8},(_,i)=>{
    const p2=i%2===1;
    const g=group(liveShuffle,0,0,0,(p2?'Teal':'Copper')+' weight '+(Math.floor(i/2)+1));
    drum(g,0,.020,0,.075,.039,'#675751');
    drum(g,0,.045,0,.073,.016,p2?'#9eb9c4':'#cc9456');
    drum(g,0,.055,0,.06,.012,p2?'#228a94':'#a14030');
    drum(g,0,.062,0,.021,.004,ivory);return g;
  });
  const shuffleLine=guide(liveShuffle,9,.58,'#713e2a');
  const meter=group(liveShuffle,0,st+.031,sd+.20,'Sliding weight power');
  box(meter,0,0,0,.68,.014,.064,edge);
  const powerFill=box(meter,0,.008,0,.63,.005,.045,kit.lit('#e2b665'));
  meter.visible=false;

  const darts=group(fixed,field.darts.x,field.darts.y,field.darts.z,'Fold-out darts cupboard');
  darts.rotation.y=-Math.PI/2;
  const liveDarts=group(moving,field.darts.x,field.darts.y,field.darts.z,'Darts in flight');
  liveDarts.rotation.y=-Math.PI/2;
  box(darts,0,0,-.062,1.23,1.32,.11,edge);
  for(const side of [-1,1]){
    box(darts,side*.77,0,-.067,.30,1.28,.062,walnut);
    box(darts,side*.768,0,-.031,.221,1.11,.02,'#303c34');
    for(const yy of [-.4,.4])box(darts,side*.60,yy,-.014,.067,.10,.027,brass);
    box(darts,side*.572,0,-.012,.035,1.24,.032,brass);
    box(darts,0,side*.627,-.012,1.17,.033,.035,brass);
  }
  const rim=drum(darts,0,0,-.004,.53,.074,'#242720');rim.rotation.x=Math.PI/2;
  const targetArt=map(768,768,c=>{
    const cx=384,cy=384,R=320;
    c.fillStyle='#242722';c.beginPath();c.arc(cx,cy,373,0,tau);c.fill();
    function wedge(ri,ro,start,end,colour){
      c.beginPath();c.arc(cx,cy,ro*R,start,end);c.arc(cx,cy,ri*R,end,start,true);
      c.closePath();c.fillStyle=colour;c.fill();c.lineWidth=1.8;c.strokeStyle='#b1a58b';c.stroke();
    }
    dartOrder.forEach((n,i)=>{
      const a=-Math.PI/2+i*tau/20,lo=a-tau/40,hi=a+tau/40;
      const base=i%2?'#d9bf90':'#2a302c',ring=i%2?'#507658':'#ae4838';
      wedge(.095,.535,lo,hi,base);wedge(.535,.595,lo,hi,ring);
      wedge(.595,.94,lo,hi,base);wedge(.94,1,lo,hi,ring);
      write(c,n,cx+Math.cos(a)*346,cy+Math.sin(a)*346,32,'#f9e7bf');
    });
    for(const [r,colour] of [[.095,'#5f8967'],[.04,'#b74c3c']]){
      c.beginPath();c.arc(cx,cy,r*R,0,tau);c.fillStyle=colour;c.fill();c.stroke();
    }
  });
  const dartFace=print(darts,0,0,.037,1.02,1.02,targetArt);
  dartFace.material.transparent=true;dartFace.material.alphaTest=.1;
  const chalk=map(192,768,c=>{
    c.fillStyle='#303c34';c.fillRect(0,0,192,768);
    write(c,'HIGH',96,72,42);write(c,'THREE',96,117,40);
    for(let i=0;i<5;i++){c.fillStyle='#9eab91';c.fillRect(19,158+125*i,154,2);}
    for(let i=0;i<3;i++)write(c,['I','II','III'][i],96,221+125*i,36,'#a8b296');
    write(c,'180',96,631,54,'#d8af76');
  });
  print(darts,-.768,0,-.017,.217,1.10,chalk);
  const slate=map(192,768,()=>{});print(darts,.768,0,-.017,.217,1.10,slate);
  function dartScore(hits,versus=null){
    const c=slate.image.getContext('2d');
    c.fillStyle='#303c34';c.fillRect(0,0,192,768);
    if(versus){
      const [n1,n2]=versus.names,[t1,t2]=versus.totals;
      write(c,n1.slice(0,8).toUpperCase(),96,56,28,versus.turn===0?'#f3c580':'#b8c4ac');
      write(c,'VS',96,90,20,'#9eab91');
      write(c,n2.slice(0,8).toUpperCase(),96,122,28,versus.turn===1?'#f3c580':'#b8c4ac');
      for(let i=0;i<3;i++)write(c,hits[i]??'–',96,217+125*i,58);
      c.fillStyle='#a3ad93';c.fillRect(22,532,148,3);
      write(c,(t1??'–')+' / '+(t2??'–'),96,631,42,'#f3c580');
    }else{
      write(c,'THIS',96,72,42);write(c,'VISIT',96,117,40);
      for(let i=0;i<3;i++)write(c,hits[i]??'–',96,217+125*i,62);
      c.fillStyle='#a3ad93';c.fillRect(22,532,148,3);
      write(c,hits.reduce((sum,n)=>sum+n,0),96,631,62,'#f3c580');
    }
    slate.needsUpdate=true;
  }
  const dartMeshes=Array.from({length:3},(_,i)=>{
    const g=group(liveDarts,0,0,0,'Dart '+(i+1));
    // Tip at the origin, tail points back towards the throwing line (+local Z).
    for(const [z,r,h,m] of [[.018,.004,.036,'#bbb8a3'],[.065,.014,.068,brass],[.122,.006,.056,'#8e7d69']]){
      drum(g,0,0,z,r,h,m).rotation.x=Math.PI/2;
    }
    for(const angle of [0,Math.PI/2]){
      const fin=mesh(g,sphere,'#b84934',0,0,.162);fin.scale.set(.028,.004,.034);fin.rotation.z=angle;
    }
    g.visible=false;return g;
  });
  const sight=mesh(liveDarts,new T.TorusGeometry(.026,.0035,6,28),kit.lit('#ffe892'),0,0,.043);
  sight.name='Dart sight';sight.visible=false;
  box(fixed,23.64,.080,26,.052,.024,1.12,brass);
  batchStaticScenery(T,fixed);scene.add(root);
  return saloonPlay({poolBalls,poolLine,cue,pucks,shuffleLine,meter,powerFill,dartMeshes,sight,dartScore});
}
