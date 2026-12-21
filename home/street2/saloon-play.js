export const field={
  pool:{x:16,z:21,w:.97,d:1.86,top:.938,radius:.047},
  shuffle:{x:23.7,z:22,w:.405,d:2.12,top:.90,radius:.075,lines:[-1.70,-1.21,-.68]},
  darts:{x:26.42,y:1.70,z:26}
};
export const pockets=[-1,1].flatMap(side=>[-1,0,1].map(end=>[side*field.pool.w,end*field.pool.d]));
export const dartOrder=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const tau=Math.PI*2,clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const eye=1.63+.065,shuffleDrag=.85;

function token(mesh){return {mesh,x:0,z:0,vx:0,vz:0,out:false};}
function place(t,x,z,y){
  Object.assign(t,{x,z,vx:0,vz:0,out:false});
  t.mesh.visible=true;t.mesh.position.set(x,y,z);
}
function advance(t,dt,drag,radius,roll){
  if(t.out)return;
  const speed=Math.hypot(t.vx,t.vz);if(!speed)return;
  const active=Math.min(dt,speed/drag),next=Math.max(0,speed-drag*dt);
  const travel=(speed+next)*.5*active/speed,dx=t.vx*travel,dz=t.vz*travel;
  t.x+=dx;t.z+=dz;t.vx*=next/speed;t.vz*=next/speed;
  if(roll){t.mesh.rotation.x+=dz/radius;t.mesh.rotation.z-=dx/radius;}
}
function contacts(tokens,radius,bounce){
  for(let i=0;i<tokens.length;i++)for(let j=i+1;j<tokens.length;j++){
    const a=tokens[i],b=tokens[j];
    if(a.out||b.out)continue;
    const dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz);
    if(dist>=2*radius)continue;
    const nx=dist?dx/dist:1,nz=dist?dz/dist:0,overlap=(2*radius-dist)/2;
    a.x-=nx*overlap;a.z-=nz*overlap;b.x+=nx*overlap;b.z+=nz*overlap;
    const impulse=((a.vx-b.vx)*nx+(a.vz-b.vz)*nz)*(1+bounce)/2;
    if(impulse<=0)continue;
    a.vx-=nx*impulse;a.vz-=nz*impulse;b.vx+=nx*impulse;b.vz+=nz*impulse;
  }
}
function drawGuide(line,x,z,y,dir,length){
  line.visible=true;line.position.set(x,y,z);line.rotation.y=Math.atan2(dir.x,dir.z);line.scale.z=length;
}
function looksTowards(p,x,z,cosine=.30){
  const dx=x-p.x,dz=z-p.z;return -dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw)>=Math.hypot(dx,dz)*cosine;
}
function distanceToTable(p,f){
  return Math.hypot(Math.max(0,Math.abs(p.x-f.x)-f.w),Math.max(0,Math.abs(p.z-f.z)-f.d));
}
function state(){return {phase:'idle',shots:0,elapsed:0,finish:0,best:null,notify:()=>{}};}

