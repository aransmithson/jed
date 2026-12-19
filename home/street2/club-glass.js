// The club's cut-glass collection. Cast once in millimetres; the finished
// meshes and all the animation anchors are in Street's local metres.
const colours = ['#35ffed','#ff4598','#a1ff45','#b584ff','#ffb34e'];
const ink='#17152d', lacquer='#36224a', brass='#d78949', gold='#ffcf82', pale='#fff0b8';
const tau=Math.PI*2;

export function glassware(T,kit) {
  const moulds=new Map(), panes=new Map();
  const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.27});
  const flowers=new T.MeshStandardMaterial({vertexColors:true,roughness:.96});
  // This switchable insert must stay out of the static scenery batch, which
  // otherwise collects invisible meshes too.
  const insert=new T.MeshLambertMaterial({vertexColors:true,emissive:'#253f08'});
  const up=new T.Vector3(0,1,0);
  const aim=(x,y,z)=>new T.Quaternion().setFromUnitVectors(up,new T.Vector3(x,y,z).normalize());
  const front=aim(0,0,1);

  // One front surface, no transmission pass or environment map. The long
  // softboxes and the hot strip of light move across each curved silhouette.
  function glass(tint,level) {
    const key=tint+level;
    if(!panes.has(key))panes.set(key,new T.ShaderMaterial({
      transparent:true,depthWrite:false,fog:true,toneMapped:false,
      uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{
        tint:{value:new T.Color(tint)},level:{value:level},
      }]),
      vertexShader:`
        #include <fog_pars_vertex>
        varying vec3 N, V;
        varying float height;
        void main(){
          vec4 mvPosition=modelViewMatrix*vec4(position,1.);
          N=normalMatrix*normal; V=-mvPosition.xyz; height=position.y;
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader:`
        #include <fog_pars_fragment>
        uniform vec3 tint;
        uniform float level;
        varying vec3 N, V;
        varying float height;
        void main(){
          vec3 n=normalize(N), eye=normalize(V), ray=reflect(-eye,n);
          float edge=pow(1.-clamp(dot(n,eye),0.,1.),2.);
          vec2 r=normalize(ray.xz+vec2(.0001));
          float key=pow(max(0.,dot(r,vec2(-.8,.6))),68.);
          float strip=pow(max(0.,dot(r,vec2(.96,-.28))),155.);
          float glint=(key+.7*strip)*(1.-abs(ray.y))+.62*pow(max(0.,ray.y),18.);
          float wet=1.-smoothstep(level-.001,level+.001,height);
          vec3 dye=mix(vec3(.06,.11,.19),tint,.18+edge*.58);
          dye=mix(dye,tint*(.19+.45*height/max(.001,level)),wet);
          dye+=vec3(.83,.97,1.)*glint+vec3(.18,.25,.36)*edge;
          float alpha=.18+.25*wet+.56*edge+.62*glint;
          gl_FragColor=vec4(dye,min(.96,alpha));
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    }));
    return panes.get(key);
  }

  // Merge the turnings, filigree and inlays by finish, not by individual part.
  // Identical props then share geometry even when the neon colours differ.
  function cast(design) {
    const parts={},colour=new T.Color();
    function add(shape,paint,at,rotation,shade) {
      const name=paint[0]==='#'?'enamel':paint;
      const bin=parts[name]??={p:[],n:[],c:[],i:[]};
      if(rotation)shape.applyQuaternion(rotation);
      if(at)shape.translate(...at);
      const {position:p,normal:n}=shape.attributes, start=bin.p.length/3;
      for(let i=0;i<p.count;i++){
        bin.p.push(p.getX(i)*.001,p.getY(i)*.001,p.getZ(i)*.001);
        bin.n.push(n.getX(i),n.getY(i),n.getZ(i));
        if(name==='enamel'||name==='flowers'){
          colour.set(shade?.(i)??paint);
          bin.c.push(colour.r,colour.g,colour.b);
        }
      }
      if(shape.index)for(const i of shape.index.array)bin.i.push(start+i);
      else for(let i=0;i<p.count;i++)bin.i.push(start+i);
    }
    function turn(paint,profile,n=24,at,axis,knurl=0) {
      const shape=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n);
      const rows=profile.length;
      if(knurl){
        const p=shape.attributes.position;
        for(let i=0;i<p.count;i++)if(Math.floor(i/rows)%2){
          p.setXYZ(i,p.getX(i)*knurl,p.getY(i),p.getZ(i)*knurl);
        }
        shape.computeVertexNormals();
      }
      add(shape,paint,at,axis,i=>profile[i%rows][2]);
    }
    function tube(paint,points,r,steps=28,shade) {
      const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      add(new T.TubeGeometry(path,steps,r,6),paint,null,null,shade);
    }
    // Raised seven-blade maker's mark. Shape faces +Z, or up on a lid.
    function mark(size,at,flat=false) {
      const blades=[];
      for(let i=-3;i<=3;i++){
        const s=new T.Shape(),length=1-.16*Math.abs(i);
        s.moveTo(0,0);s.lineTo(-.125,.45);s.lineTo(-.09,.45);
        s.lineTo(-.105,.61);s.lineTo(0,1);s.lineTo(.105,.61);
        s.lineTo(.09,.45);s.lineTo(.125,.45);s.closePath();
        blades.push(new T.ShapeGeometry(s).scale(length,length,1).rotateZ(i*.56));
      }
      blades.push(new T.PlaneGeometry(.07,.33).translate(0,-.14,0));
      for(const b of blades){
        b.translate(0,-.32,0).scale(size,size,1);
        if(flat)b.rotateX(-Math.PI/2);
        add(b,'neon',at);
      }
    }
    design({turn,tube,add,mark});
    const result={};
    for(const [name,{p,n,c,i}] of Object.entries(parts)){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      if(c.length)geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
      geo.setIndex(i);
      geo.normalizeNormals();
      result[name]=geo;
    }
    return result;
  }
  function model(design,index,level=0) {
    if(!moulds.has(design))moulds.set(design,cast(design));
    const group=new T.Group(), tint=colours[Math.abs(index)%colours.length];
    for(const [name,geometry] of Object.entries(moulds.get(design))){
      const material=name==='glass'?glass(tint,level):name==='neon'?kit.lit(tint):
        name==='flowers'?flowers:enamel;
      group.add(new T.Mesh(geometry,material));
    }
    return group;
  }

  // Mottled, irregular facets and amber flecks, without one draw per flower.
  function bud(add,x,y,z,r,seed) {
    const g=new T.IcosahedronGeometry(1,1), p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i), b=p.getY(i), c=p.getZ(i);
      const d=r*(.97+.16*Math.sin(7*a-4*b+seed)*Math.cos(6*c+seed));
      p.setXYZ(i,a*d,b*d*1.15,c*d*.91);
    }
    g.rotateZ(Math.sin(seed)).rotateY(seed).computeVertexNormals();
    const tints=['#378741','#7caf41','#437731','#94c747','#4f963a','#9ac856','#e6a04e','#699533'];
    add(g,'flowers',[x,y,z],null,i=>tints[(Math.floor(i/3)*5+seed)%tints.length]);
  }
  function pinch({add}) {
    bud(add,-7,0,1,11,1);bud(add,6,1,3,10,2);bud(add,1,2,-7,9,4);
  }
  function vessel({turn,tube,mark},round) {
    const foot=round?78:93;
    turn(ink,[[0,0],[foot-5,0],[foot,4,brass],[foot,10,gold],[foot-4,16,ink],[0,16]]);
    turn('neon',[[foot+.3,5],[foot+.3,9]]);
    const chamber=round?
      [[53,14],[74,24],[88,43],[94,64],[95,81],[90,106],[78,126],[53,144],[36,164]]:
      [[85,14],[92,20],[92,33],[87,51],[43,152],[36,166]];
    const radius=round?94:77;
    turn('glass',[[radius,73],[0,73]],32);
    turn('glass',[...chamber,[32,181],[31,212],[31,451],[33,462]],32);
    turn('neon',[[radius,71],[radius,74]],32);
    // Double-wound coloured cane inside the clear neck.
    for(const side of [-1,1]){
      const points=[];
      for(let j=0;j<=34;j++){
        const a=j*tau/20, r=23+8*Math.pow(1-Math.min(j,34-j)/17,8);
        points.push([side*Math.sin(a)*r,212+j*6,side*Math.cos(a)*r]);
      }
      tube(side>0?'neon':gold,points,side>0?2.5:1.9,42);
    }
    turn(ink,[[30,183],[35,187,brass],[36,192,gold],[36,210],[33,218,brass],[30,220]]);
    turn('neon',[[36.5,195],[36.5,201]]);
    turn(brass,[[31,414],[33,416,gold],[33,420],[31,422]]);
    turn(ink,[[30,450],[35,453,brass],[35,459,gold],[39,464,ink],[39,473,lacquer],
      [36,479,gold],[31,480,pale],[26,478,brass],[24,473],[24,454]]);
    turn('neon',[[39.4,465],[39.4,471]]);
    turn(ink,[[10,-7],[15,0,brass],[15,3,gold],[13,4],[0,4]],16,[0,198,34],front);
    mark(15,[0,198,39]);
    const axis=aim(86,99,59), stem=[0,52,0];
    turn(brass,[[10,0],[11,90,gold],[15,98],[16,118,ink],[13,128,gold],[12,146]],16,stem,axis);
    turn('neon',[[16.5,102],[16.5,109]],16,stem,axis);
    const bowl=[86,149,59];
    turn(lacquer,[[0,-8],[11,-7,brass],[14,6,gold],[20,14],[27,29,ink],[27,39,brass],
      [24,42,pale],[21,41,gold],[19,35,ink],[10,18],[0,17]],24,bowl);
    turn('neon',[[27.4,30],[27.4,35]],24,bowl);
    tube(gold,[[100,165,69],[113,166,79],[117,177,82],[105,182,76]],3,10);
  }
  const beaker=tools=>vessel(tools,false), globe=tools=>vessel(tools,true);
  function bong(index=0) {
    const group=model(index%2?globe:beaker,index,.073);
    if(!moulds.has(pinch))moulds.set(pinch,cast(pinch));
    const load=new T.Mesh(moulds.get(pinch).flowers,insert);
    load.position.set(.086,.189,.059);load.visible=false;group.add(load);
    group.name='Blown glass';group.userData.load=load;
    return group;
  }

  function narghile({turn,tube,add}) {
    turn(ink,[[0,0],[96,0],[107,5,brass],[109,11,gold],[105,18,brass],[89,27],[0,27]]);
    turn('neon',[[108,7],[110,11],[108,14]]);
    turn('glass',[[108,92],[0,92]],32);
    turn('glass',[[85,19],[103,30],[114,55],[115,75],[107,101],[91,124],[60,156],
      [46,176],[41,200],[41,221]],32);
    turn('neon',[[109,90],[109,94]],32);
    turn(brass,[[14,41],[17,44,gold],[14,65],[10,70],[10,213,gold]],16);
    for(let k=0;k<8;k++){
      const a=k*tau/8;
      tube(gold,[[95,20],[113,50],[115,78],[100,116],[60,160],[43,206]].map(([r,y])=>{
        const t=a+y*.003;return [r*Math.sin(t),y,r*Math.cos(t)];
      }),2,14);
    }
    turn(brass,[[41,197],[49,202,gold],[49,208],[44,215,ink],[44,245,lacquer],[51,250,gold],
      [47,259],[31,262],[30,272,ink],[44,285,brass],[43,292,gold],[27,305],[18,321],
      [18,345,ink],[28,357,brass],[25,361,pale],[17,364],[11,384],[11,458,gold],
      [16,470],[27,474],[26,484,pale],[18,490],[18,510],[31,518,gold]],28);
    turn(lacquer,[[14,367],[28,382],[36,411,'#855793'],[26,440],[14,457,ink]],16,null,null,.78);
    for(const [y,r] of [[219,45],[238,45],[285,45],[407,36],[477,28]]){
      turn('neon',[[r-2,y-2],[r,y],[r,y+5],[r-2,y+6]]);
    }
    turn(brass,[[18,500],[42,508],[90,518],[99,526,gold],[100,532,pale],[95,532,brass],
      [87,526],[43,520,ink],[0,520]],32);
    turn('neon',[[99,526],[100.5,529],[100.5,531]]);
    turn(ink,[[28,519],[32,527,brass],[22,546],[27,560,lacquer],[50,583],[54,604,ink],
      [53,613,gold],[44,614,pale],[38,605,brass],[0,602]]);
    turn('neon',[[54,598],[55,604],[54,609]]);
    for(let i=0;i<3;i++){
      const a=i*tau/3, x=20*Math.sin(a), z=20*Math.cos(a);
      add(new T.BoxGeometry(25,27,25).rotateY(a+.4),'#ff5a18',[x,618,z],null,
        v=>v%4<2?'#64263a':'#ff691b');
      add(new T.BoxGeometry(24,8,24).rotateY(a+.4),'#473341',[x,634,z]);
    }
    const joint=aim(1,.6,.2);
    turn(gold,[[16,33],[22,42],[19,51,brass],[14,60,ink],[14,79],[17,85,brass],[15,91]],16,[0,221,0],joint);
    turn('neon',[[17.3,83],[17.3,87]],16,[0,221,0],joint);
    // A braided loop with its handle resting across the front of the table.
    tube(ink,[[68,262,14],[141,295,30],[209,246,61],[242,102,93],[225,29,148],
      [149,13,203],[40,13,211],[-54,13,175],[-126,16,175]],11,96,
      i=>Math.floor(i/7)%4===0?'#a26767':lacquer);
    const start=[-126,16,175], direction=aim(-202,0,51);
    turn(ink,[[12,0],[16,6,gold],[16,17,brass],[12,24],[12,136,lacquer],[16,142,gold],
      [16,150,brass],[11,160],[6,187,pale],[8,199],[8,209,ink],[0,209]],16,start,direction);
    for(const y of [29,40,120])turn('neon',[[12,y],[13,y+2],[13,y+6],[12,y+8]],16,start,direction);
  }
  function hookah(index=0) {
    const group=model(narghile,index,.092);
    group.name='Cut-glass hookah';
    group.userData.grip=new T.Vector3(-.217,.016,.198);
    group.userData.tip=new T.Vector3(-.328,.016,.226);
    return group;
  }

  function stash({turn,mark,add}) {
    turn(brass,[[0,0],[68,0],[74,4,gold],[74,8],[71,12,ink],[0,12]]);
    turn('glass',[[69,8],[75,14],[76,25],[76,164],[74,175],[65,185],[64,194]],32);
    turn('neon',[[74.5,5],[74.5,9]]);
    turn(ink,[[61,186],[69,190,gold],[71,198],[71,213,lacquer],[66,219,brass],[58,220],[0,220]],48,null,null,.97);
    turn('neon',[[71.5,196],[71.5,201]]);
    mark(44,[0,220.6,0],true);
    turn(ink,[[18,-7],[25,-2,brass],[25,2,gold],[22,4],[0,4]],24,[0,90,76],front);
    mark(25,[0,90,81]);
    for(let j=0;j<5;j++){
      for(let i=0;i<8;i++){
        const a=(i+j*.48)*tau/8;
        bud(add,50*Math.sin(a),30+j*31+3*Math.sin(i*3+j),50*Math.cos(a),18+(i+j)%4,j*8+i);
      }
      bud(add,0,35+j*30,0,25,40+j);
    }
  }
  function jar(index=0) {
    const group=model(stash,index);
    group.name='Flower jar';
    group.children.find(m=>m.material===flowers).rotation.y=index*1.83;
    return group;
  }
  function base({turn}) {
    turn(ink,[[0,0],[46,0],[50,4,brass],[50,12],[47,15,gold],[50,18],[50,34,lacquer],
      [47,37,brass],[41,37,gold],[40,26,ink],[0,26]],48,null,null,.965);
    turn('neon',[[50,9],[50.5,12],[49,14]]);
  }
  function cover({turn,mark,add}) {
    turn(ink,[[0,0],[47,0],[51,3,gold],[51,18,lacquer],[47,22,brass],[43,23,gold],
      [39,21,ink],[0,21]],56,null,null,.955);
    turn('neon',[[51,4],[51.3,7],[51,8]]);
    mark(36,[0,21.6,0],true);
    for(let i=-1;i<=1;i++)add(new T.BoxGeometry(3,1,7),'neon',[i*6,23,-36]);
  }
  function grinder(index=0) {
    const group=model(base,index), lid=model(cover,index);
    lid.position.y=.038;group.add(lid);
    group.name='Milled grinder';group.userData.lid=lid;
    return group;
  }
  return {bong,hookah,jar,grinder};
}
