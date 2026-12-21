import { canEnter,entrance,clubTarget,clubSpace,clubPoint,origin,depth,underground,useItem,stair } from './club-floor.js';
import { furnishClub } from './club-room.js?v=hidden';
import { clubEffects,ripDuration } from './club-fx.js?v=rip';

const labels={buy:'Buy flower · 1 coin',take:'Pick up bong',return:'Return bong',grind:'Grind flower',
  pack:'Pack bong',smoke:'Smoke bong',sofa:'Sit on sofa',stand:'Stand up',beanbag:'Meditate on beanbag',
  hookah:'Use hookah',console:'Choose arcade game',plant:'Inspect planter',stereo:'Play High Smoke'};
export function buildClub(T,scene,kit,artwork,secret){
  let room,fx,standing,seat,clock=0;
  function load(){
    if(room)return;
    room=furnishClub(T,scene,kit,artwork);
    fx=clubEffects(T,scene,kit,room.glass);
    room.root.visible=false;
    fx.rings.visible=false;
  }
  load();
  function bounds(x,z,deepOpen=false){
    if(x>entrance.x+.32 || z>=1)return null;
    return canEnter(x,z,deepOpen && x<stair.end-.28 ? 1 : secret.travel);
  }
  function checkPads(p,passage,sound,security,notify){
    if(passage.step(p)){
      sound.latch();security.preview();
      notify('A latch releases.');
    }
    if(secret.step(p)){
      load();sound.clubSound('switch');notify('A latch releases.');
    }
  }
  function active(p){return underground(p.x,p.z) && p.x<stair.end+.1;}
  function midRip(){return fx?.kind==='smoke' && fx.elapsed<ripDuration;}
  function inHand(w){
    if(!w.bong)return null;
    return w.bud==='ground'?'pack':w.bud==='packed'?'smoke':null;
  }
  function target(p,w,audible){
    const index=secret.plantAt(p);
    if(index>=0)return {club:true,kind:'plant',index,label:labels.plant};
    if(!active(p))return null;
    const station=clubTarget(p);
    let kind=seat?'stand':station?.kind;
    if(midRip() && kind!=='stand' && kind!=='stereo')return null;
    if(kind==='take' && w.bong)kind='return';
    if(kind==='grind' && w.bud==='ground' && w.bong)kind='pack';
    if(!kind)kind=inHand(w);
    return kind?{club:true,kind,station,label:kind==='stereo' && audible?'Mute sound':labels[kind]}:null;
  }
  function hint(p,w,audible){
    if(!underground(p.x,p.z))return '';
    if(!active(p))return 'Low Tide   /   Relax upstairs';
    if(seat)return 'Look around · Move to stand';
    if(!audible && p.x>stair.end-2.24)return 'Low Tide   /   Turn on sound for High Smoke';
    if(w.bud==='whole')return w.bong?'Grinder on the right of the counter.':'Glass on the left · Grinder on the right.';
    if(w.bud==='ground' && !w.bong)return 'Borrow a bong at the glass end of the counter.';
    return 'Low Tide   /   Hookahs · Free play · Meditation';
  }
  function stand(p){
    if(!standing)return;
    Object.assign(p,standing);standing=null;seat=null;
  }
  function interact(t,p,w,sound,save,notify){
    const {kind,station}=t;
    if(kind==='plant'){
      if(secret.press(t.index)){
        sound.clubSound('switch');notify('A soft click.');
      }else notify('The leaves rustle.');
      return;
    }
    if(!active(p))return;
    if(kind==='sofa'){
      standing={x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch};
      seat=station;
      Object.assign(p,clubPoint(seat.x,seat.z),{yaw:seat.yaw,pitch:-.08});
      return;
    }
    if(kind==='stand'){stand(p);return;}
    if(midRip())return;
    if(kind==='beanbag'||kind==='console')return kind;
    if(fx.elapsed<1.57 && ['smoke','hookah'].includes(fx.kind))return;
    if(kind==='hookah'){
      fx.start(kind);sound.clubSound('bubbles');return;
    }
    if(!useItem(w,kind)){
      if(kind==='buy' && !w.bud)notify('You need 1 coin. Use the change desk or game library.');
      else if(w.bud==='packed')notify('Your bong is packed.');
      else if(w.bud==='ground')notify('Already ground. Pick up a bong at the left end.');
      else if(w.bud==='whole')notify('You already have flower. Try the grinder on the right.');
      else notify('Buy flower from the host first.');
      return;
    }
    save();fx.start(kind,sound.clubSound);
    if(kind!=='smoke')sound.clubSound(({buy:'coins',take:'switch',return:'switch',grind:'grind',pack:'pack'})[kind]);
    const message={buy:'Flower bought · 1 coin',take:'Bong in hand',return:'Bong returned',grind:'Flower ground',pack:'Bong packed'}[kind];
    if(message)notify(message);
  }
  function update(dt,p,w,reduced,audible,deepOpen=false){
    if((secret.lock.open || deepOpen) && (underground(p.x,p.z) || deepOpen || Math.hypot(p.x-entrance.x,p.z-entrance.z)<7))load();
    if(!room)return;
    if(fx.kind==='smoke' && !active(p))fx.start('');
    room.root.visible=(secret.travel>0 || deepOpen) && (underground(p.x,p.z) || deepOpen || (p.x< -5.51 && p.z<1.84));
    room.setLit(room.root.visible);
    fx.rings.visible=room.root.visible;
    if(!room.root.visible)return;
    if(!reduced)clock+=dt;
    room.atmosphere(clock,reduced,audible);
    room.loan.visible=!w.bong;
    const lid=room.grinder.userData.lid;
    const grinding=fx.kind==='grind' && fx.elapsed<.69 && !reduced;
    lid.rotation.y=grinding?Math.sin(fx.elapsed*28)*1.62:0;
    lid.position.y=.038+(grinding?.019*Math.sin(fx.elapsed*4.55):0);
    const {x,z}=clubSpace(p);
    for(const {host,rig,x:gx,z:gz} of room.residents){
      const serving=host && fx.kind==='buy' && fx.elapsed<1.04 && !reduced;
      const look=host ? Math.atan2(x-gx,z-gz)*.7 : Math.sin(clock*.51+gz)*.34;
      rig.animate(dt,{mode:host?(serving?'agree':'idle'):'sit',phase:clock,look,pitch:host?-.065:0});
    }
  }
  function cameraTV(camera){
    const d=Math.max(2.26,2.48/(camera.aspect*Math.tan(camera.fov*Math.PI/360)));
    camera.position.set(origin.x,origin.y+1.97,origin.z-6.49+Math.min(6.2,d));
    camera.rotation.set(0,0,0);
  }
  return {bounds,checkPads,active,stand,target,hint,interact,update,cameraTV,
    hand(p,w){
      if(midRip())return null;
      const kind=inHand(w) || (seat?'hookah':null);
      return active(p)&&kind ? {kind,label:labels[kind]} : null;
    },
    choose(delta){return room.tv.choose(delta);},
    get seated(){return !!seat;},
    music(p){return underground(p.x,p.z)?Math.min(1,.075+depth(p.x)):0;},
    particles(dt,camera,reduced){return fx?.update(dt,camera,reduced);},
    render(renderer,w,reduced){fx?.render(renderer,w,reduced);}
  };
}