function billiards(view){
  const {poolBalls,cue,poolLine}=view,f=field.pool,r=f.radius;
  const balls=poolBalls.map(token),white=balls[0],match=state();
  let potted=0,line={x:0,z:-1},stroke={x:0,z:0},scratch=false;
  function rack(){
    place(white,0,.93,f.top+r);
    let i=1;
    for(let row=0;row<3;row++)for(let col=0;col<=row;col++)
      place(balls[i++],(col-row/2)*r*2.035,-.71-row*r*1.757,f.top+r);
    match.phase='idle';match.shots=0;potted=0;scratch=false;
  }
  function respot(){
    // Never put the cue ball inside another ball after a scratch.
    for(let z=.94;z>=-1.5;z-=.15)for(const x of [0,-.25,.25,-.50,.50]){
      if(balls.slice(1).every(b=>b.out||Math.hypot(b.x-x,b.z-z)>r*2.05)){
        place(white,x,z,f.top+r);return;
      }
    }
  }
  function aim(p){
    const vx=-Math.sin(p.yaw),vz=-Math.cos(p.yaw);
    const distance=p.pitch<-.05 ? (eye-f.top-r)/Math.tan(-p.pitch) : Infinity;
    const x=p.x+vx*distance-f.x-white.x,z=p.z+vz*distance-f.z-white.z;
    if(Number.isFinite(distance)&&distance<9&&Math.hypot(x,z)>.055){
      const len=Math.hypot(x,z);line={x:x/len,z:z/len};
    }else line={x:vx,z:vz};
    let reach=4.2;
    for(const [origin,velocity,half] of [[white.x,line.x,f.w],[white.z,line.z,f.d]]){
      if(Math.abs(velocity)>.001)reach=Math.min(reach,(Math.sign(velocity)*(half-r)-origin)/velocity);
    }
    // Show only the unobstructed path of the cue ball, up to object contact.
    for(const b of balls.slice(1)){
      if(b.out)continue;
      const dx=b.x-white.x,dz=b.z-white.z,forward=dx*line.x+dz*line.z;
      if(forward<=0)continue;
      const cross=dx*line.z-dz*line.x;
      if(Math.abs(cross)<r*2)reach=Math.min(reach,forward-Math.sqrt(4*r*r-cross*cross));
    }
    drawGuide(poolLine,white.x,white.z,f.top+.006,line,Math.max(.04,reach));
    cue.position.set(white.x,f.top+r+.009,white.z);
    cue.rotation.y=Math.atan2(line.x,line.z);cue.visible=true;
  }
  function settle(){
    const delta=balls.slice(1).filter(b=>b.out).length-potted;potted+=delta;
    if(white.out){scratch=true;respot();}
    const result=scratch?'Scratch · cue ball returned':delta?'Pocketed '+delta:'No pocket';
    if(potted===6||match.shots>=8){
      const total=potted===6?'Table cleared in '+match.shots+' shots':'Eight shots · '+potted+'/6 pocketed';
      match.notify(total+' · New rack coming up');match.phase='done';match.finish=3;
    }else{
      match.notify(result+' · '+potted+'/6 in · '+(8-match.shots)+' shots left');match.phase='ready';
    }
  }
  function update(dt){
    if(match.phase==='done'){match.finish-=dt;if(match.finish<=0)rack();return;}
    if(match.phase!=='moving')return;
    match.elapsed+=dt;
    const follow=match.elapsed/.19;
    cue.visible=follow<1;
    if(cue.visible){
      const offset=follow<.3?-.11+.40*follow:.01-(follow-.3)*.30;
      cue.position.set(stroke.x+line.x*offset,f.top+r+.009,stroke.z+line.z*offset);
    }
    for(const b of balls){
      advance(b,dt,.63,r,true);if(b.out)continue;
      if(pockets.some(([x,z])=>Math.hypot(b.x-x,b.z-z)<.126)){
        b.out=true;b.vx=b.vz=0;b.mesh.visible=false;continue;
      }
      for(const [coord,vel,edge] of [['x','vx',f.w-r],['z','vz',f.d-r]]){
        if(Math.abs(b[coord])>edge){
          b[coord]=Math.sign(b[coord])*edge;
          if(b[coord]*b[vel]>0)b[vel]*=-.82;
        }
      }
    }
    contacts(balls,r,.94);
    for(const b of balls)if(!b.out)b.mesh.position.set(b.x,f.top+r,b.z);
    if(!balls.some(b=>b.vx||b.vz))settle();
  }
  function use(p,notify){
    match.notify=notify;
    if(match.phase==='idle'){
      match.phase='ready';
      Object.assign(p,{x:f.x,z:f.z+f.d+.92,yaw:0,pitch:-.25});
      notify('Six balls, eight shots. Look at a spot on the felt, then strike.');return;
    }
    if(match.phase!=='ready')return;
    aim(p);stroke={x:white.x,z:white.z};scratch=false;
    const speed=match.shots?2.51:3.72;white.vx=line.x*speed;white.vz=line.z*speed;
    match.shots++;match.phase='moving';match.elapsed=0;poolLine.visible=false;
  }
  rack();
  return {id:'pool',use,update,
    near:p=>distanceToTable(p,f)<=1.47&&looksTowards(p,f.x,f.z,-.06),
    hide(){poolLine.visible=false;if(match.phase!=='moving')cue.visible=false;},
    focus(p){if(match.phase==='ready')aim(p);},
    label:()=>({idle:'Play six-ball pool',ready:'Strike cue ball · '+(8-match.shots)+' shots left',
      moving:'Pool · balls rolling',done:'Pool · racking new game'})[match.phase]};
}

