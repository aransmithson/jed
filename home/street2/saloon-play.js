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

function billiards(view,getNet){
  const {poolBalls,cue,poolLine}=view,f=field.pool,r=f.radius;
  const balls=poolBalls.map(token),white=balls[0],match=state();
  let potted=0,line={x:0,z:-1},stroke={x:0,z:0},scratch=false;
  let table=null,localShot=false;

  const myId=()=>getNet()?.me()?.id;
  const isOwner=()=>!table || !table.players?.length || table.players[0].id===myId();

  function rack(){
    place(white,0,.93,f.top+r);
    let i=1;
    for(let row=0;row<3;row++)for(let col=0;col<=row;col++)
      place(balls[i++],(col-row/2)*r*2.035,-.71-row*r*1.757,f.top+r);
    match.phase='idle';match.shots=0;potted=0;scratch=false;localShot=false;
  }
  function respot(){
    for(let z=.94;z>=-1.5;z-=.15)for(const x of [0,-.25,.25,-.50,.50]){
      if(balls.slice(1).every(b=>b.out||Math.hypot(b.x-x,b.z-z)>r*2.05)){
        place(white,x,z,f.top+r);return;
      }
    }
  }
  function aim(p){
    if(!isOwner()){poolLine.visible=false;cue.visible=false;return;}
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
  function applySnapshot(s){
    if(!s?.balls)return;
    s.balls.forEach(([x,z,out],i)=>{
      const b=balls[i];if(!b)return;
      b.x=x;b.z=z;b.vx=b.vz=0;b.out=!!out;
      b.mesh.visible=!out;if(!out)b.mesh.position.set(x,f.top+r,z);
    });
    match.shots=s.shots ?? match.shots;
    potted=s.potted ?? balls.slice(1).filter(b=>b.out).length;
    match.phase=s.done ? 'done' : 'ready';
    if(s.done)match.finish=3;
  }
  function settle(){
    const delta=balls.slice(1).filter(b=>b.out).length-potted;potted+=delta;
    if(white.out){scratch=true;respot();}
    const result=scratch?'Scratch · cue ball returned':delta?'Pocketed '+delta:'No pocket';
    const done=potted===6||match.shots>=8;
    if(localShot){
      getNet()?.send({game:'pool',action:'settle',state:{
        balls:balls.map(b=>[+b.x.toFixed(3),+b.z.toFixed(3),b.out?1:0]),
        shots:match.shots,potted,done
      }});
      if(done){
        const total=potted===6?'Table cleared in '+match.shots+' shots':'Eight shots · '+potted+'/6 pocketed';
        match.notify(total+' · New rack coming up');
      }else match.notify(result+' · '+potted+'/6 in · '+(8-match.shots)+' shots left');
    }
    if(done){match.phase='done';match.finish=3;}
    else match.phase='ready';
    localShot=false;
  }
  function update(dt){
    if(match.phase==='done'){
      match.finish-=dt;
      if(match.finish<=0){
        if(isOwner())getNet()?.send({game:'pool',action:'reset'});
        rack();
      }
      return;
    }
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
  function launch(x,z,vx,vz,shots){
    white.x=x;white.z=z;white.out=false;white.mesh.visible=true;
    white.vx=vx;white.vz=vz;
    const sp=Math.hypot(vx,vz)||1;
    line={x:vx/sp,z:vz/sp};stroke={x,z};scratch=false;
    cue.rotation.y=Math.atan2(line.x,line.z);
    match.shots=shots;match.phase='moving';match.elapsed=0;poolLine.visible=false;
  }
  function use(p,notify){
    match.notify=notify;
    if(!isOwner()){notify(table.players[0].name+' is playing pool.');return;}
    if(match.phase==='idle'){
      match.phase='ready';
      getNet()?.send({game:'pool',action:'join'});
      Object.assign(p,{x:f.x,z:f.z+f.d+.92,yaw:0,pitch:-.25});
      notify('Six balls, eight shots. Look at a spot on the felt, then strike.');return;
    }
    if(match.phase!=='ready')return;
    aim(p);
    const speed=match.shots?2.51:3.72;
    const vx=line.x*speed,vz=line.z*speed,nextShots=match.shots+1;
    localShot=true;
    launch(white.x,white.z,vx,vz,nextShots);
    getNet()?.send({game:'pool',action:'shot',payload:{
      x:+white.x.toFixed(3),z:+white.z.toFixed(3),vx:+vx.toFixed(3),vz:+vz.toFixed(3),shots:nextShots
    }});
  }
  function receive(msg){
    if(msg.table!==undefined)table=msg.table;
    if(msg.action==='sync'){
      if(!table)rack();
      else if(table.state && match.phase!=='moving')applySnapshot(table.state);
    }else if(msg.action==='shot' && msg.payload){
      const {x,z,vx,vz,shots}=msg.payload;
      localShot=false;
      launch(x,z,vx,vz,shots);
    }else if(msg.action==='settle' && msg.state && !localShot){
      applySnapshot(msg.state);
    }
  }
  rack();
  return {id:'pool',use,update,receive,
    near:p=>distanceToTable(p,f)<=1.47&&looksTowards(p,f.x,f.z,-.06),
    hide(){poolLine.visible=false;if(match.phase!=='moving')cue.visible=false;},
    focus(p){if(match.phase==='ready'&&isOwner())aim(p);},
    label:()=>{
      if(!isOwner())return table.players[0].name+' is playing pool';
      return ({idle:'Play six-ball pool',ready:'Strike cue ball · '+(8-match.shots)+' shots left',
        moving:'Pool · balls rolling',done:'Pool · racking new game'})[match.phase];
    }};
}

// 2-player alternating shuffleboard (8 weights: P1 crimson 0,2,4,6 · P2 teal 1,3,5,7),
// or 4-weight solo practice when no second player joins.
function shuffleboard(view,getNet){
  const {pucks,shuffleLine,meter,powerFill}=view,f=field.shuffle,r=f.radius;
  const weights=pucks.map(token),match=state(),start=f.d-.27;
  let line={x:0,z:-1},power=.74;
  let table=null,localShot=false,activeSlot=0;

  const myId=()=>getNet()?.me()?.id;
  const twoPlayer=()=>table?.players?.length===2;
  const mySeat=()=>table?.players ? table.players.findIndex(p=>p.id===myId()) : -1;
  const myTurn=()=>!table || !table.players?.length || (mySeat()>=0 && table.turn===mySeat());
  const nextSlot=shot=>twoPlayer() ? shot : shot*2;
  const maxShots=()=>twoPlayer() ? 8 : 4;

  function stage(slot){
    activeSlot=slot;
    place(weights[slot],0,start,f.top+.002);
    match.phase='ready';match.elapsed=0;
  }
  function reset(){
    for(const t of weights){t.mesh.visible=false;t.out=true;t.vx=t.vz=0;}
    match.phase='idle';match.shots=0;activeSlot=0;localShot=false;
    meter.visible=shuffleLine.visible=false;
    place(weights[0],0,start,f.top+.002);
  }
  function zonePoints(t){
    if(t.out)return 0;
    const i=f.lines.findIndex(line=>t.z+r<=line);
    return i<0?0:3-i;
  }
  function scoreVersus(){
    // Classic shuffleboard: only the team with the furthest weight scores,
    // earning zone points for each weight ahead of the opponent's best.
    const team=p=>weights.filter((w,i)=>!w.out && i%2===p && zonePoints(w)>0);
    const a=team(0),b=team(1);
    const bestA=a.length ? Math.min(...a.map(w=>w.z)) : Infinity;
    const bestB=b.length ? Math.min(...b.map(w=>w.z)) : Infinity;
    if(bestA===bestB)return {winner:-1,pts:0};
    if(bestA<bestB)return {winner:0,pts:a.filter(w=>w.z<bestB).reduce((s,w)=>s+zonePoints(w),0)};
    return {winner:1,pts:b.filter(w=>w.z<bestA).reduce((s,w)=>s+zonePoints(w),0)};
  }
  function aim(p){
    if(!myTurn()){meter.visible=shuffleLine.visible=false;return;}
    const angle=clamp(Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),-.48,.48);
    line={x:-Math.sin(angle),z:-Math.cos(angle)};
    const puck=weights[activeSlot];
    puck.x=clamp(p.x-f.x,-f.w+r+.025,f.w-r-.025);
    puck.mesh.position.x=puck.x;
    drawGuide(shuffleLine,puck.x,start,f.top+.008,line,.65);
    meter.visible=true;powerFill.scale.x=.63*power;powerFill.position.x=-.315+.315*power;
  }
  function launch(slot,x,vx,vz,shots){
    activeSlot=slot;
    const t=weights[slot];
    place(t,x,start,f.top+.002);
    t.vx=vx;t.vz=vz;
    match.shots=shots;match.elapsed=0;match.phase='moving';
    shuffleLine.visible=meter.visible=false;
  }
  function applySnapshot(s){
    if(!s?.pucks)return;
    s.pucks.forEach(([x,z,out,vis],i)=>{
      const t=weights[i];if(!t)return;
      t.x=x;t.z=z;t.vx=t.vz=0;t.out=!!out;
      t.mesh.visible=!!vis;
      if(vis)t.mesh.position.set(x,f.top+(out?-.08:.002),z);
    });
    match.shots=s.shots ?? match.shots;
    if(s.done){match.phase='done';match.finish=4.2;}
    else if(match.shots<maxShots())stage(nextSlot(match.shots));
  }
  function use(p,notify){
    match.notify=notify;
    if(twoPlayer()){
      if(mySeat()<0){notify(table.players[0].name+' vs '+table.players[1].name+' at shuffleboard.');return;}
      if(!myTurn()){notify('Waiting for '+table.players[table.turn].name+' to slide.');return;}
      if(match.phase!=='ready')return;
    }else if(table?.players?.length===1 && mySeat()<0){
      // Second player drops into the live table as Teal (P2)!
      getNet()?.send({game:'shuffle',action:'join'});
      Object.assign(p,{x:f.x,z:f.z+f.d+1.00,yaw:0,pitch:-.27});
      notify('Joined '+table.players[0].name+' at shuffleboard · You are Teal!');
      return;
    }else if(match.phase==='idle'){
      getNet()?.send({game:'shuffle',action:'join'});
      Object.assign(p,{x:f.x,z:f.z+f.d+1.00,yaw:0,pitch:-.27});stage(0);
      notify('Four weights. Aim down the maple; release as the brass power bar fills.');return;
    }
    if(match.phase!=='ready')return;
    aim(p);
    const t=weights[activeSlot];
    const speed=Math.sqrt(2*shuffleDrag*(.47+4.22*power));
    const vx=line.x*speed,vz=line.z*speed,shots=match.shots+1;
    const nextTurn=twoPlayer() ? (table.turn+1)%2 : 0;
    localShot=true;
    launch(activeSlot,t.x,vx,vz,shots);
    getNet()?.send({game:'shuffle',action:'shot',nextTurn,payload:{
      slot:activeSlot,x:+t.x.toFixed(3),vx:+vx.toFixed(3),vz:+vz.toFixed(3),shots
    }});
  }
  function update(dt){
    if(match.phase==='done'){
      match.finish-=dt;
      if(match.finish<=0){
        if(mySeat()===0 || !table)getNet()?.send({game:'shuffle',action:'reset'});
        reset();
      }
      return;
    }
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
    const done=match.shots>=maxShots();
    if(localShot){
      getNet()?.send({game:'shuffle',action:'settle',state:{
        pucks:weights.map(w=>[+w.x.toFixed(3),+w.z.toFixed(3),w.out?1:0,w.mesh.visible?1:0]),
        shots:match.shots,done
      }});
    }
    if(twoPlayer()){
      if(done){
        const {winner,pts}=scoreVersus();
        match.phase='done';match.finish=4.2;
        if(mySeat()>=0)match.notify(winner<0 ? 'Shuffleboard · Tie 0–0' : table.players[winner].name+' wins '+pts+'–0!');
      }else{
        stage(nextSlot(match.shots));
        if(mySeat()>=0)match.notify(myTurn() ? 'Your turn · Slide weight' : table.players[table.turn].name+'’s turn');
      }
    }else{
      const t=weights[activeSlot],total=weights.reduce((sum,w)=>sum+zonePoints(w),0);
      const msg=t.out?'In the gutter':zonePoints(t)?zonePoints(t)+' point'+(zonePoints(t)===1?'':'s'):'Short of the scoring lines';
      if(done){
        match.best=Math.max(total,match.best??0);match.phase='done';match.finish=3.8;
        if(localShot)match.notify('Four weights · '+total+'/12 points · Best '+match.best);
      }else{
        if(localShot)match.notify(msg+' · Table total '+total+' · '+(4-match.shots)+' weights left');
        stage(nextSlot(match.shots));
      }
    }
    localShot=false;
  }
  function receive(msg){
    const prevCount=table?.players?.length ?? 0;
    if(msg.table!==undefined)table=msg.table;
    if(msg.action==='sync'){
      if(!table){reset();return;}
      if(prevCount<2 && twoPlayer()){
        // Fresh 8-weight head-to-head match starts cleanly when P2 joins!
        reset();stage(0);
        if(mySeat()>=0)match.notify(table.players[0].name+' (Copper) vs '+table.players[1].name+' (Teal)');
      }else if(table.state && match.phase!=='moving')applySnapshot(table.state);
    }else if(msg.action==='shot' && msg.payload){
      const {slot,x,vx,vz,shots}=msg.payload;
      localShot=false;
      launch(slot,x,vx,vz,shots);
    }else if(msg.action==='settle' && msg.state && !localShot){
      applySnapshot(msg.state);
    }
  }
  reset();
  return {id:'shuffle',use,update,receive,
    near:p=>Math.abs(p.x-f.x)<1.60&&p.z>f.z+f.d-.48&&p.z<f.z+f.d+1.82&&looksTowards(p,f.x,f.z,.40),
    hide(){meter.visible=shuffleLine.visible=false;},
    focus(p){if(match.phase==='ready'&&myTurn())aim(p);},
    label:()=>{
      if(twoPlayer()){
        if(mySeat()<0)return table.players[0].name+' vs '+table.players[1].name+' · Shuffleboard';
        if(match.phase==='moving')return 'Shuffleboard · weight sliding';
        if(match.phase==='done')return 'Shuffleboard · clearing weights';
        if(!myTurn())return 'Waiting for '+table.players[table.turn].name+'…';
        const mine=Math.floor(match.shots/2)+1;
        return 'Your turn · Slide '+mine+'/4 · '+Math.round(power*100)+'%';
      }
      if(table?.players?.length===1 && mySeat()<0)return 'Join '+table.players[0].name+' at shuffleboard';
      return ({idle:'Play table shuffleboard',ready:'Slide '+(match.shots+1)+'/4 · '+Math.round(power*100)+'% power',
        moving:'Shuffleboard · weight sliding',done:'Shuffleboard · clearing weights'})[match.phase];
    }};
}

function dartValue(x,y){
  const distance=Math.hypot(x,y);
  const ratio=distance/(1.02*320/768);
  if(ratio>1)return 0;if(ratio<=.04)return 50;if(ratio<=.095)return 25;
  const index=Math.floor(((Math.atan2(x,y)+tau+tau/40)%tau)/(tau/20));
  const multiplier=ratio>=.94?2:ratio>=.535&&ratio<=.595?3:1;
  return dartOrder[index]*multiplier;
}
function dartboard(view,getNet){
  const {dartMeshes,sight,dartScore}=view,f=field.darts,match=state();
  const hits=[];let flight=null,swayPhase=0,settled=null;
  let table=null,totals=[null,null],localShot=false,switchDelay=0;

  const myId=()=>getNet()?.me()?.id;
  const twoPlayer=()=>table?.players?.length===2;
  const mySeat=()=>table?.players ? table.players.findIndex(p=>p.id===myId()) : -1;
  const myTurn=()=>!table || !table.players?.length || (mySeat()>=0 && table.turn===mySeat());

  function paintBoard(){
    const versus=twoPlayer() ? {names:[table.players[0].name,table.players[1].name],totals,turn:table.turn} : null;
    dartScore(hits,versus);
  }
  function clearDarts(){
    for(const dart of dartMeshes){dart.visible=false;dart.rotation.set(0,0,0);}
    hits.length=0;match.shots=0;settled=null;flight=null;
  }
  function reset(){
    clearDarts();
    totals=[null,null];switchDelay=0;localShot=false;
    match.phase='idle';sight.visible=false;paintBoard();
  }
  function aim(p){
    if(!myTurn()){sight.visible=false;return {x:0,y:0,valid:false};}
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
  function launch(shotIndex,x0,y0,z0,x,y,wobble,spin){
    const dart=dartMeshes[shotIndex];if(!dart)return;
    flight={dart,x0,y0,z0,x,y,wobble,spin};
    dart.visible=true;dart.position.set(x0,y0,z0);
    match.phase='moving';match.shots=shotIndex+1;match.elapsed=0;sight.visible=false;
  }
  function use(p,notify){
    match.notify=notify;
    if(twoPlayer()){
      if(mySeat()<0){notify(table.players[0].name+' vs '+table.players[1].name+' at darts.');return;}
      if(!myTurn()){notify('Waiting for '+table.players[table.turn].name+' to finish their visit.');return;}
      if(match.phase!=='ready')return;
    }else if(table?.players?.length===1 && mySeat()<0){
      getNet()?.send({game:'darts',action:'join'});
      Object.assign(p,{x:23.5,z:f.z,yaw:-Math.PI/2,pitch:Math.atan2(f.y-eye,f.x-.037-23.5)});
      notify('Joined '+table.players[0].name+' at darts · High Three!');
      return;
    }else if(match.phase==='idle'){
      getNet()?.send({game:'darts',action:'join'});
      Object.assign(p,{x:23.5,z:f.z,yaw:-Math.PI/2,pitch:Math.atan2(f.y-eye,f.x-.037-23.5)});
      swayPhase=Math.random()*tau;
      match.phase='ready';match.elapsed=0;notify('High Three: aim the gold sight and throw three darts.');return;
    }
    if(match.phase!=='ready')return;
    const hit=aim(p);if(!hit.valid){notify('Aim inside the dart cabinet.');return;}
    const shotIndex=match.shots;
    const a=Math.random()*tau, spread=.016*Math.sqrt(Math.random());
    const tx=Math.max(-.55,Math.min(.55,hit.x+Math.cos(a)*spread));
    const ty=Math.max(-.60,Math.min(.60,hit.y+Math.sin(a)*spread));
    const wobble=Math.random()*tau, spin=(Math.random()<.5?-1:1)*(6+Math.random()*4);
    const x0=p.z-f.z+.16, y0=eye-f.y-.17, z0=f.x-p.x-.22;
    const nextTurn=twoPlayer() && shotIndex===2 ? 1 : (table?.turn ?? 0);
    localShot=true;
    launch(shotIndex,x0,y0,z0,tx,ty,wobble,spin);
    getNet()?.send({game:'darts',action:'shot',nextTurn,payload:{
      shot:shotIndex,x0:+x0.toFixed(3),y0:+y0.toFixed(3),z0:+z0.toFixed(3),
      x:+tx.toFixed(3),y:+ty.toFixed(3),wobble:+wobble.toFixed(3),spin:+spin.toFixed(2)
    }});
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
    if(switchDelay>0){
      switchDelay-=dt;
      if(switchDelay<=0){
        clearDarts();
        match.phase='ready';match.elapsed=0;swayPhase=Math.random()*tau;
        paintBoard();
      }
      return;
    }
    if(match.phase==='done'){
      match.finish-=dt;
      if(match.finish<=0){
        if(mySeat()===0 || !table)getNet()?.send({game:'darts',action:'reset'});
        reset();
      }
      return;
    }
    if(match.phase==='ready'){match.elapsed+=dt;return;}
    if(match.phase!=='moving')return;
    match.elapsed+=dt;
    const t=Math.min(1,match.elapsed/.37),{dart,x0,y0,z0,x,y,wobble,spin}=flight;
    const z=.037,arc=.15;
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
    const points=dartValue(x,y);hits.push(points);
    const total=hits.reduce((sum,n)=>sum+n,0);
    if(twoPlayer()){
      const who=totals[0]===null ? 0 : 1;
      if(match.shots===3){
        totals[who]=total;
        paintBoard();
        if(who===0){
          switchDelay=1.6;
          match.phase='switch';
          if(mySeat()>=0)match.notify(table.players[0].name+' scored '+total+' · '+table.players[1].name+'’s turn');
        }else{
          match.phase='done';match.finish=4.2;
          const [a,b]=totals,[n1,n2]=table.players.map(p=>p.name);
          const msg=a===b ? 'Tie '+a+'–'+b+'!' : (a>b ? n1+' wins '+a+'–'+b+'!' : n2+' wins '+b+'–'+a+'!');
          if(mySeat()>=0)match.notify('High Three · '+msg);
        }
      }else{
        paintBoard();
        match.phase='ready';match.elapsed=0;swayPhase=Math.random()*tau;
        if(localShot)match.notify((points===50?'Bullseye! 50':points?points+' scored':'No score')+' · '+total+' total · '+(3-match.shots)+' darts left');
      }
    }else{
      paintBoard();
      if(match.shots===3){
        match.best=Math.max(total,match.best??0);match.phase='done';match.finish=4;
        if(localShot)match.notify('High Three · '+hits.join(' + ')+' = '+total+' · Best '+match.best);
      }else{
        match.phase='ready';match.elapsed=0;swayPhase=Math.random()*tau;
        if(localShot)match.notify((points===50?'Bullseye! 50':points?points+' scored':'No score')+' · '+total+' total · '+(3-match.shots)+' darts left');
      }
    }
    localShot=false;
  }
  function receive(msg){
    const prevCount=table?.players?.length ?? 0;
    if(msg.table!==undefined)table=msg.table;
    if(msg.action==='sync'){
      if(!table){reset();return;}
      if(prevCount<2 && twoPlayer()){
        clearDarts();totals=[null,null];switchDelay=0;
        match.phase='ready';match.elapsed=0;paintBoard();
        if(mySeat()>=0)match.notify(table.players[0].name+' vs '+table.players[1].name+' · High Three!');
      }else paintBoard();
    }else if(msg.action==='shot' && msg.payload){
      const {shot,x0,y0,z0,x,y,wobble,spin}=msg.payload;
      if(shot===0 && hits.length)clearDarts();
      localShot=false;
      launch(shot,x0,y0,z0,x,y,wobble,spin);
    }
  }
  reset();
  return {id:'darts',use,update,receive,
    near:p=>p.x>f.x-4.4&&p.x<f.x-.18&&Math.abs(p.z-f.z)<1.48&&looksTowards(p,f.x,f.z,.72),
    hide(){sight.visible=false;},focus(p){if(match.phase==='ready'&&myTurn())aim(p);},
    label:()=>{
      if(twoPlayer()){
        if(mySeat()<0)return table.players[0].name+' vs '+table.players[1].name+' · Darts';
        if(match.phase==='moving')return 'Dart in flight';
        if(match.phase==='switch')return 'Switching thrower…';
        if(match.phase==='done')return 'High Three · '+totals[0]+' – '+totals[1];
        if(!myTurn())return 'Waiting for '+table.players[table.turn].name+'…';
        return 'Your turn · Throw dart '+(match.shots+1)+'/3';
      }
      if(table?.players?.length===1 && mySeat()<0)return 'Join '+table.players[0].name+' at darts';
      return ({idle:'Play High Three darts',ready:'Throw dart '+(match.shots+1)+'/3',
        moving:'Dart in flight',done:'High Three · '+hits.reduce((a,b)=>a+b,0)+' points'})[match.phase];
    }};
}

export function saloonPlay(view){
  let net=null;
  const getNet=()=>net;
  const games=[dartboard(view,getNet),shuffleboard(view,getNet),billiards(view,getNet)];
  function target(player){
    const selected=games.find(g=>g.near(player));
    for(const g of games){if(g===selected)g.focus(player);else g.hide();}
    return selected?{saloonGame:true,id:selected.id,label:selected.label()}:null;
  }
  function interact(selected,player,notify){
    games.find(g=>g.id===selected?.id)?.use(player,notify);
  }
  function update(dt){for(const g of games)g.update(dt);}
  function receive(msg){
    if(!msg)return;
    if(msg.all){
      for(const g of games)g.receive({action:'sync',table:msg.all[g.id] ?? null});
      return;
    }
    games.find(g=>g.id===msg.game)?.receive(msg);
  }
  function setNet(bridge){net=bridge;}
  // Keep players out of the pool and shuffleboard footprints.
  const bounds=[field.pool,field.shuffle].map(({x,z,w,d})=>[x-w-.28,x+w+.28,z-d-.28,z+d+.28]);
  function blocks(x,z){return bounds.some(([l,r,f,b])=>x>l&&x<r&&z>f&&z<b);}
  return {target,interact,update,blocks,receive,setNet};
}
