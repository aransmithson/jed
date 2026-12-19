import { loopLength, tunnelMouth } from './tunnels.js?v=through';
import { createThroughView } from './through.js';

// Project the real street, upside down, into the water between the rough paving.
// Retain the last mirror matrix on skipped frames so reflections stay world-locked.
export function buildRainway(T,scene,materials,mobile) {
  const ground = new T.Group();
  scene.add(ground);
  const through = createThroughView(T,scene);
  const aim = new T.Vector3();
  function reflection() {
    return {camera:new T.PerspectiveCamera(),vp:new T.Matrix4(),last:-Infinity,
      image:new T.WebGLRenderTarget(mobile?384:720,mobile?256:432)};
  }
  const local=reflection(), exit=reflection();
  const time = {value:0};
  const surface = new T.ShaderMaterial({
    uniforms:{mirror:{value:null}, vp:{value:null}, clock:time,
      asphalt:{value:materials.asphalt}, stone:{value:materials.concrete}},
    vertexShader:`
      varying vec3 p;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      varying vec3 p;
      uniform sampler2D mirror, asphalt, stone;
      uniform mat4 vp;
      uniform float clock;
      float hash(vec2 v){vec3 q=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float band(float value,float width){return 1.-smoothstep(width,width+.018,abs(value));}
      void main(){
        if (p.z>=30. && abs(p.x-24.5)<.98) discard; // open saloon stairwell
        vec2 u=p.xz;
        // Continuous grain and markings across the linked stretch of tarmac.
        if(u.x < -${tunnelMouth.toFixed(2)})u.x+=${loopLength.toFixed(2)};
        vec2 s=vec2(u.x+.15,u.y-5.76);
        float road=step(0.,s.y)*step(s.y,6.7);
        float grain=texture2D(asphalt,u*.49).r;
        float dirt=texture2D(stone,u*.26).g;
        float broad=texture2D(stone,u*.094+vec2(.15,.4)).r;
        vec2 slab=abs(fract(s/vec2(1.45,.91))-.5);
        float gap=smoothstep(.483,.499,max(slab.x,slab.y));
        float pore=clamp(grain*2.2+dirt*.65,.05,1.);
        float wet=smoothstep(.16,.53,broad+dirt*.4+grain*.6);
        vec2 r=vec2(texture2D(asphalt,u*vec2(.51,1.3)).r,texture2D(stone,u*vec2(.35,3.3)+vec2(0.,clock*.032)).r);
        vec2 cell=u*1.65;
        float seed=hash(floor(cell));
        vec2 offset=fract(cell)-.25-vec2(seed,fract(41.*seed))*.5;
        float life=fract(clock*.89+seed*48.);
        float ripple=sin((length(offset)-life*.41)*110.)*band(length(offset)-life*.41,.06)*(1.-life)*step(.54,seed);
        float shelter=smoothstep(-1.,1.,abs(p.x)-${tunnelMouth.toFixed(2)});
        ripple*=1.-shelter;
        vec4 coord=vp*vec4(p.x,0.,p.z,1.);
        vec2 uv=coord.xy/coord.w*.5+.5;
        vec2 jitter=(r-.26)*vec2(.013,.079)*(1.35-wet*.8)+offset*ripple*.037;
        uv=clamp(uv+jitter,.003,.997);
        float d=.006+.017*(1.-wet)+.012*grain;
        vec3 refl=texture2D(mirror,uv).rgb*.36;
        for(int i=1;i<=3;i++){
          vec2 ofs=vec2(.001,d)*float(i);
          refl+=(texture2D(mirror,uv+ofs).rgb+texture2D(mirror,uv-ofs).rgb)*.107;
        }
        float wear=clamp(.3+grain*2.4+dirt*.6,0.,1.);
        vec3 base=mix(vec3(.034,.053,.087)*(.3+pore),vec3(.014,.026,.044)*(.22+pore),road);
        base*=1.-gap*(1.-road)*.84;
        // Faded crossing paint, dashed lane centre, kerb paint and brass anti-slip strips.
        float crossing=band(u.x,1.18)*step(6.,u.y)*step(u.y,12.)*band(fract((u.y-6.)/.79)-.5,.205);
        float dash=band(s.y-3.37,.04)*step(1.55,abs(u.x))*step(.6,fract(u.x/2.45));
        float edge=max(band(s.y-.19,.032),band(s.y-6.51,.032));
        float tactile=band(s.y+.18,.13)*step(.22,fract(u.x*4.5));
        base+=vec3(.23,.28,.31)*wear*(.52*crossing+dash);
        base+=vec3(.48,.21,.045)*(tactile*.67+edge)*wear;
        base*=1.-.35*shelter;
        float fresnel=1.-abs(normalize(cameraPosition-p).y);
        vec3 colour=base+refl*mix(.13,.82,wet)*(.23+.8*fresnel)*(.48+wear*.73)*(1.-gap*(1.-road)*.55);
        colour+=vec3(.024,.045,.06)*max(ripple,0.);
        colour=mix(colour,vec3(.026,.052,.086),smoothstep(24.,62.,distance(cameraPosition,p)));
        gl_FragColor=vec4(colour,1.);
        #include <colorspace_fragment>
      }`
  });
  const road=new T.Mesh(new T.PlaneGeometry(142,30),surface);
  road.rotation.x=-Math.PI/2;road.position.set(0,.026,16.8);ground.add(road);
  function reflect(renderer,camera,elapsed,slot){
    const {camera:reflected,image,vp}=slot;
    surface.uniforms.mirror.value=image.texture;
    surface.uniforms.vp.value=vp;
    const outside=camera.position.z>1.5 && camera.position.z<15.55;
    const nearby=Math.abs(camera.position.x-reflected.position.x)<2;
    if(nearby && elapsed-slot.last < (outside ? (mobile ? .135 : .075) : .4))return image.texture;
    if(slot.last!==-Infinity && !outside && camera.getWorldDirection(aim).z*(camera.position.z>15 ? -1 : 1)<-.3)return image.texture;
    reflected.position.copy(camera.position);reflected.position.y*=-1;
    camera.getWorldDirection(aim);aim.y*=-1;
    reflected.lookAt(aim.add(reflected.position));reflected.projectionMatrix.copy(camera.projectionMatrix);
    reflected.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    reflected.updateMatrixWorld(true);vp.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
    const previous=renderer.getRenderTarget();
    ground.visible=false;
    try{
      renderer.setRenderTarget(image);renderer.render(scene,reflected);
    }finally{
      renderer.setRenderTarget(previous);ground.visible=true;
    }
    slot.last=elapsed;
    return image.texture;
  }
  return {
    update(renderer,camera,elapsed,reduced,streetView=false) {
      time.value=reduced?0:elapsed;
      if (streetView) return through(renderer,camera,(view,remote)=>reflect(renderer,view,elapsed,remote?exit:local));
      reflect(renderer,camera,elapsed,local);
      return camera;
    }
  };
}