function shuffleboard(view){
  const {pucks,shuffleLine,meter,powerFill}=view,f=field.shuffle,r=f.radius;
  const weights=pucks.map(token),match=state(),start=f.d-.27;
  let line={x:0,z:-1},power=.74;
  function stage(){
    place(weights[match.shots],0,start,f.top+.002);
    match.phase='ready';match.elapsed=0;
  }
  function reset(){
    for(const t of weights){t.mesh.visible=false;t.out=true;t.vx=t.vz=0;}
    match.phase='idle';match.shots=0;meter.visible=shuffleLine.visible=false;
    // A waiting weight on the board identifies the game before interaction.
    place(weights[0],0,start,f.top+.002);
  }
  function score(t){
    if(t.out)return 0;
    const i=f.lines.findIndex(line=>t.z+r<=line);
    return i<0?0:3-i;
  }
  function aim(p){
    const angle=clamp(Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),-.48,.48);
    line={x:-Math.sin(angle),z:-Math.cos(angle)};
    const puck=weights[match.shots];
    // The start can be slid across the baseline by sidestepping.
    puck.x=clamp(p.x-f.x,-f.w+r+.025,f.w-r-.025);
    puck.mesh.position.x=puck.x;
    drawGuide(shuffleLine,puck.x,start,f.top+.008,line,.65);
    meter.visible=true;powerFill.scale.x=.63*power;powerFill.position.x=-.315+.315*power;
  }
  function use(p,notify){
    match.notify=notify;
    if(match.phase==='idle'){
      Object.assign(p,{x:f.x,z:f.z+f.d+1.00,yaw:0,pitch:-.27});stage();
      notify('Four weights. Aim down the maple; release as the brass power bar fills.');return;
    }
    if(match.phase!=='ready')return;
    aim(p);const t=weights[match.shots];
    const speed=Math.sqrt(2*shuffleDrag*(.47+4.22*power));
    t.vx=line.x*speed;t.vz=line.z*speed;match.shots++;match.elapsed=0;
    match.phase='moving';shuffleLine.visible=meter.visible=false;
  }
  function update(dt){
    if(match.phase==='done'){match.finish-=dt;if(match.finish<=0)reset();return;}
    if(match.phase==='ready'){
      match.elapsed+=dt;power=.54+.46*Math.sin(match.elapsed*2.18+.45);return;
    }
    if(match.phase!=='moving')return;
    for(const t of weights)advance(t,dt,shuffleDrag,r,false);
    contacts(weights,r,.81);
    for(const t of weights){
      if(t.out)continue;
      if(Math.abs(t.x)>f.w-r*.26||Math.abs(t.z)>f.d-r*.26){
        t.out=true;t.vx=t.vz=0;
        if(Math.abs(t.x)>f.w-r*.26)t.x=Math.sign(t.x)*(f.w+.078);
        else t.z=Math.sign(t.z)*(f.d+.076);
      }
      t.mesh.position.set(t.x,f.top+(t.out?-.08:.002),t.z);
    }
    if(weights.some(t=>t.vx||t.vz))return;
    const t=weights[match.shots-1],total=weights.reduce((sum,t)=>sum+score(t),0);
    const msg=t.out?'In the gutter':score(t)?score(t)+' point'+(score(t)===1?'':'s'):'Short of the scoring lines';
    if(match.shots===4){
      match.best=Math.max(total,match.best??0);match.phase='done';match.finish=3.8;
      match.notify('Four weights · '+total+'/12 points · Best '+match.best);
    }else{match.notify(msg+' · Table total '+total+' · '+(4-match.shots)+' weights left');stage();}
  }
  reset();
  return {id:'shuffle',use,update,
    near:p=>Math.abs(p.x-f.x)<1.60&&p.z>f.z+f.d-.48&&p.z<f.z+f.d+1.82&&looksTowards(p,f.x,f.z,.40),
    hide(){meter.visible=shuffleLine.visible=false;},
    focus(p){if(match.phase==='ready')aim(p);},
    label:()=>({idle:'Play table shuffleboard',ready:'Slide '+(match.shots+1)+'/4 · '+Math.round(power*100)+'% power',
      moving:'Shuffleboard · weight sliding',done:'Shuffleboard · clearing weights'})[match.phase]};
}

