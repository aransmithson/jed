import {localHit,clamp} from './table-space.js';
import {count,cyan,pink} from './table-art.js?v=physical';

// Native keyboard targets track the projected centres of the real meshes.
// Pointer selection is made in table metres, never on a painted screen.
export function tableControls(T,hud,canvas,camera,kit,refresh) {
  const layer=hud.querySelector('.table-controls');
  const cursor=new T.Vector3(),targets=new Map();
  const furniture=new T.Group(),pads=[],rack=[],chips=new Map();
  const hover=kit.box(furniture,0,0,0,1,.002,1,new T.MeshBasicMaterial({
    color:'#8cffff',transparent:true,opacity:.18,depthWrite:false
  }));
  let surface=null,drag=null,over=null,focus=null,orbit=0,desiredOrbit=0,compact=false;
  let actions=[],piles=0,keys=0,ghost;
  function begin(root,portrait) {
    if(surface!==root){
      surface=root;root.add(furniture);desiredOrbit=orbit=0;
    }
    compact=portrait;actions=[];piles=keys=0;
  }
  function register(id,label,x,y,z,w,d,run,extra={}) {
    actions.push({id,label,x,y,z,w,d,run:()=>{run();refresh();},...extra});
  }
  function getPad(i) {
    if(pads[i])return pads[i];
    const root=new T.Group();furniture.add(root);
    kit.box(root,0,.012,0,1,.024,1,'#020816');
    const edge=kit.box(root,0,.025,0,.988,.011,.974,kit.light(cyan));
    const screen=kit.readout(root,.963,.918,512);
    screen.obj.position.y=.031;
    return pads[i]={root,edge,screen};
  }
  function actionRow(items,withRack=false) {
    const cash=surface.userData.id==='cashier', rocket=surface.userData.id==='rocket';
    const wheel=surface.userData.id==='roulette';
    const mid=compact || !withRack ? 0 : (wheel?.645:.327);
    const sz=compact ? (cash?.64:.722) : !withRack ? (cash?1.15:1.45) : wheel?1.42:.86;
    const second=compact && items.length>3;
    items.forEach(([label,run,mode,disabled=false,suit],i)=>{
      const last=second && i===items.length-1;
      const n=last?1:second?items.length-1:items.length;
      const gap=compact?.011:.019;
      const w=Math.min((sz-gap*(n-1))/n,compact?.46:.55);
      const x=mid+(last?0:i-(n-1)*.5)*(w+gap);
      const z=cash?.283:rocket?(compact?.571:.45):compact?
        (second&&!last?.47:withRack||second?.626:.564):wheel?.594:.497;
      const d=cash?.166:compact?.119:wheel?.17:.164;
      const {root,edge,screen}=getPad(keys++);
      root.visible=true;root.scale.set(w,1,d);root.position.set(x,.003,z);
      const accent=mode==='accent',red=mode==='red';
      edge.material=kit.light(disabled?'#364a60':accent?cyan:red?pink:'#618fa9');
      const title=(suit && compact?suit:label.toUpperCase());
      screen.write(title,disabled?'#688899':accent?'#031524':red?'#ffb9ce':'#c4d7e6',
        disabled?'#121e30':accent?'#30c8ce':red?'#731438':'#102338',suit&&compact?'suit':'title',.64,.82);
      register(label.split(' ·')[0],label,x,.034,z,w,d,run,{disabled,immediate:rocket && label.startsWith('Cash out')});
    });
  }

  function chipRack(value,select,values,available,draggable=false) {
    const wheel=surface.userData.id==='roulette';
    const mid=compact?0:wheel?-.82:-.557;
    const gap=compact?.152:wheel?.229:.167;
    const z=compact?(wheel?.521:surface.userData.id==='rocket'?.365:.453):wheel?.587:.493;
    const r=compact?.055:wheel?.083:.067;
    values.forEach((n,i)=>{
      let item=rack[i];
      if(!item){
        const root=new T.Group();furniture.add(root);
        kit.drum(root,0,.006,0,.058,.012,'#031021');
        const rim=kit.ring(root,0,.013,0,.056,.0028,kit.light(cyan));
        rack[i]=item={root,rim};
      }
      if(item.n!==n){
        if(item.stack)item.stack.removeFromParent();
        item.stack=kit.token(item.root,n,2);item.n=n;
      }
      const x=mid+(i-1.5)*gap,disabled=n>available;
      item.root.visible=true;item.root.position.set(x,.002,z);item.root.scale.setScalar(r/.05);
      item.rim.material=kit.light(disabled?'#33435b':n===value?cyan:'#63768e');
      item.stack.position.y=n===value && !disabled?.026:.009;
      item.stack.scale.setScalar(disabled?.75:1);
      register('chip-'+n,'Bet '+count(n),x,.042,z,gap*.92,r*2.35,()=>select(n),
        {denomination:n,draggable,disabled,selected:n===value});
    });
    piles=values.length;
  }
  function end() {
    for(let i=piles;i<rack.length;i++)rack[i].root.visible=false;
    for(let i=keys;i<pads.length;i++)pads[i].root.visible=false;
    const keep=new Set();
    for(const a of actions) {
      keep.add(a.id);
      let button=targets.get(a.id);
      if(!button) {
        button=document.createElement('button');button.type='button';button.className='table-hit';
        button.dataset.action=a.id;
        button.addEventListener('click',e=>{if(e.detail===0 && !button.disabled)button.target.run();});
        button.addEventListener('focus',()=>{focus=a.id;});
        button.addEventListener('blur',()=>{focus=null;});
        targets.set(a.id,button);layer.append(button);
      }
      button.target=a;
      button.setAttribute('aria-label',a.label);
      button.disabled=!!a.disabled;
      if(a.selected!==undefined)button.setAttribute('aria-pressed',String(a.selected));
      if(a.denomination)button.dataset.value=a.denomination;
      if(a.bet!==undefined)button.dataset.bet=a.bet;
      if(a.amount) {button.dataset.amount=a.amount;button.setAttribute('aria-description','Bet: '+count(a.amount));}
      else {delete button.dataset.amount;button.removeAttribute('aria-description');}
    }
    for(const [id,b] of targets)if(!keep.has(id)) {b.remove();targets.delete(id);}
    projected=false;
  }

  let projected=false;
  const lastView=new T.Matrix4();
  function project() {
    if(!surface)return;
    const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(surface.matrixWorld);
    if(!projected || !lastView.equals(vp)){
      for(const b of targets.values()) {
        const {x,y,z,w,d}=b.target;
        cursor.set(x,y,z).applyMatrix4(vp);
        const cx=(cursor.x+1)*innerWidth*.5,cy=(1-cursor.y)*innerHeight*.5;
        // A small centre point for keyboard focus; the entire physical cell
        // is clickable thanks to the ray-plane intersection below.
        b.style.transform='translate('+(cx-5)+'px,'+(cy-5)+'px)';
      }
      lastView.copy(vp);projected=true;
    }
    const point=actions.find(a=>a.id===(focus||over));
    hover.visible=!!point && !point.disabled;
    if(hover.visible){
      hover.scale.set(point.w,.002,point.d);hover.position.set(point.x,point.y+.005,point.z);
    }
  }
  const pointAt=(e,y)=>localHit(T,camera,surface,2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,y);
  function pick(e) {
    const planes=new Map();
    let best=null,score=Infinity;
    for(const a of actions) {
      if(a.disabled)continue;
      if(!planes.has(a.y))planes.set(a.y,pointAt(e,a.y));
      const p=planes.get(a.y);if(!p)continue;
      const dx=Math.abs(p.x-a.x)/a.w,dz=Math.abs(p.z-a.z)/a.d;
      if(dx<=.53 && dz<=.54 && dx+dz<score){best=a;score=dx+dz;}
    }
    return best;
  }
  function cancel() {
    if(ghost)ghost.visible=false;
    drag=null;over=null;canvas.style.cursor='';
  }
  function onTable(e) {
    return surface && (e.target===canvas || e.target.closest('.table-hit'));
  }
  window.addEventListener('pointerdown',e=>{
    if(!onTable(e) || drag || !e.isPrimary || e.button!==0)return;
    const a=pick(e);
    e.preventDefault();focus=null;
    if(a?.immediate){a.run();return;}
    canvas.setPointerCapture(e.pointerId);
    drag={a,id:e.pointerId,x:e.clientX,y:e.clientY,origin:desiredOrbit};
  });
  window.addEventListener('pointermove',e=>{
    if(!surface)return;
    if(!drag){
      const a=onTable(e)?pick(e):null;over=a?.id;
      canvas.style.cursor=a?(a.draggable?'grab':'pointer'):'ew-resize';
      return;
    }
    if(e.pointerId!==drag.id)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
    if(!drag.moved)return;
    if(!drag.a) {desiredOrbit=clamp(drag.origin+(e.clientX-drag.x)/innerWidth*4,-1,1);return;}
    if(!drag.a.draggable)return;
    const n=drag.a.denomination??drag.a.amount;
    if(!chips.has(n))chips.set(n,kit.token(furniture,n));
    ghost=chips.get(n);
    const p=pointAt(e,.108);ghost.visible=!!p;
    if(p){ghost.position.copy(p);ghost.scale.setScalar(compact?.6:1);}
    over=pick(e)?.id;canvas.style.cursor='grabbing';
  });
  window.addEventListener('pointerup',e=>{
    if(!surface || drag?.id!==e.pointerId)return;
    const a=pick(e),from=drag.a,moved=drag.moved;
    cancel();
    if(!a || !from)return;
    if(moved && from.draggable && a.drop)a.drop(from.denomination??from.amount,from.bet);
    else if(a.id===from.id)a.run();
  });
  canvas.addEventListener('lostpointercapture',cancel);
  window.addEventListener('blur',cancel);
  return {begin,register,actionRow,rack:chipRack,end,project,
    update(dt,reduced) {
      orbit+=(desiredOrbit-orbit)*(reduced?1:-Math.expm1(-dt*13));
      if(Math.abs(orbit-desiredOrbit)<.0002)orbit=desiredOrbit;
      return orbit;
    },
    clear(){
      cancel();surface=null;focus=null;furniture.removeFromParent();
      targets.clear();layer.replaceChildren();actions=[];
    }
  };
}
