// The arcade has solid side walls and a ceiling. From inside, the street
// can only be seen through the front. Use a slightly oversized opening so
// neither the windows nor the doorway pop at grazing angles.
export function arcadeView(T,scene) {
  const box=(x1,y1,z1,x2,y2,z2)=>new T.Box3(new T.Vector3(x1,y1,z1),new T.Vector3(x2,y2,z2));
  const room=box(-5.5,-1,-17,5.5,4.6,2.21);
  const opening=box(-5.25,-.05,1.72,5.25,3.98,1.82);
  const frustum=new T.Frustum(),matrix=new T.Matrix4();
  const groups=[],hidden=[],foreground=[];
  // Only classify immutable, already-batched scenery here. Actors, sliding
  // panels, pickups and anything intersecting the room keep normal rendering.
  for(const mesh of scene.children) {
    if(!mesh.isMesh || mesh.children.length || Array.isArray(mesh.material) || mesh.material.isShaderMaterial)continue;
    const bounds=new T.Box3().setFromObject(mesh);
    if(!room.intersectsBox(bounds))groups.push({bounds,meshes:[mesh]});
    else if(room.containsBox(bounds) && !mesh.material.transparent && mesh.renderOrder===0)
      foreground.push(mesh);
  }

  function register(first,bounds) {
    const meshes=[];
    for(const root of scene.children.slice(first))root.traverse(part=>{
      if(part.isMesh || part.isSprite)meshes.push(part);
    });
    // Leave all lights alone so hiding geometry never changes the shaders.
    groups.push({bounds,meshes});
  }
  function render(renderer,camera,rainway,lens,time,reduced) {
    const p=camera.position;
    if(renderer.shadowMap.needsUpdate || Math.abs(p.x)>=5 || p.z>=1.64 || p.z<=-8.98 || p.y<=0 || p.y>=3.9)return false;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const frontVisible=frustum.intersectsBox(opening);
    // Reflections and security cameras have different sightlines; don't
    // apply the player's occlusion to either of those passes.
    const view=frontVisible ? rainway.update(renderer,camera,time,reduced,true) : camera;
    const distance=opening.min.z-p.z;
    try {
      // Let the opaque arcade fill the depth buffer before shading distant
      // buildings behind it. No extra pass, and no change to glass ordering.
      for(const mesh of foreground)mesh.renderOrder=-1;
      for(const {bounds,meshes} of groups) {
        if(frontVisible && frustum.intersectsBox(bounds) && bounds.max.z>opening.min.z){
          // The player is inside the opening's horizontal and vertical
          // extents, so the cone widens monotonically beyond the facade.
          const spread=(bounds.max.z-p.z)/distance;
          if(bounds.max.x>=p.x+(opening.min.x-p.x)*spread &&
             bounds.min.x<=p.x+(opening.max.x-p.x)*spread &&
             bounds.max.y>=p.y+(opening.min.y-p.y)*spread &&
             bounds.min.y<=p.y+(opening.max.y-p.y)*spread)continue;
        }
        for(const mesh of meshes)if(mesh.visible){mesh.visible=false;hidden.push(mesh);}
      }
      lens(view);
    } finally {
      for(const mesh of foreground)mesh.renderOrder=0;
      for(const mesh of hidden)mesh.visible=true;
      hidden.length=0;
    }
    return true;
  }
  return {register,box,render};
}