function dartValue(x,y){
  const distance=Math.hypot(x,y);
  const ratio=distance/(1.02*320/768);
  if(ratio>1)return 0;if(ratio<=.04)return 50;if(ratio<=.095)return 25;
  const index=Math.floor(((Math.atan2(x,y)+tau+tau/40)%tau)/(tau/20));
  const multiplier=ratio>=.94?2:ratio>=.535&&ratio<=.595?3:1;
  return dartOrder[index]*multiplier;
}
function dartboard(view){
  const {dartMeshes,sight,dartScore}=view,f=field.darts,match=state();
  const hits=[];let flight=null,swayPhase=0,settled=null;
  function reset(){
    for(const dart of dartMeshes){dart.visible=false;dart.rotation.set(0,0,0);}
    hits.length=0;match.shots=0;match.phase='idle';dartScore(hits);sight.visible=false;settled=null;
  }
  function aim(p){
    const dx=-Math.sin(p.yaw),dz=-Math.cos(p.yaw);
    const run=(f.x-.037-p.x)/Math.max(.10,dx);
    const t=match.elapsed+swayPhase;
    // Multi-harmonic figure-eight hand sway so timing the throw matters.
    const swayX=.032*Math.sin(t*2.15)+.014*Math.sin(t*4.63+1.1);
    const swayY=.024*Math.sin(t*2.71+.6)+.011*Math.cos(t*5.19);
    const x=p.z+dz*run-f.z+swayX;
    const y=eye+Math.tan(p.pitch)*run-f.y+swayY;
    const valid=dx>.12&&Math.abs(x)<=.557&&Math.abs(y)<=.607;
    sight.visible=valid;if(valid)sight.position.set(x,y,.043);
    return {x,y,valid};
  }
  function use(p,notify){
    match.notify=notify;
    if(match.phase==='idle'){
      Object.assign(p,{x:23.5,z:f.z,yaw:-Math.PI/2,pitch:Math.atan2(f.y-eye,f.x-.037-23.5)});
      swayPhase=Math.random()*tau;
      match.phase='ready';match.elapsed=0;notify('High Three: aim the gold sight and throw three darts.');return;
    }
    if(match.phase!=='ready')return;
    const hit=aim(p);if(!hit.valid){notify('Aim inside the dart cabinet.');return;}
    const dart=dartMeshes[match.shots];
    // Slight release scatter plus random mid-air wobble phase.
    const a=Math.random()*tau, spread=.016*Math.sqrt(Math.random());
    const tx=Math.max(-.55,Math.min(.55,hit.x+Math.cos(a)*spread));
    const ty=Math.max(-.60,Math.min(.60,hit.y+Math.sin(a)*spread));
    flight={dart,x0:p.z-f.z+.16,y0:eye-f.y-.17,z0:f.x-p.x-.22,x:tx,y:ty,
      wobble:Math.random()*tau,spin:(Math.random()<.5?-1:1)*(6+Math.random()*4)};
    dart.visible=true;dart.position.set(flight.x0,flight.y0,flight.z0);
    match.phase='moving';match.shots++;match.elapsed=0;sight.visible=false;
  }
  function update(dt){
    if(settled){
      settled.t+=dt;
      const damp=Math.exp(-settled.t*11);
      if(damp<.01){
        settled.dart.rotation.set(settled.rx,settled.ry,settled.rz);
        settled=null;
      }else{
        settled.dart.rotation.x=settled.rx+.075*damp*Math.sin(settled.t*42);
        settled.dart.rotation.y=settled.ry+.055*damp*Math.cos(settled.t*37);
      }
    }
    if(match.phase==='done'){match.finish-=dt;if(match.finish<=0)reset();return;}
    if(match.phase==='ready'){match.elapsed+=dt;return;}
    if(match.phase!=='moving')return;
    match.elapsed+=dt;
    const t=Math.min(1,match.elapsed/.37),{dart,x0,y0,z0,x,y,wobble,spin}=flight;
    const z=.037,arc=.15;
    // Slight lateral/vertical flutter mid-flight that settles before impact.
    const air=Math.sin(Math.PI*t), flutter=air*(1-.5*t);
    const wx=.018*flutter*Math.sin(t*14+wobble);
    const wy=.014*flutter*Math.cos(t*12.5+wobble);
    dart.position.set(x0+(x-x0)*t+wx,y0+(y-y0)*t+arc*4*t*(1-t)+wy,z0+(z-z0)*t);
    const rx=Math.atan2(y-y0+arc*4*(1-2*t),z0-z)+.14*flutter*Math.sin(t*17+wobble);
    const ry=-Math.atan2(x-x0,z0-z)+.12*flutter*Math.cos(t*15+wobble);
    dart.rotation.set(rx,ry,t*spin);
    if(t<1)return;
    const baseRx=Math.atan2(y-y0-arc*4,z0-z), baseRy=-Math.atan2(x-x0,z0-z);
    settled={dart,rx:baseRx,ry:baseRy,rz:spin,t:0};
    const points=dartValue(x,y);hits.push(points);dartScore(hits);
    const total=hits.reduce((sum,n)=>sum+n,0);
    if(match.shots===3){
      match.best=Math.max(total,match.best??0);match.phase='done';match.finish=4;
      match.notify('High Three · '+hits.join(' + ')+' = '+total+' · Best '+match.best);
    }else{
      match.phase='ready';match.elapsed=0;swayPhase=Math.random()*tau;
      match.notify((points===50?'Bullseye! 50':points?points+' scored':'No score')+' · '+total+' total · '+(3-match.shots)+' darts left');
    }
  }
  reset();
  return {id:'darts',use,update,
    near:p=>p.x>f.x-4.4&&p.x<f.x-.18&&Math.abs(p.z-f.z)<1.48&&looksTowards(p,f.x,f.z,.72),
    hide(){sight.visible=false;},focus(p){if(match.phase==='ready')aim(p);},
    label:()=>({idle:'Play High Three darts',ready:'Throw dart '+(match.shots+1)+'/3',
      moving:'Dart in flight',done:'High Three · '+hits.reduce((a,b)=>a+b,0)+' points'})[match.phase]};
}

export function saloonPlay(view){
  const games=[dartboard(view),shuffleboard(view),billiards(view)];
  function target(player){
    const selected=games.find(g=>g.near(player));
    for(const g of games){if(g===selected)g.focus(player);else g.hide();}
    return selected?{saloonGame:true,id:selected.id,label:selected.label()}:null;
  }
  function interact(target,player,notify){
    const selected=games.find(g=>g.id===target?.id);
    if(selected?.near(player))selected.use(player,notify);
  }
  function update(dt){
    // Substeps keep ball contacts reliable even on a slow mobile frame.
    const steps=Math.max(1,Math.ceil(dt*120));
    for(let i=0;i<steps;i++)for(const game of games)game.update(dt/steps);
  }
  function blocks(x,z){
    // Half-extents include the rail/tray and the visitor's walking radius.
    return (Math.abs(x-field.pool.x)<field.pool.w+.36 && Math.abs(z-field.pool.z)<field.pool.d+.36)
      || (Math.abs(x-field.shuffle.x)<field.shuffle.w+.45 && Math.abs(z-field.shuffle.z)<field.shuffle.d+.45);
  }
  return {target,interact,update,blocks};
}
