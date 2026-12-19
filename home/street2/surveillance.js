import { buildSecurityRoom } from './security-room.js';
import { batchStaticScenery } from '../street/scenery-batching.js';

// Optical centre is at the end of the barrel, not at the mounting bracket.
// [display name, pivot, aim, vertical field of view, fixing height]
const plans = [
  ['WEST AISLE',  [-2.6,3.16,1.12],  [-2.62,1.18,-3.21],  63,3.91],
  ['EAST AISLE',  [2.95,3.19,-7.85],[2.28,1.36,-2.63],   61,3.91],
  ['CHANGE',      [-2.64,3.2,-5.3], [0,1.41,-7.4],       53,3.91],
  ['PRIZES',      [1.96,3.09,-6],   [3.64,1.56,-8.91],   58,3.91],
  ['ENTRANCE',  [-3.55,3.12,.29], [.8,1.18,1.03],      52,3.91],
  ['RELAX LOBBY', [-6.15,3.67,.64], [-12.28,1.28,-5.38], 58,4.38],
  ['SLEEP PODS',  [-15.95,3.63,-6.45],[-9.8,1.24,-1.35], 60,4.38],
  ['MOON ROOM',   [-7.2,3.54,-6.54],[-11.7,1.32,-10.4],  61,4.38],
  ['CROSSING',    [1.85,4.22,13.92],[0,1.87,1.88],       48,0],
  ['CINEMA',      [12.65,4.35,14.1],[10.4,1.95,2.26],    44,0],
  ['WEST LINK',   [-19.75,4.22,13.95],[-27.65,1.8,8.69], 56,0],
  ['EAST LINK',   [19.75,4.15,2.65],[27.1,1.75,9.25],    56,0],
];
const doorCamera = 3;

function mountCameras(T,scene,{box,solid,lit,obstacles}) {
  const rig = new T.Group();
  rig.name='Quay CCTV · physical mounts';
  const dark=solid('#14212c'), steel=solid('#7d98a6'), ivory=solid('#d3e5db');
  const barrel=new T.CylinderGeometry(1,1,1,20);
  const trim=lit('#54e7dc'),led=lit('#ff392d');
  function round(parent,x,y,z,r,h,m,front=false) {
    const part=new T.Mesh(barrel,m);
    part.scale.set(r,h,r);
    part.position.set(x,y,z);
    if(front)part.rotation.x=Math.PI/2;
    parent.add(part);
  }
  const cameras=plans.map(([label, pivot, aim, fov, ceiling],index)=>{
    const [x,y,z]=pivot;
    const head=new T.Group();
    head.position.set(x,y,z);
    head.lookAt(...aim);
    rig.add(head);
    if(ceiling) {
      box(x,ceiling-.025,z,.29,.07,.29,steel,rig);
      round(rig,x,(ceiling+y)/2,z,.043,ceiling-y,dark);
      round(rig,x,ceiling-.09,z,.091,.15,steel);
    } else {
      const postZ=z>10?z+.38:z-.39;
      obstacles.push([x-.13,x+.13,postZ-.13,postZ+.13]);
      round(rig,x,y/2,postZ,.065,y+.16,dark);
      round(rig,x,.23,postZ,.13,.46,steel);
      round(rig,x,y-.51,postZ,.069,.074,trim);
      box(x,y+.06,(z+postZ)/2,.098,.085,.49,steel,rig);
    }
    box(0,0,0,.28,.186,.37,ivory,head);
    box(0,.105,.035,.31,.033,.47,dark,head);
    box(0,-.018,.19,.245,.162,.04,dark,head);
    box(0,-.014,-.19,.244,.142,.025,steel,head);
    for(const s of [-1,1]){
      box(s*.143,.015,-.048,.009,.064,.18,dark,head);
      for(let i=0;i<3;i++)box(s*.15,.012,-.108+i*.048,.009,.039,.013,steel,head);
    }
    round(head,0,-.01,.229,.076,.088,dark,true);
    round(head,0,-.01,.271,.062,.009,trim,true);
    round(head,0,-.01,.277,.053,.012,solid('#031428'),true);
    round(head,-.012,.007,.286,.017,.006,lit('#748eda'),true);
    round(head,.098,-.06,.216,.014,.014,led,true);
    const cam=new T.PerspectiveCamera(fov,16/9,.28,index<8?24:70);
    cam.name='CCTV '+(index+1)+' · '+label;
    cam.position.copy(head.localToWorld(new T.Vector3(0,-.01,.299)));
    cam.lookAt(...aim);
    cam.updateMatrixWorld();
    // Physical cameras and feeds share their transform; they never use a device camera.
    scene.add(cam);
    return cam;
  });
  batchStaticScenery(T,rig);
  scene.add(rig);
  return cameras;
}

