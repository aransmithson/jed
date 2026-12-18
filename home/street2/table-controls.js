// Every painted target has a co-located keyboard and screen-reader control.
// Retain the same buttons across animation frames so focus and drags survive.
export function tableControls(dialog,refresh) {
  const layer=dialog.querySelector('.table-controls');
  const targets=new Map();
  let pending,drag;
  const at=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.table-hit');
  function add(id,label,x,y,w,h,action,opts={}) {
    pending.push({id,label,x,y,w,h,action,...opts});
  }
  function cancel() {drag=null;refresh();}
  function bind(b) {
    // A tap on Leave removes the surface on pointerup. Don't let the later
    // emulated mouse click reach the street menu underneath it.
    b.addEventListener('touchend',event=>event.preventDefault(),{passive:false});
    b.addEventListener('click',e=>{
      // Physical releases are handled below, including the tap after a drag.
      if(e.detail===0 && !b.disabled){b.target.action();refresh();}
    });
    b.addEventListener('pointerdown',e=>{
      if(e.button!==0 || !e.isPrimary || b.disabled || drag)return;
      e.preventDefault();
      if(b.target.immediate){b.target.action();return;}
      b.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,source:b,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};
    });
    b.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId || !b.target.draggable)return;
      if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;
      if(!drag.moved)return;
      drag.x=e.clientX;drag.y=e.clientY;drag.over=at(e)?.target?.bet;
      refresh();
    });
    b.addEventListener('pointerup',e=>{
      if(drag?.id!==e.pointerId)return;
      const current=drag;
      drag=null;
      const over=at(e);
      if(!b.disabled && over && !over.disabled) {
        if(current.moved && over.target.drop) over.target.drop(b.target.denomination);
        else if(!current.moved && over===b) b.target.action();
      }
      refresh();
    });
    b.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)cancel();});
    b.addEventListener('pointercancel',cancel);
  }
  function sync() {
    const keep=new Set();
    for (const target of pending) {
      const {id,x,y,w,h,label,disabled,denomination,bet,amount,selected}=target;
      keep.add(id);
      let b=targets.get(id);
      if(!b){
        b=document.createElement('button');b.type='button';b.className='table-hit';
        b.dataset.action=id;bind(b);targets.set(id,b);layer.append(b);
      }
      b.target=target;
      b.setAttribute('aria-label',label);b.disabled=!!disabled;
      if(selected!==undefined)b.setAttribute('aria-pressed',String(selected));
      if(denomination)b.dataset.value=denomination;
      if(bet!==undefined)b.dataset.bet=bet;
      if(amount){b.dataset.amount=amount;b.setAttribute('aria-description','Bet: '+amount+' chips');}
      else {delete b.dataset.amount;b.removeAttribute('aria-description');}
      Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    }
    for(const [id,b] of targets)if(!keep.has(id)){
      if(drag?.source===b)drag=null;
      b.remove();targets.delete(id);
    }
  }
  return {
    add,sync,begin(){pending=[];},clear(){drag=null;targets.clear();layer.replaceChildren();},
    get drag(){return drag?.moved ? drag : null;}
  };
}