// Two downsampled separable passes give the luminous signs a soft optical halo.
export function createLens(T,renderer,scene,camera) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const frame=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType});
  const h=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),v=h.clone();
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  quad.frustumCulled=false;
  function pass(fragmentShader,uniforms){
    return new T.ShaderMaterial({uniforms,vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false});
  }
  const glow=pass(`varying vec2 p;uniform sampler2D img;uniform vec2 axis;uniform float cutoff;
    void main(){
      vec3 c=vec3(0.);
      for(int i=-5;i<=5;i++){
        float f=float(i);
        vec3 s=texture2D(img,p+axis*f).rgb;
        c+=max(s-vec3(cutoff),0.)*exp(-f*f*.115);
      }
      gl_FragColor=vec4(c*.194,1.);
    }`,{img:{value:null},axis:{value:new T.Vector2()},cutoff:{value:0}});
  const composite=pass(`varying vec2 p;uniform sampler2D img,lights;
    void main(){
      vec3 c=texture2D(img,p).rgb+texture2D(lights,p).rgb*.71;
      vec2 edge=p-.5;
      c*=1.08-.82*dot(edge,edge);
      c=1.-exp(-c*1.42);
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.12);
      gl_FragColor=vec4(max(c,vec3(0.)),1.);
      #include <colorspace_fragment>
    }`,{img:{value:frame.texture},lights:{value:v.texture}});
  const size=new T.Vector2();
  return (view=camera) => {
    renderer.getDrawingBufferSize(size);
    if(frame.width!==size.x||frame.height!==size.y){
      frame.setSize(size.x,size.y);
      h.setSize(Math.ceil(size.x/4),Math.ceil(size.y/4));v.setSize(h.width,h.height);
    }
    renderer.setRenderTarget(frame);renderer.render(scene,view);
    quad.material=glow;
    glow.uniforms.axis.value.set(1.23/h.width,0);glow.uniforms.img.value=frame.texture;glow.uniforms.cutoff.value=.34;
    renderer.setRenderTarget(h);renderer.render(quad,lens);
    glow.uniforms.axis.value.set(0,1.23/h.height);glow.uniforms.img.value=h.texture;glow.uniforms.cutoff.value=0;
    renderer.setRenderTarget(v);renderer.render(quad,lens);
    quad.material=composite;
    renderer.setRenderTarget(null);renderer.render(quad,lens);
  };
}