function screenMaterial(T,sprite,number,label,texture,clock) {
  const title=sprite(512,288,ctx=>{
    ctx.fillStyle='#02101cd9';ctx.fillRect(0,0,512,36);
    ctx.fillStyle='#7fffea';ctx.font='bold 23px monospace';ctx.fillText('CAM '+number,12,26);
    ctx.fillStyle='#e8ffff';ctx.fillText(label,117,26);
    ctx.fillStyle='#ff4a55';ctx.fillRect(427,13,11,11);
    ctx.fillStyle='#f1fffa';ctx.font='bold 19px monospace';ctx.fillText('LIVE',447,25);
    ctx.strokeStyle='#bcfff194';ctx.lineWidth=2;
    for(const x of [12,500]){
      ctx.beginPath();ctx.moveTo(x,257);ctx.lineTo(x,276);ctx.lineTo(x+(x===12?17:-17),276);ctx.stroke();
    }
  });
  title.magFilter=T.LinearFilter;
  return new T.ShaderMaterial({
    uniforms:{feed:{value:texture},title:{value:title},clock,focused:{value:0}},
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 v;uniform sampler2D feed,title;uniform float clock,focused;
      void main(){
        vec3 frame=texture2D(feed,v).rgb;
        float grey=dot(frame,vec3(.23,.67,.1));
        vec3 video=mix(frame,vec3(grey),.16)*vec3(.9,1.13,1.18);
        video*=.98+.04*sin(v.y*884.)+.085*step(.977,fract(v.y+clock*.24));
        vec4 ink=texture2D(title,v);
        vec2 edge=min(v,1.-v);
        float border=1.-step(.011,min(edge.x*1.778,edge.y));
        gl_FragColor=vec4(mix(mix(video,ink.rgb,ink.a),vec3(.14,1.,.84),focused*border),1.);
        #include <colorspace_fragment>
      }`,
    toneMapped:false
  });
}

export function buildSecurity(T,scene,kit,passage,mobile,rainway) {
  const room=buildSecurityRoom(T,scene,kit);
  const cameras=mountCameras(T,scene,kit);
  const clock={value:0};
  const size=mobile?16:24;
  const makeTarget=n=>new T.WebGLRenderTarget(16*n,9*n,{colorSpace:T.SRGBColorSpace});
  const feeds=cameras.map((camera,i)=>{
    const number=String(i+1).padStart(2,'0'), label=plans[i][0];
    const target=makeTarget(size);
    const screen=room.screens[i];
    screen.material.dispose();
    screen.material=screenMaterial(T,kit.sprite,number,label,target.texture,clock);
    return {camera,number,label,target,screen,updates:0};
  });
  const detail=makeTarget(mobile?50:80);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
  ortho.position.z=1;
  quad.frustumCulled=false;
  const viewport=new T.Vector2();
  let selected=-1,roundRobin=0,last=-10,previewUntil=-1,live=false;
  const inside=p=>p.z< -9.25 && p.x> -2 && p.x<5;
  function focus(p) {
    if(!inside(p) || Math.cos(p.yaw)<.27)return null;
    const dz=p.z+15.388;
    const x=p.x-Math.tan(p.yaw)*dz;
    const y=1.63+Math.tan(p.pitch)*dz/Math.cos(p.yaw);
    if(x< -1.9 || x>4.89 || y<.07 || y>4.3)return null;
    let index=0, best=Infinity;
    feeds.forEach(({screen},i)=>{
      const d=Math.hypot(screen.position.x-x,screen.position.y-y);
      if(d<best){best=d;index=i;}
    });
    return index;
  }
  function select(i) {
    selected=i==null?-1:(i+feeds.length)%feeds.length;
    last=-10;
    return feeds[selected];
  }
  function capture(renderer,index,target,time,reduced){
    const f=feeds[index];
    // Never sample a texture while it is the active framebuffer, even through a
    // second camera or a puddle. The rest of the world is rendered as-is.
    const previous=renderer.getRenderTarget();
    const visible=room.root.visible;
    room.root.visible=visible && index===doorCamera;
    f.screen.visible=false;
    try {
      const view=index>=8 ? rainway.update(renderer,f.camera,time,reduced,index>=10) : f.camera;
      renderer.setRenderTarget(target);
      renderer.render(scene,view);
      f.updates++;
    } finally {
      renderer.setRenderTarget(previous);
      f.screen.visible=true;
      room.root.visible=visible;
    }
  }
  function overlay(renderer,index,full){
    const f=feeds[index], mat=f.screen.material;
    quad.material=mat;
    const size=renderer.getSize(viewport);
    const w=Math.min(size.x,size.y*16/9);
    const width=full?w:Math.min(w*(mobile ? .54 : .35),340),height=width*9/16;
    const x=full?(size.x-width)/2:size.x-width-20;
    const y=full?(size.y-height)/2:size.y-height-(size.x<650 && size.y>540 ? 134 : 92);
    const clear=renderer.autoClear;
    if(full){renderer.clear();}
    renderer.autoClear=false;
    mat.uniforms.feed.value=full?detail.texture:f.target.texture;
    renderer.setViewport(x,y,width,height);
    renderer.render(quad,ortho);
    renderer.setViewport(0,0,size.x,size.y);
    mat.uniforms.feed.value=f.target.texture;
    renderer.autoClear=clear;
  }
  return {
    room,feeds,inside,focus,select,
    get live(){return live;},
    get selected(){return selected;},
    preview(){previewUntil=clock.value+2.85;last=-10;},
    update(time,dt,player,reduced){
      clock.value=time;
      passage.update(dt,reduced);
      room.root.visible=passage.showing || inside(player);
      live=inside(player) || (passage.showing && (time<previewUntil || (player.z< -4.7 && Math.abs(player.x)<5)));
      if(live){
        const highlighted=selected<0 ? focus(player) : null;
        feeds.forEach((f,i)=>{f.screen.material.uniforms.focused.value=highlighted===i?1:0;});
      }
      room.update(time,dt,reduced);
    },
    // One camera per tick, only when somebody can see the wall. A selected
    // camera gets the full refresh budget and a separate high resolution target.
    record(renderer,time,reduced) {
      const full=selected>=0, preview=time<previewUntil;
      if(!full && !live && !preview)return;
      if(time-last < (full ? 1/40 : mobile ? 1/36 : 1/65))return;
      // The short picture-in-picture reveal alternates with initialising the other feeds.
      const reveal=preview && (!live || feeds[doorCamera].last==null || time-feeds[doorCamera].last>.085);
      const i=full?selected:reveal?doorCamera:roundRobin;
      capture(renderer,i,full?detail:feeds[i].target,time,reduced);
      feeds[i].last=time;
      if(!full && !reveal) roundRobin=(i+1)%feeds.length;
      last=time;
    },
    present(renderer) {
      if(selected>=0)overlay(renderer,selected,true);
      else if(clock.value<previewUntil)overlay(renderer,doorCamera,false);
    }
  };
}
