import { loopLength, tunnelSeam } from './tunnels.js?v=through';

// A window in the middle of the bore shows the same world one lap away.
// Project in screen space: walking, strafing and looking around all preserve
// parallax. The second view is linear, before the common glow/tonemap pass.
export function createThroughView(T,scene) {
  const remote = new T.PerspectiveCamera();
  const bounds = new T.Frustum(), projection = new T.Matrix4();
  const point = new T.Vector3(), size = new T.Vector2();
  const gate = tunnelSeam + .11; // allow for oblique near-plane corners inside the .12 m sleeve
  const aperture = new T.PlaneGeometry(11.56,10.7);
  const portals = [-1,1].map(side => {
    const mat = new T.ShaderMaterial({
      uniforms:{ view:{value:null}, visibility:{value:0}, haze:{value:scene.fog.color} },
      vertexShader:`
        varying vec4 clip;
        void main(){
          clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_Position=clip;
        }`,
      fragmentShader:`
        varying vec4 clip;
        uniform sampler2D view;
        uniform vec3 haze;
        uniform float visibility;
        void main(){
          vec2 uv=clip.xy/clip.w*.5+.5;
          gl_FragColor=vec4(mix(haze,texture2D(view,uv).rgb,visibility),1.);
          #include <colorspace_fragment>
        }`,
      toneMapped:false
    });
    // Extending below the road also covers the reflected camera's frustum.
    const screen = new T.Mesh(aperture,mat);
    screen.position.set(side*gate,0,8.475);
    screen.rotation.y=-side*Math.PI/2;
    screen.name=side>0?'West exit from east tunnel':'East exit from west tunnel';
    screen.renderOrder=3;
    scene.add(screen);
    const box = new T.Box3(
      new T.Vector3(side*gate-.01,.02,2.70),
      new T.Vector3(side*gate+.01,5.34,14.25)
    );
    return {screen,box,side,uniforms:mat.uniforms};
  });
  let image;

  // Only shade pixels the player can see through the opening. A corner
  // behind the eye means the projection can cross infinity: use full bounds.
  function limitToOpening(portal) {
    let l=1,b=1,r=-1,t=-1;
    const {min,max}=portal.box;
    for(const y of [min.y,max.y]) for(const z of [min.z,max.z]){
      point.set(portal.side*gate,y,z).applyMatrix4(projection);
      if(point.z>1){image.scissorTest=false;return;}
      l=Math.min(l,point.x);r=Math.max(r,point.x);
      b=Math.min(b,point.y);t=Math.max(t,point.y);
    }
    const px=(v,extent)=>Math.round((Math.max(-1,Math.min(1,v))+1)*extent*.5);
    const x=Math.max(0,px(l,size.x)-3),y=Math.max(0,px(b,size.y)-3);
    const right=Math.min(size.x,px(r,size.x)+3),top=Math.min(size.y,px(t,size.y)+3);
    image.scissor.set(x,y,right-x,top-y);
    image.scissorTest=true;
  }

  // If every corner sees the next block, render that viewpoint directly.
  // This avoids drawing the entire scene twice during the actual crossing.
  function fillsView(camera,side) {
    for (const x of [-1,1]) for (const y of [-1,1]) {
      point.set(x,y,.5).applyMatrix4(camera.projectionMatrixInverse).applyQuaternion(camera.quaternion);
      if(point.x*side<=0)return false;
      const t=(side*gate-camera.position.x)/point.x;
      const h=camera.position.y+point.y*t,z=camera.position.z+point.z*t;
      if(h<.04 || h>5.02 || z<3 || z>13.97)return false;
    }
    return true;
  }

  return function draw(renderer,camera,reflect) {
    const x=camera.position.x;
    for (const window of portals) window.uniforms.visibility.value=0;
    camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    bounds.setFromProjectionMatrix(projection);
    let portal=portals[x>0?1:0];
    if(!bounds.intersectsBox(portal.box))portal=portals[x>0?0:1];
    const depth=gate-portal.side*x;
    if(camera.position.z<1 || depth>=53 || !bounds.intersectsBox(portal.box)){
      reflect(camera,false);
      return camera;
    }
    remote.position.copy(camera.position);
    remote.position.x-=portal.side*loopLength;
    remote.quaternion.copy(camera.quaternion);
    remote.projectionMatrix.copy(camera.projectionMatrix);
    remote.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    remote.updateMatrixWorld();
    if(depth<3.5 && fillsView(camera,portal.side)){
      reflect(remote,true);
      return remote;
    }
    renderer.getDrawingBufferSize(size);
    if(!image)image=new T.WebGLRenderTarget(size.x,size.y,{
      type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    });
    image.setSize(size.x,size.y);
    limitToOpening(portal);
    const previous=renderer.getRenderTarget();
    // No recursive sampling of the portal. The next lap falls into the haze.
    for (const g of portals)g.screen.visible=false;
    let wet;
    try {
      wet=reflect(remote,true);
      renderer.setRenderTarget(image);
      renderer.render(scene,remote);
    } finally {
      renderer.setRenderTarget(previous);
      for (const g of portals)g.screen.visible=true;
    }
    portal.uniforms.visibility.value=1-T.MathUtils.smoothstep(depth,30,53);
    portal.uniforms.view.value=wet;
    reflect(camera,false);
    portal.uniforms.view.value=image.texture;
    return camera;
  };
}
