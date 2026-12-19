// Install before the 3D modules load. Safari can start a pinch across
// different controls even when each control has touch-action: none.
if (navigator.maxTouchPoints || matchMedia('(any-pointer: coarse)').matches) {
  const capture={capture:true,passive:false};
  const cancel=event=>{if(event.cancelable)event.preventDefault();};
  for(const type of ['gesturestart','gesturechange','gestureend']){
    document.addEventListener(type,cancel,capture);
  }

  // The stick and camera consume Pointer Events. Cancel the browser's
  // multi-touch default without stopping either pointer or single-finger pans.
  let previousTap=null;
  function guardPinch(event) {
    if(event.touches.length>1) cancel(event);
    if(event.touches.length>1 || event.type==='touchmove') previousTap=null;
  }
  document.addEventListener('touchstart',guardPinch,capture);
  document.addEventListener('touchmove',guardPinch,capture);
  document.addEventListener('touchcancel',()=>{previousTap=null;},true);
  document.addEventListener('touchend',event=>{
    const last=previousTap;
    previousTap=null;
    // Buttons and links use touch-action: manipulation. Keep their native
    // click on every tap, as well as cursor placement and text selection.
    if(event.touches.length || event.changedTouches.length!==1 ||
       event.target.closest('button,a,label,input,textarea,select,[contenteditable]'))return;
    const {clientX:x,clientY:y}=event.changedTouches[0];
    const time=event.timeStamp;
    if(last && time-last.time<350 && Math.hypot(x-last.x,y-last.y)<32)cancel(event);
    previousTap={x,y,time};
  },capture);
}
