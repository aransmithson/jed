import { buildSaloonRoom } from './saloon-room.js?v=smooth';
import { buildSaloonGames } from './saloon-games.js?v=bar2p';
import { buildSaloonService } from './saloon-service.js?v=radio';
import { insideSaloon, saloonBounds, makeCellarPad, ampKnob, turnSaloonSwitch } from './saloon-floor.js?v=radio';

const counter={x:17.5,z:26.26}, horseshoe={x:11.4,z:23.9};
const action=(kind,label,seat)=>({saloon:true,kind,label,seat});
function facing(p,item,reach,alignment=.48) {
  const dx=p.x-item.x, dz=p.z-item.z, d=Math.hypot(dx,dz);
  return d<=reach && (d<.18 || dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)>d*alignment);
}

export function buildSaloon(T,scene,kit) {
  const room=buildSaloonRoom(T,scene,kit);
  const games=buildSaloonGames(T,scene,kit);
  const service=buildSaloonService(T,scene,kit);
  const pad=makeCellarPad();
  let seated=null, returnTo=null, pour=0, sipping=0;
  function stand(p) {
    if (!seated) return;
    Object.assign(p,returnTo);
    seated=returnTo=null;
  }
  function target(p,w) {
    if (!insideSaloon(p.x,p.z)) return null;
    if (seated) return action('stand','Stand up');
    if (p.z<counter.z && facing(p,counter,2.5)) {
      if (w.spurGlass==='counter') return pour>0 ? null : action('collect','Pick up your drink');
      if (!w.spurGlass) return action('order','Order a Copper Mule · 1 coin');
    }
    if (facing(p,horseshoe,1.5)) return action('switch','Turn horseshoe');
    if (facing(p,ampKnob,1.28,.9)) return action('amp','Turn amp dial');
    const game=games.target(p);
    if (game) return game;
    const seat=room.seats.filter(s=>facing(p,s,1.55)).sort((a,b)=>
      Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];
    return seat ? action('sit',seat.label || 'Take a seat',seat) : null;
  }
  function interact(selected,p,w,save,notify) {
    const current=target(p,w);
    if (!current || !selected) return;
    if (current.saloonGame && selected.saloonGame) {games.interact(current,p,notify);return;}
    if (current.kind!==selected.kind) return;
    switch(current.kind) {
      case 'order':
        if (!w.coins) {notify('One arcade coin per drink.');return;}
        w.coins--; w.spurGlass='counter'; w.spurLatch ||= 1;
        save(); service.serve(); pour=1.85; notify('The bartender pours your Copper Mule.');break;
      case 'collect':
        w.spurGlass='held';save();notify('Copper Mule in hand.');break;
      case 'switch':
      case 'amp':
        if (current.kind==='amp') room.turnDial();
        if (turnSaloonSwitch(w,current.kind)) {save();notify('A soft click.');}
        else notify(current.kind==='amp' ? 'The dial turns.' : 'The iron shifts against the timber.');
        break;
      case 'sit':
        returnTo={x:p.x,z:p.z}; seated=current.seat;
        Object.assign(p,{x:seated.x,z:seated.z,yaw:seated.yaw,pitch:0});break;
      case 'stand': stand(p);break;
    }
  }
  return {
    target,interact,stand,seats:room.seats,inside:p=>insideSaloon(p.x,p.z),
    receive:games.receive,setNet:games.setNet,
    get seated(){return !!seated;},
    bounds(x,z) {
      const allowed=saloonBounds(x,z,room.doorTravel);
      if (allowed!==true || z<15.92) return allowed;
      return !room.blocks(x,z) && !games.blocks(x,z);
    },
    drink(w,save,notify) {
      if (w.spurGlass!=='held') return;
      delete w.spurGlass; save(); service.sip(); sipping=1.05; notify('You finish your Copper Mule.');
    },
    checkPad(p,w,save,notify) {
      if (pad(p,w)) {save();notify('You hear timber sliding.');}
    },
    update(dt,p,w,reduced,songTime,deepOpen=false) {
      room.update(dt,w.spurLatch===3,p,reduced,songTime,deepOpen);
      const nearby=p.x>8 && p.z>11 && p.z<32;
      service.update(dt,nearby,reduced,w.spurGlass);
      if (nearby) games.update(dt);
      pour=Math.max(0,pour-dt);sipping=Math.max(0,sipping-dt);
    },
    hand(w){return w.spurGlass==='held' || sipping>0;},
    render(renderer,w,reduced){service.render(renderer,w.spurGlass==='held',reduced);}
  };
}
