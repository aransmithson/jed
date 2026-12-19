// The pressure switch is below the existing carpet. Only four short seams
// light through the weave once the mechanical interlock has been released.
export function pressure(T,kit,pad,height,colour) {
  const seam=new T.Group();
  seam.position.set(pad.x,height,pad.z);
  const thread=new T.MeshBasicMaterial({color:colour,toneMapped:false,transparent:true,depthWrite:false});
  for(const i of [-1,1])for(const j of [-1,1]){
    kit.box(i*(pad.rx-.1),0,j*pad.rz,.2,.004,.012,thread,seam);
    kit.box(i*pad.rx,0,j*(pad.rz-.1),.012,.004,.2,thread,seam);
  }
  seam.visible=false;
  let t=0;
  return {seam,update(lock,dt,reduced){
    seam.visible=lock.armed;
    if(!seam.visible)return;
    t+=dt;
    thread.opacity=reduced?.66:.5+.28*Math.sin(2.6*t);
  }};
}
