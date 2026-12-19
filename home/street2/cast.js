import { makePerson } from './people.js?v=attitude';

export const cast=[
  ['Blaze','#ff7178'],['Tide','#63ffdc'],['Dash','#ffb451'],['Vega','#e29bff'],
  ['Frost','#81e1ff'],['Fern','#91edaa'],['Jet','#ff9279'],['Orbit','#afa5ff'],
  ['Pixel','#ff97cf'],['Volt','#d7ff7b']
];
// Keep the six wire IDs stable for the lobby and players on older clients.
export const emotes=[
  {kind:'wave',label:'Talk to the hand',icon:'✋',caption:'puts a palm up and looks away'},
  {kind:'cheer',label:'Big flex',icon:'💪',caption:'flexes like the whole block is watching'},
  {kind:'dance',label:'Drop it low',icon:'🔥',caption:'drops low and rolls their hips'},
  {kind:'laugh',label:'Slow clap',icon:'👏',caption:'gives a painfully slow clap'},
  {kind:'finger',label:'Fuck you!',icon:'🖕',caption:'raises the middle finger'},
  {kind:'bow',label:'Kiss my ass!',icon:'🍑',caption:'turns a hip and pats their backside'}
];
export const duration=2600;
export const tint=peer=>cast[peer.look][1];

// One small, lazy portrait stage for the picker and first-person emote
// feedback. The exact same clothes, rig and animation run on every client.
export function portraitStage(T) {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,10);
  camera.position.set(0,1.17,3.95);camera.lookAt(0,1,0);
  scene.add(new T.HemisphereLight('#effaff','#ccb5d7',1.92));
  for (const [color,power,x,y,z] of [
    ['#fff2e4',2.1,-2,4,4],['#26f3ff',3.8,2,2,-1],['#f34498',3.1,-2,1,-2]
  ]) {
    const light=new T.DirectionalLight(color,power);
    light.position.set(x,y,z);scene.add(light);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let renderer,body,look,anim,start,gesture,done,frame,mirror;
  function stop() {
    cancelAnimationFrame(frame);
    renderer?.domElement.remove();
    anim=false;
  }
  function draw(now) {
    if (!anim) return;
    const elapsed=Math.max(0,now-start);
    if (gesture && elapsed>=duration) {stop();done?.();return;}
    const progress=reduced.matches ? .4 : Math.min(1,elapsed/duration);
    body.root.rotation.y=mirror ? 0 : gesture ? -.10 : -.33+(reduced.matches ? 0 : .22*Math.sin(elapsed*.0016));
    body.animate(.033,{phase:reduced.matches ? 0 : elapsed/1000,gesture,progress,look:mirror?.headYaw,pitch:mirror?.pitch});
    renderer.render(scene,camera);
    frame=requestAnimationFrame(draw);
  }
  function show(host,index,kind='',finish,player=null) {
    stop();
    if (!renderer) {
      renderer=new T.WebGLRenderer({antialias:true,alpha:true});
      renderer.setSize(480,480,false);
      renderer.domElement.setAttribute('aria-hidden','true');
      renderer.toneMapping=T.ACESFilmicToneMapping;
    }
    if (index!==look) {
      if (body) {scene.remove(body.root);body.dispose();}
      look=index;body=makePerson(T,index);scene.add(body.root);
    }
    mirror=player;
    const close=kind==='finger';
    camera.position.set(0,mirror ? 1.6 : close ? 1.53 : 1.17,mirror ? 1.27 : close ? 1.86 : 3.95);
    camera.lookAt(close ? -.075 : 0,mirror ? 1.53 : close ? 1.46 : 1,0);
    host.append(renderer.domElement);
    gesture=kind;done=finish;start=performance.now();anim=true;
    draw(start);
  }
  return {show,stop};
}
