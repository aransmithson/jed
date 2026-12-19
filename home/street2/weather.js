import { tunnelMouth } from './tunnels.js?v=through';

// World-space rainfall is depth tested by WebGL so it stays outside the buildings.
// On WebGPU devices we add a fast, distinct close layer of windblown droplets.
export function weather(T,scene,sprite,mobile) {
  const vertices=[], seeds=[];
  for(let i=0;i<(mobile?1350:3200);i++) {
    const x=Math.random()*52-26, y=Math.random()*14, z=2.38+Math.random()*15;
    if ((z>14.1 && Math.abs(x)<11.2) || (z>15.35 && x>=11.2 && x<=26.7)) continue;
    const speed=.66+Math.random()*.6;
    for(const end of [0,1]) { vertices.push(x,y,z); seeds.push(speed,end); }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('drop',new T.Float32BufferAttribute(seeds,2));
  const clock={value:0};
  const rain=new T.LineSegments(geo,new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock;
      attribute vec2 drop;
      varying float intensity;
      void main(){
        vec3 p=position;
        float fall=mod(p.y-clock*drop.x*9.,14.);
        p.y=fall+drop.y*drop.x*.235;
        p.x-=p.y*.105;
        float d=length(p-cameraPosition);
        intensity=(.22-.145*drop.y)*smoothstep(0.,1.7,d)*(1.-smoothstep(7.,21.,d));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float intensity;
      void main(){gl_FragColor=vec4(.34,.62,.94,intensity);}`
  }));
  scene.add(rain);
  const mist=sprite(96,96,ctx=>{
    const g=ctx.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#ffffffee');g.addColorStop(.38,'#ffffff88');g.addColorStop(1,'#ffffff00');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  });
  const vapour=[];
  for(const [x,z,tint] of [[-4.35,5.54,'#f383bd'],[6.88,5.42,'#8bfaff'],[-14,4.9,'#7bdfed']]){
    for(let i=0;i<8;i++){
      const puff=new T.Sprite(new T.SpriteMaterial({map:mist,color:tint,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
      scene.add(puff);vapour.push({puff,x,z,i});
    }
  }
  let closeLayer;
  if(!mobile && navigator.gpu && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nearRain().then(result=>{closeLayer=result;}).catch(()=>{}); // Depth-tested rain is independent.
  }
  return (time,player,reduced) => {
    clock.value=time;
    rain.visible=!reduced;
    for(const {puff,x,z,i} of vapour) {
      const k=((reduced?0:time*.31)+i/8)%1;
      puff.position.set(x+Math.sin(time*1.7+i)*k*.24+k*.61,.13+k*1.82,z+Math.cos(i)*.13);
      puff.scale.set(.33+k*1.2,.4+k*1.04,1);
      puff.material.opacity=.095*(1.-k);
    }
    closeLayer?.(time,player.z>3.62 && player.z<14.1 && Math.abs(player.x)<tunnelMouth && !reduced);
  };
}

async function nearRain() {
  const adapter=await navigator.gpu.requestAdapter();
  if(!adapter)return;
  const device=await adapter.requestDevice();
  const canvas=document.createElement('canvas'),format=navigator.gpu.getPreferredCanvasFormat();
  const gpu=canvas.getContext('webgpu');
  if(!gpu)return;
  gpu.configure({device,format,alphaMode:'premultiplied'});
  const module=device.createShaderModule({code:`
    @group(0) @binding(0) var<uniform> params:vec4f;
    struct Output { @builtin(position) pos:vec4f, @location(0) fade:f32 };
    fn rnd(x:f32)->f32 {return fract(sin(x*37.83)*17173.75);}
    @vertex fn vertex(@builtin(vertex_index) vi:u32,@builtin(instance_index) i:u32)->Output{
      let id=f32(i)+1.;
      let speed=.77+rnd(id)*.7;
      let corners=array<vec2f,6>(vec2f(0,0),vec2f(0,1),vec2f(1,0),vec2f(1,0),vec2f(0,1),vec2f(1,1));
      let c=corners[vi];
      let y=fract(rnd(id+100.)-params.x*speed*.85)*2.3-1.18+c.y*.064*speed;
      let x=2.3*rnd(id+200.)-1.15-y*.065+c.x*2.1/params.y;
      return Output(vec4f(x,y,0.,1.),(.012+.068*c.y)*speed);
    }
    @fragment fn fragment(input:Output)->@location(0) vec4f{return vec4f(.55,.8,1.,1.)*input.fade;}
  `});
  const pipe=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vertex'},
    fragment:{module,entryPoint:'fragment',targets:[{format}]}});
  const params=device.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const binding=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:params}}]});
  canvas.className='near-rain';canvas.setAttribute('aria-hidden','true');
  document.querySelector('.world').append(canvas);
  let alive=true;
  device.lost.then(()=>{alive=false;canvas.remove();});
  const values=new Float32Array(4);
  return (t,visible)=>{
    if(!alive)return;
    canvas.hidden=!visible;if(!visible)return;
    if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight;}
    values[0]=t;values[1]=canvas.width;device.queue.writeBuffer(params,0,values);
    const encoder=device.createCommandEncoder();
    const pass=encoder.beginRenderPass({colorAttachments:[{view:gpu.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}]});
    pass.setPipeline(pipe);pass.setBindGroup(0,binding);pass.draw(6,205);pass.end();
    device.queue.submit([encoder.finish()]);
  };
}
