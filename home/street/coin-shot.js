// Mounted on the selected cabinet after static meshes have been batched.
// Local +Z is out from the slot; the token rolls toward -Z about its axle.
export function makeCoinShot(T, camera) {
  const token = new T.Group();
  const radius = .049;
  const disk = new T.CylinderGeometry(radius,radius,.012,48);
  disk.rotateZ(Math.PI/2);
  const stamp = document.createElement('canvas');
  stamp.width=stamp.height=128;
  const ctx=stamp.getContext('2d');
  ctx.fillStyle='#f9cc5c'; ctx.fillRect(0,0,128,128);
  ctx.strokeStyle='#8d5220'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.arc(64,64,52,0,Math.PI*2); ctx.stroke();
  ctx.fillStyle='#75401c'; ctx.textAlign='center'; ctx.font='italic 900 69px Georgia'; ctx.fillText('J',62,85);
  const map=new T.CanvasTexture(stamp); map.colorSpace=T.SRGBColorSpace;
  const face=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffdf90',emissiveIntensity:.40,metalness:.28,roughness:.38});
  const edge=new T.MeshStandardMaterial({color:'#ecad3e',emissive:'#bc8434',emissiveIntensity:.4,roughness:.36});
  token.add(new T.Mesh(disk,[edge,face,face]));
  const start = new T.Vector3(), initialLook = new T.Vector3(), landing = new T.Vector3();
  const target = new T.Vector3(), aim = new T.Vector3(), crt = new T.Vector3();
  let machine;
  const ease = n => { const t=Math.max(0,Math.min(1,n)); return t*t*(3-2*t); };
  return {
    start(cabinet, fromLibrary) {
      machine=cabinet; cabinet.slot.add(token); token.visible=false;
      cabinet.slot.localToWorld(landing.set(.19,.108,.43));
      cabinet.slot.localToWorld(target.set(0,0,.095));
      if (fromLibrary) {
        cabinet.slot.localToWorld(start.set(.25,.69,1.35));
        cabinet.screen.getWorldPosition(initialLook);
      } else {
        start.copy(camera.position);
        camera.getWorldDirection(initialLook).add(start);
      }
    },
    frame(seconds) {
      const approach=ease(seconds/.52);
      camera.position.lerpVectors(start,landing,approach);
      camera.lookAt(aim.lerpVectors(initialLook,target,approach));
      const roll=ease((seconds-.52)/1.00);
      const z=.245-.306*roll;
      token.position.set(0,-.005+Math.max(0,z-.20)*.15,z);
      token.rotation.x=-.306*roll/radius;
      token.visible=seconds>=.44 && roll<1;
      if(seconds>1.64) {
        const lift=ease((seconds-1.64)/.66);
        machine.screen.getWorldPosition(crt);
        machine.slot.localToWorld(aim.set(0,.98,.30));
        camera.position.lerpVectors(landing,aim,lift);
        camera.lookAt(aim.lerpVectors(target,crt,lift));
      }
    },
    stop() { token.visible=false; token.removeFromParent(); }
  };
}
