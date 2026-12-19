import { dealerMotion } from './dealer.js';
// Street 2 regulars. All dimensions are metres, +Z faces the cabinet.
// The mesh is drawn once per person. Each garment is built directly in the
// space of its bone, then the bones are posed in the character's local space.
const looks = [
  // skin, hair, highlight, jacket, yoke, piping, trousers, hair style, cut, stature, build
  ['#b87351','#26182e','#ff5878','#b72946','#361f39','#ffbd5c','#302e46','sweep','racer',1.01,1.03],
  ['#e9ac87','#133745','#67efdc','#204864','#34868f','#55ffe2','#25273d','buns','crop',.966,.91],
  ['#774534','#211b2a','#945b53','#ec913d','#532b38','#c8ff66','#363444','coils','puff',1.018,1.08],
  ['#cd8c64','#32235b','#cf80ff','#352b61','#8666b8','#f886ff','#211f36','bob','coat',.972,.92],
  ['#e1ac8f','#d6dff1','#ffffff','#254658','#192436','#68dfff','#34394f','crest','racer',1.014,1.01],
  ['#8b5940','#302333','#d59069','#43706c','#24383f','#f5d76b','#302635','braid','cargo',.996,.96],
  ['#edbd98','#9d3642','#f87762','#dfddd6','#38526b','#ff5267','#22273e','cap','puff',.984,.98],
  ['#a76b47','#242433','#8873fc','#36354e','#443c88','#9981ff','#202338','locs','coat',1.02,1.055],
  ['#e3a27a','#43253c','#ff75b9','#97355f','#f16c88','#56fcfa','#30293e','tail','crop',.956,.925],
  ['#6e4130','#cdaf7d','#fff0bf','#a2b740','#344641','#f4ff8a','#2b3348','fade','cargo',1.035,1.075],
];
// The counter host has a fixed wardrobe, independent of the player picker.
const hostLook=['#9e6045','#231b25','#493134','#156554','#172636','#ffc157','#232333','tam','racer',1.02,1.06];

const ink = '#181925', rubber = '#28293b', nickel = '#aab9c5', white = '#f9f2dc';
const tau = Math.PI * 2;
const paints = new WeakMap();

function fabrics(T) {
  if (paints.has(T)) return paints.get(T);
  const cloth = new T.MeshStandardMaterial({ vertexColors:true, roughness:.72, metalness:.045 });
  // A per-vertex thread value keeps phosphor and unlit cloth in the same draw.
  cloth.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float thread; varying float vThread;\n' +
      shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvThread = thread;');
    shader.fragmentShader = 'varying float vThread;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (0.115 + 1.6 * vThread);'
    );
  };
  const disc = new T.CircleGeometry(1, 20);
  const rgba = new Float32Array(disc.attributes.position.count * 4);
  rgba.set([.012,.005,.023,.68]);
  disc.setAttribute('color', new T.BufferAttribute(rgba, 4));
  const penumbra = new T.MeshBasicMaterial({ transparent:true, depthWrite:false, vertexColors:true });
  const palette = { cloth, disc, penumbra, cube:new T.BoxGeometry() };
  paints.set(T,palette);
  return palette;
}

function tailor(T) {
  const vertices = [], indices = [], tones = [], threads = [], joints = [], weights = [], bones = [];
  const { cloth, cube } = fabrics(T);
  const colors = new Map();
  const p = new T.Vector3(), q = new T.Euler();
  function part(name) {
    const bone = new T.Bone(), id = bones.length;
    bones.push(bone);
    bone.name = name;
    function paint(code) {
      if (!colors.has(code)) colors.set(code,new T.Color(code.replace('!','')));
      return colors.get(code);
    }
    function point(c, x, y, z, ao=1) {
      const color = paint(c);
      vertices.push(x,y,z);
      tones.push(color.r*ao,color.g*ao,color.b*ao);
      threads.push(c[0]==='!' ? 1 : 0);
      joints.push(id,0,0,0);
      weights.push(1,0,0,0);
    }
    function stitch(start,n,rows,closed) {
      for (let row=0; row<rows-1; row++) {
        for (let j=0; j<n; j++) {
          const a = start+row*n+j, b = start+row*n+(j+1)%n;
          indices.push(a,b,a+n,b,b+n,a+n);
        }
      }
      if (closed) {
        const end=start+(rows-1)*n;
        for (let j=1; j<n-1; j++) indices.push(start,start+j+1,start+j,end,end+j,end+j+1);
      }
    }
    // Horizontal cross-sections, bottom to top. Exponent < 1 tailors the
    // section toward a rounded rectangle; offsets sculpt the face and toes.
    function form(c, rings, n=12, exponent=.82) {
      const start = vertices.length/3;
      const pow = v => Math.sign(v)*Math.pow(Math.abs(v),exponent);
      for (const [y,rx,rz,z=0,x=0,ao=1] of rings) {
        for(let j=0;j<n;j++) {
          const a = j*tau/n;
          point(c, x+rx*pow(Math.sin(a)),y,z+rz*pow(Math.cos(a)),ao);
        }
      }
      stitch(start,n,rings.length,true);
    }
    function oval(c,x,y,z,rx,ry,rz,tilt=0,n=8) {
      const start=vertices.length/3, sin=Math.sin(tilt), cos=Math.cos(tilt);
      const rows=n>8 ? 7 : 5;
      for(let i=0;i<rows;i++) {
        const t=(i/(rows-1)-.5)*3.10, r=Math.cos(t), dy=ry*Math.sin(t);
        for(let j=0;j<n;j++) {
          const a=j*tau/n, dx=rx*Math.sin(a)*r;
          point(c,x+dx*cos-dy*sin,y+dx*sin+dy*cos,z+rz*Math.cos(a)*r,.88+.12*Math.sin(t));
        }
      }
      stitch(start,n,rows,true);
    }
    function block(c,x,y,z,w,h,d,rz=0,ry=0,rx=0) {
      const start=vertices.length/3;
      q.set(rx,ry,rz,'YXZ');
      for (let j=0;j<cube.attributes.position.count;j++) {
        p.fromBufferAttribute(cube.attributes.position,j);
        p.set(p.x*w,p.y*h,p.z*d).applyEuler(q);
        point(c,x+p.x,y+p.y,z+p.z);
      }
      for(const idx of cube.index.array) indices.push(start+idx);
    }
    // Bent piping, laces, braided cables and panel outlines. The same four
    // vertices at a bend serve both sides of the seam.
    function trim(c, path, radius=.005) {
      const start=vertices.length/3;
      const u=new T.Vector3(), v=new T.Vector3(), axis=new T.Vector3();
      for(let j=0;j<path.length;j++) {
        const a=path[Math.max(0,j-1)], b=path[Math.min(j+1,path.length-1)];
        axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
        if(!j) {
          if(Math.abs(axis.z)<.9) u.set(0,0,1); else u.set(0,1,0);
        }
        v.crossVectors(axis,u).normalize();
        u.crossVectors(v,axis).normalize();
        for (const [dir,k] of [[u,1],[v,1],[u,-1],[v,-1]]) {
          const [x,y,z,r=radius]=path[j];
          point(c,x+dir.x*r*k,y+dir.y*r*k,z+dir.z*r*k);
        }
      }
      stitch(start,4,path.length,true);
    }
    return {bone,form,oval,block,trim,
      grid(c,n,rows,fn,closed=true) {
        const start=vertices.length/3;
        for(let row=0;row<rows;row++) for(let j=0;j<n;j++) point(c,...fn(j*tau/n,row/(rows-1)));
        stitch(start,n,rows,closed);
      },
    };
  }
  function finish() {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(tones,3));
    geometry.setAttribute('thread', new T.Uint8BufferAttribute(threads,1));
    geometry.setAttribute('skinIndex', new T.Uint8BufferAttribute(joints,4));
    geometry.setAttribute('skinWeight', new T.Uint8BufferAttribute(weights,4));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh=new T.SkinnedMesh(geometry,cloth);
    mesh.add(...bones);
    mesh.bind(new T.Skeleton(bones));
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.95,0),1.14);
    mesh.castShadow=false; // The scene bakes static shadows once; a moving contact disc follows the shoes.
    mesh.receiveShadow=true;
    return mesh;
  }
  return { part,finish };
}

function knitTam({grid,trim,form},{hair,streak,accent}) {
  // The crown slouches towards the nape. Adjacent bands share their edge
  // profile; raised ribs continue through the changes of yarn colour.
  const rows=[
    // height, radius, rearward offset, shade
    [.031,.107,.013,.61],[.039,.115,.014,.95],[.067,.118,.016,1],
    [.074,.126,.019,.77],[.097,.141,.026,1],[.122,.148,.036,1],
    [.147,.145,.044,1],[.164,.136,.050,.88],[.187,.103,.056,1],
    [.202,.060,.061,1],[.207,.002,.064,.8],
  ];
  for(const [yarn,lo,hi] of [[ink,0,3],['#d93b40',3,4],[accent,4,5],['#25ad69',5,6],[ink,6,10]]) {
    grid(yarn,72,hi-lo+1,(a,u)=>{
      const i=lo+Math.round(u*(hi-lo)), [y,r,back,shade]=rows[i];
      const ridge=Math.cos(36*a), f=r*(1+ridge*(i<3 ? .021:.009));
      return [Math.sin(a)*f,y+r*(.133*Math.cos(a)+.056*Math.sin(a)),
        Math.cos(a)*f*1.13-back,shade*(.91+.09*ridge)];
    },false);
  }
  const seam=[];
  for(let j=0;j<=72;j++) {
    const a=j*tau/72;
    seam.push([.12*Math.sin(a),.051+.004*(j%2)+.016*Math.cos(a)+.007*Math.sin(a),
      .136*Math.cos(a)-.015]);
  }
  trim('#c08a4f',seam,.0018);
  // Locs part at the temples and fall behind the gold ear hoops. Vary
  // their lengths and tips, keeping the face clear as the head turns.
  for(let i=0;i<17;i++) {
    const a=.86+(tau-1.72)*i/16, x=.108*Math.sin(a), z=.125*Math.cos(a)-.014;
    const end=-.18+.039*Math.cos(i*2.6)+.018*Math.sin(i*3.1);
    const tip=x*1.17+.008*Math.sin(i*1.9), forward=z*1.25-.024;
    form(i%4===1?streak:hair,[[end,.007,.007,forward+.008,tip*.96,.68],
      [end+.011,.015,.015,forward+.006,tip*.98],[end+.038,.016,.016,forward,tip],
      [-.051,.018,.018,z*1.08,x*1.12],[.015,.019,.019,z,x],[.068,.021,.021,z,x*.9,.6]],8,1);
    if(i%5===0) form(accent,[[end+.03,.017,.017,forward+.001,tip],[end+.046,.018,.018,forward,tip]],8,1);
  }
  for(const s of [-1,1]) {
    const hoop=[];
    for(let j=0;j<=10;j++) hoop.push([s*(.107+.009*Math.sin(j*tau/10)),
      -.061+.015*Math.cos(j*tau/10),.016+.012*Math.sin(j*tau/10)]);
    trim(accent,hoop,.003);
  }
}

function styleHead(part, style) {
  const {skin,hair,streak,accent,panel,light,cut,id} = style;
  const face=part('Head'), eyes=part('Eyes');
  const {oval,form,trim,block,grid}=face;
  const slim=['buns','bob','tail','braid'].includes(cut);
  const chin=slim ? .041 : .052;
  form(skin,[
    [-.131,.024,.029,.049,0,.66],[-.122,chin,.060,.035,0,.83],
    [-.094,chin+.020,.082,.015],[-.057,.084,.099,.004],
    [-.025,.094,.103,.002],[.008,.093,.100,.001],[.043,.094,.105,-.001],
    [.079,.086,.098,-.005],[.112,.061,.075,-.006],[.13,.029,.038,-.009],
  ],16,.87);
  const lips=slim?'#9f3b52':'#773f3b', brow='#352232';
  const visor=['sweep','crest','locs'].includes(cut);
  const headset=['buns','fade','coils'].includes(cut);
  if (!visor) {
    // The blink pivot sits on the eye line; lids, pupils and catchlights
    // squash together while brows and cheek implants stay put.
    for (const s of [-1,1]) {
      const x=s*.038;
      eyes.oval(brow,x,.001,.095,.023,.011,.008,s*.065);
      eyes.oval('#ffebd6',x,-.001,.099,.020,.008,.006,s*.07);
      eyes.oval(id%2?'#235658':'#583e37',x,-.001,.104,.008,.0085,.003);
      eyes.oval(ink,x,-.001,.106,.0047,.006,.002);
      eyes.oval('!#ffefe0',x-.002,.002,.108,.002,.002,.001);
      if(cut==='tam') trim(brow,[[s*.015,.029,.103,.0035],[s*.039,.032,.098,.005],
        [s*.054,.03,.091,.004],[s*.071,.022,.078,.0015]]);
      else trim(brow,[[s*.015,.023,.103,.004],[s*.048,.030,.094,.006],[s*.071,.023,.078,.002]]);
    }
  } else {
    // Wraparound smoked visor, mirrored lower rim and a scanning reticle.
    for(const s of [-1,1]) {
      block(ink,s*.042,.005,.107,.093,.047,.017,0,s*.18);
      block('#374569',s*.042,.006,.113,.089,.037,.013,0,s*.18);
      block(panel,s*.041,.014,.12,.086,.014,.006,0,s*.18);
      block(light,s*.043,.001,.122,.08,.0045,.005,0,s*.18);
      trim(ink,[[s*.083,.009,.102],[s*.106,.011,.058],[s*.105,.011,-.019]],.013);
      trim(light,[[s*.082,.001,.116],[s*.111,.003,.058],[s*.114,.004,.025]],.0035);
    }
    block(ink,0,.012,.123,.016,.021,.012);
    block('!#f1fffc',-.054,.007,.124,.007,.022,.004,-.28);
  }
  form(skin,[[-.047,.014,.012,.105],[-.041,.017,.017,.109],[-.03,.012,.017,.107],[.006,.008,.009,.098]],8);
  if(cut==='tam') {
    trim('#512731',[[-.032,-.066,.097,.002],[-.020,-.073,.102,.004],[0,-.075,.104,.005],
      [.020,-.073,.102,.004],[.032,-.066,.097,.002]]);
    trim(white,[[-.021,-.070,.104,.001],[0,-.073,.108,.002],[.021,-.070,.104,.001]]);
  } else trim(lips,[[-.029,-.073,.099,.0015],[-.008,-.076,.104,.0035],[.009,-.076,.104,.003],[.027,-.071,.099,.0015]]);
  if(cut==='coils'||cut==='fade'||cut==='tam') {
    form(hair,[[-.139,.028,.04,.044],[-.126,.057,.06,.038],[-.104,.072,.081,.017],[-.091,.078,.087,.011]],12);
    for(const s of [-1,1]) trim(hair,[[s*.067,-.101,.053,.015],[s*.081,-.067,.04,.011],[s*.09,-.023,.03,.006]]);
  }
  for(const s of [-1,1]) {
    oval(skin,s*.093,-.022,.002,.017,.032,.016);
    oval(lips,s*.104,-.021,.012,.006,.018,.006);
    if(!headset) {
      oval(cut==='tam'?accent:nickel,s*.103,-.046,.008,.007,.008,.008);
      if (s===1 && slim) block(light,.103,-.065,.011,.006,.032,.006);
    }
  }
  if(!visor&&id%2) trim(light,[[.049,-.028,.095],[.067,-.036,.083],[.078,-.031,.068]],.0027);
  // Vary the hairline continuously from the brow down to the nape. Widening
  // just above the temples gives a separate overhanging fringe silhouette.
  const bob=cut==='bob', coils=cut==='coils', swept=cut==='sweep'||cut==='crest';
  grid(hair,20,8,(a,u)=>{
    const front=(Math.cos(a)+1)/2, k=Math.sin(u*Math.PI*.5);
    const line=bob ? -.168+.226*front**2.2 : -.089+.147*front**1.6;
    const edge=line+.008*Math.cos(5*a)+.012*Math.sin(2*a);
    const height=bob ? .155:coils ? .149:.138;
    // The nape starts much lower than the forehead. Taper by the actual
    // height above the temples, not by row, so the crown covers the skull.
    const y=edge+(height-edge)*k;
    const f=Math.sqrt(Math.max(.0001,1-(Math.max(0,y-.044)/(height-.044))**2))
      *(1+(bob ? .11:.045)*Math.sin(u*3.1));
    return [(.101+(bob ? .012:0))*Math.sin(a)*f,y,
      -.011+.118*Math.cos(a)*f, .64+.38*k];
  });
  if(cut==='tam') {
    knitTam(face,style);
  } else if(swept) {
    for(let j=0;j<6;j++) {
      const x=(j-2.5)*.027;
      const high=(cut==='crest' ? .198:.172)-Math.abs(x)*.45;
      const drift=cut==='sweep'?-.054:-.017;
      trim(j<2?streak:hair,[[x,.062,.083,.021],[x+drift*.3,high-.032,.055,.039],
        [x+drift,high-.013,-.025,.031],[x+drift*1.12,.099,-.119,.003]]);
      trim(j===2?accent:streak,[[x,.084,.105,.002],[x+drift*.3,high+.004,.055,.004],
        [x+drift,high+.015,-.025,.002]]);
    }
  } else if (cut==='buns') {
    for(const s of [-1,1]) {
      oval(panel,s*.092,.092,-.062,.047,.044,.046);
      oval(hair,s*.11,.119,-.066,.06,.061,.062,0,12);
      trim(streak,[[s*.15,.1,-.102],[s*.14,.153,-.107],[s*.105,.176,-.076],[s*.075,.156,-.024]],.006);
      trim(hair,[[s*.04,.112,.075,.03],[s*.073,.054,.076,.022],[s*.088,-.068,.063,.004]]);
    }
  } else if(coils) {
    for(let j=0;j<17;j++) {
      const a=j*tau/17, r=.047+.009*Math.cos(3*a);
      oval(j%6===1?'#422a37':hair,.088*Math.sin(a),.083+.023*Math.sin(j*2),.093*Math.cos(a)-.008,r,r*1.09,r);
    }
    oval(hair,0,.121,-.008,.111,.061,.113,0,12);
  } else if (cut==='cap') {
    form(panel,[[.032,.11,.128,-.011],[.05,.113,.13,-.011],[.103,.099,.111,-.009],[.145,.051,.062,-.014],[.15,.021,.026,-.014]],16);
    oval(panel,0,.038,.105,.108,.012,.091,0,12);
    trim(accent,[[-.099,.037,.133],[-.067,.033,.175],[0,.032,.195],[.067,.033,.175],[.099,.037,.133]],.004);
    block(accent,0,.084,.109,.036,.035,.007,.785);
    block(ink,0,.084,.114,.018,.018,.006,.785);
  } else if (cut==='braid'||cut==='tail') {
    oval(hair,0,.094,-.096,.07,.063,.064);
    const length=cut==='tail'?5:7;
    for(let j=0;j<length;j++) {
      const rx=.053-j*.004, x=.016*Math.sin(j*1.7);
      oval(j===0?accent:hair,x,.084-.053*j,-.155-j*.007,rx,.048,rx,.38*Math.cos(j*2));
      if(j%3===1) block(streak,x,.077-.053*j,-.158-rx-j*.007,.047,.011,.008,.24);
    }
    trim(streak,[[.02,.139,.035,.006],[.059,.104,.083,.012],[.087,.03,.065,.009],[.087,-.044,.063,.002]]);
  } else if (cut==='locs') {
    for(let j=0;j<14;j++) {
      const a=j*tau/14, x=.105*Math.sin(a), z=.121*Math.cos(a)-.008;
      const end=Math.cos(a)>.55 ? .021+.016*Math.sin(4*a):-.101+.061*Math.sin(j*3);
      trim(hair,[[x*.35,.131,z*.37,.026],[x*.88,.102,z*.83,.024],[x,.06,z,.019],[x*1.06,end,z*1.02,.011]]);
      if(j%3===0) oval(streak,x*1.05,end+.013,z*1.02,.016,.01,.016);
    }
  } else if (bob) {
    for(const s of [-1,1]) {
      trim(s===1?streak:hair,[[s*.027,.126,.078,.023],[s*.078,.063,.088,.028],[s*.096,-.023,.076,.023],[s*.11,-.151,.058,.004]]);
      trim(streak,[[s*.015,.151,-.015,.003],[s*.048,.11,-.115,.005],[s*.053,-.033,-.126,.007],[s*.049,-.15,-.121,.002]]);
    }
  } else {
    form(hair,[[.069,.099,.105],[.121,.095,.105],[.145,.08,.087],[.154,.044,.049]],14);
    for(let i=0;i<3;i++) trim(streak,[[-.054+i*.04,.151,.046],[-.047+i*.04,.158,-.028],[-.054+i*.04,.137,-.075]],.004);
  }
  if(headset) {
    const h=coils ? .186:.155;
    trim(ink,[[-.119,0,0],[-.124,.097,-.026],[-.069,h-.018,-.036],[0,h,-.038],[.069,h-.018,-.036],[.124,.097,-.026],[.119,0,0]],.012);
    for(const s of [-1,1]) {
      oval(ink,s*.113,-.005,-.007,.031,.055,.048);
      oval(accent,s*.136,-.005,-.007,.012,.042,.038);
      oval(ink,s*.142,-.005,-.007,.011,.032,.03);
      block(light,s*.153,-.004,-.007,.005,.036,.007,.0,0,.36);
    }
  }
  return { head:face.bone, eyes:eyes.bone };
}

function jacket(part,style) {
  const {skin,coat,panel,accent,light,pants,fit,id,width}=style;
  const torso=part('Jacket'), hips=part('Pelvis');
  const {form,trim,block,oval}=torso;
  const cropped=fit==='crop', puff=fit==='puff', long=fit==='coat', cargo=fit==='cargo';
  const hem=cropped ? .146:long?-.121:.048;
  const thick=puff ? .032:0;
  const chest=.209+thick, waist=(cropped ? .145:long ? .215:.177)+thick*.6;
  hips.form(pants,[[-.083,.131,.094],[-.04,.168,.12],[.064,.157,.111],[.113,.134,.102]],12,.72);
  form(rubber,[[.031,.16,.109],[.154,.142,.101],[.37,.164,.132]],12);
  if(cropped||cargo) {
    hips.form(ink,[[.018,.17,.125],[.072,.162,.118]],12,.69);
    hips.block(nickel,0,.048,.124,.082,.049,.014);
    hips.block(ink,0,.048,.134,.055,.028,.012);
    hips.block(light,.009,.05,.141,.029,.006,.004);
  }
  form(coat,[[hem,waist*.95,.119+thick,0,0,.63],[hem+.019,waist,.13+thick],
    [hem+.053,waist+.004,.134+thick],[.231,.169+thick,.125+thick],
    [.357,chest-.009,.144+thick,.006],[.432,chest,.143+thick],
    [.49,chest,.115+thick,-.006],[.526,.154,.094],[.546,.085,.073]],16,.72);
  form(panel,[[hem-.003,waist*.95,.12+thick],[hem+.007,waist+.001,.129+thick],
    [hem+.03,waist+.006,.135+thick]],16,.72);
  if(puff) for (const y of [.145,.235,.33]) {
    const w=y>.3 ? .23:.21, d=y>.3 ? .177:.165;
    form(coat,[[y-.043,w-.018,d-.01,0,0,.7],[y-.016,w,d],[y+.017,w,d],[y+.042,w-.019,d-.014,0,0,.69]],14,.74);
  }
  form(panel,[[.422,chest+.002,.145+thick],[.473,chest+.007,.135+thick,-.004],
    [.50,chest-.008,.116+thick,-.006],[.525,.162,.097],[.548,.094,.083]],16,.72);
  form(skin,[[.493,.069,.066],[.627,.063,.063,.014]],12);
  form(ink,[[.511,.112,.112,-.005],[.561,.104,.102,-.007],[.576,.091,.091,-.009]],14);
  form(accent,[[.553,.107,.106,-.006],[.565,.106,.105,-.006]],14);
  if(long||cargo||puff) {
    oval(panel,0,.464,-.143,.166,.108,.087,0,12);
    oval(ink,0,.527,-.157,.139,.058,.065,0,12);
    trim(accent,[[-.15,.482,-.17],[-.104,.423,-.204],[0,.40,-.217],[.104,.423,-.204],[.15,.482,-.17]],.006);
  }
  // Shoulder flashes, a folded storm flap, zipper tape and a clip-on radio.
  for(const s of [-1,1]) {
    trim(accent,[[s*chest,.445,.059],[s*.155,.428,.123+thick],[s*.104,.4,.137+thick],[s*.024,.4,.151+thick]],.008);
    trim(light,[[s*chest,.443,-.037],[s*.152,.422,-.12-thick],[s*.105,.401,-.134-thick]],.004);
    trim(panel,[[s*.151,hem+.074,.093+thick],[s*.084,hem+.136,.122+thick]],.013);
    if(cropped||long) {
      trim(panel,[[s*.119,.516,.086],[s*.067,.44,.145+thick],[s*.021,.324,.154+thick]],.021);
    }
  }
  trim(ink,[[0,hem+.02,.136+thick],[0,.23,.135+thick],[0,.36,.155+thick],[0,.44,.15+thick],[0,.531,.116]],.009);
  if(style.cut==='tam') {
    // Gold record pendant and an embroidered level meter on the breast.
    for(const s of [-1,1]) {
      trim(accent,[[s*.107,.526,.056],[s*.074,.467,.139],[s*.045,.422,.156],[0,.378,.171]],.004);
      trim('#da4046',[[s*.192,.458,.081],[s*.144,.44,.126],[s*.105,.414,.138],[s*.023,.414,.15]],.005);
    }
    oval(accent,0,.356,.17,.029,.029,.008,0,12);
    oval(ink,0,.356,.177,.015,.015,.004);
    oval(light,0,.356,.182,.005,.005,.002);
    block(ink,.114,.339,.134,.087,.051,.012,0,.22);
    for(let i=-2;i<=2;i++) block(i===2?'#ec5056':i===1?accent:light,
      .116+i*.013,.339,.142-i*.003,.007,[.012,.024,.036,.018,.029][i+2],.005,0,.22);
  } else {
    block(nickel,0,.389,.162+thick,.013,.036,.008);
    block(ink,.105,.346,.14+thick,.088,.041,.011,0,.22);
    block(light,.115,.35,.145+thick,.044,.007,.007,0,.22);
    block(nickel,.094,.337,.151+thick,.034,.004,.006,0,.22);
  }
  if(cargo || id===1 || id===4) {
    trim(ink,[[-.15,.515,.096,.029],[-.079,.4,.155,.027],[.041,.266,.147,.029],[.173,.087,.088,.028]]);
    block(panel,-.007,.304,.168,.181,.095,.062,-.65);
    block(ink,-.005,.313,.197,.169,.047,.021,-.65);
    block(accent,.021,.301,.211,.043,.012,.008,-.65);
  }
  // Each jacket carries a different embroidered mark, readable from the aisle.
  const base=.288, rear=-.157-thick;
  const stripe=(coords,c=light,r=.009)=>{
    trim(c,coords.map(([x,y])=>[x,base+y,rear+Math.abs(x)*.095-Math.min(y,0)*.13]),r);
  };
  if(id%4===0) {
    for(const s of [-1,1]) for(let j=0;j<3;j++) {
      stripe([[s*.019,.012-j*.03],[s*(.131-.019*j),.072-.034*j],[s*(.094-.017*j),.03-.035*j]],j===0?light:accent,.009);
    }
    stripe([[0,.063],[.014,.035],[0,-.058],[-.014,.035],[0,.063]],white,.007);
  } else if(id%4===1) {
    for(let j=0;j<6;j++) {
      const y=.065-.025*j,w=Math.sqrt(.076**2-y*y);
      stripe([[-w,y],[0,y],[w,y]],j>2?accent:light,.008);
    }
    stripe([[-.115,-.037],[-.037,-.018],[.112,.052]],white,.005);
  } else if(id%4===2) {
    for(const s of [-1,1]) stripe([[0,.076],[s*.083,0],[0,-.077]],accent,.011);
    stripe([[-.033,-.057],[.018,.003],[-.015,.003],[.028,.059]],light,.013);
  } else {
    for(let j=0;j<3;j++) {
      const x=-.062+j*.057;
      stripe([[x-.034,-.061],[x+.018,.051],[x+.051,.051]],j===0?light:accent,.014);
    }
  }
  for(let j=0;j<5;j++) block(j===3?light:nickel,(j-2)*.015,.179,-.137-thick,.008,.013,.005);
  torso.bone.scale.x=width;
  hips.bone.scale.x=width;
  return {torso:torso.bone,hips:hips.bone};
}

function legs(part,style,s) {
  const {pants,panel,coat,accent,light,fit}=style;
  const side=s>0?'Left ':'Right ', thigh=part(side+'thigh'), shin=part(side+'shin'), foot=part(side+'shoe');
  const baggy=fit==='cargo'||fit==='puff', w=baggy ? .107:.094;
  thigh.form(pants,[[-.442,.067,.069],[-.386,.071,.071],[-.326,w*.82,.086],
    [-.151,w,.105],[-.064,w,.101],[.028,.076,.087]],10);
  if(baggy||s<0) {
    thigh.form(ink,[[-.263,w*.94,.097],[-.228,w*.98,.099]],10);
    thigh.block(panel,s*(w-.004),-.201,.004,.042,.128,.137,.03);
    thigh.block(ink,s*(w+.011),-.164,.008,.024,.04,.141);
    thigh.block(accent,s*(w+.024),-.188,.033,.008,.051,.022);
  } else thigh.trim(panel,[[s*.091,-.106,.017],[s*.092,-.187,0],[s*.069,-.372,-.011]],.009);
  shin.form(pants,[[-.373,.051,.053],[-.317,.06,.066],[-.277,.065,.061],
    [-.183,.072,.082,-.012],[-.102,.068,.074,-.007],[-.038,.071,.075],[.021,.06,.058]],10);
  shin.oval(rubber,0,-.017,.051,.067,.069,.044);
  shin.block(panel,0,-.023,.089,.079,.058,.018);
  if(baggy) shin.block(accent,0,-.003,.101,.041,.008,.006);
  shin.form(ink,[[-.392,.061,.064],[-.27,.066,.073],[-.241,.07,.074]],10);
  shin.form(s>0?accent:panel,[[-.287,.068,.075],[-.262,.069,.076]],10);
  // Raised heel, sprung toe, edge of the midsole and three speed laces.
  foot.form(ink,[[-.097,.064,.134,.056],[-.089,.072,.144,.059],[-.067,.073,.144,.059]],12,.67);
  foot.form(nickel,[[-.073,.074,.145,.059],[-.056,.074,.145,.059]],12,.67);
  foot.form(rubber,[[-.059,.074,.144,.059],[-.028,.073,.137,.054],
    [-.006,.067,.108,.03],[.034,.063,.075,.002],[.088,.061,.062]],12,.71);
  foot.block(coat,0,-.017,-.076,.095,.068,.019);
  foot.block(light,0,-.025,-.087,.069,.01,.005);
  foot.trim(accent,[[s*.065,.013,-.014],[s*.075,-.038,.051],[s*.073,-.028,.123]],.01);
  for(let j=0;j<3;j++) foot.block(nickel,0,.036-.017*j,.075+.024*j,.078,.008,.014,0,0,.47);
  return { thigh:thigh.bone,shin:shin.bone,foot:foot.bone };
}

function arms(part,style,s) {
  const {skin,panel,coat,accent,light,fit,id}=style;
  const side=s>0?'Left ':'Right ', upper=part(side+'sleeve'), fore=part(side+'forearm'), hand=part(side+'hand');
  const w=fit==='puff' ? .1:fit==='crop' ? .078:.087;
  upper.form(coat,[[-.339,.059,.061],[-.30,.064,.069],[-.271,.073,.075],
    [-.15,w*.9,w],[-.05,w,w*1.05],[.018,w*.91,w*.95],[.059,w*.57,w*.61],[.072,.026,.025]],12);
  upper.form(panel,[[-.107,w*.99,w*1.04],[-.043,w+.003,w*1.08],[.008,w*.97,w*1.01],[.05,w*.7,w*.72]],12);
  upper.form(accent,[[-.135,w*.98,w*1.04],[-.113,w,w*1.06]],12);
  upper.block(ink,s*(w*.96),-.063,.002,.014,.067,.078);
  for (let j=0;j<3;j++) upper.block(j===0?light:nickel,s*(w+.005),-.045-.015*j,0,.008,.007,.042-.006*j);
  const bare=fit==='crop'||id===5;
  fore.form(bare?skin:coat,[[-.266,.043,.044],[-.232,.047,.049],[-.144,.057,.061],
    [-.084,.065,.068],[-.018,.065,.066],[.029,.052,.054]],10);
  fore.oval(panel,0,.001,-.031,.066,.066,.055);
  fore.form(ink,[[-.268,.046,.047],[-.202,.055,.055]],10);
  fore.form(light,[[-.249,.05,.05],[-.238,.052,.052]],10);
  if(s>0) {
    fore.block(panel,0,-.214,.055,.075,.062,.022);
    fore.block(ink,0,-.214,.069,.063,.048,.009);
    fore.block(light,0,-.215,.076,.043,.018,.006);
  }
  // A glove, four individual exposed fingertips and an opposing thumb.
  hand.oval(ink,0,.002,.046,.049,.035,.065);
  hand.block(panel,0,.029,.047,.06,.012,.054);
  hand.block(accent,0,.036,.054,.035,.005,.008);
  const fingers=[];
  for(let j=0;j<4;j++) {
    const reach=[.114,.13,.125,.108][j], x=s*(j-1.5)*.021;
    if(s<0) {
      const digit=part(side+'finger '+j);
      digit.oval(skin,0,-.005,reach-.096,.012,.014,.036);
      digit.oval(ink,0,0,.007,.014,.019,.026);
      fingers.push(digit.bone);
    } else {
      hand.oval(skin,x,-.008,reach-.019,.012,.017,.036);
      hand.oval(ink,x,.001,.082,.014,.019,.029);
    }
  }
  hand.oval(skin,-s*.048,-.014,.073,.018,.022,.038,-s*.35);
  return { upper:upper.bone,fore:fore.bone,hand:hand.bone,fingers };
}

// Two-bone analytic IK with explicit bend planes. This also keeps a short
// customer's hands on the same deck as a tall customer's during a weight shift.
function solver(T) {
  const down=new T.Vector3(0,-1,0), along=new T.Vector3(), bend=new T.Vector3(), tmp=new T.Vector3();
  function link(bone,a,b,length) {
    bone.position.copy(a);
    tmp.subVectors(b,a);
    bone.scale.y=tmp.length()/length;
    bone.quaternion.setFromUnitVectors(down,tmp.normalize());
  }
  return (upper,lower,a,b,l1,l2,px,py,pz)=>{
    along.subVectors(b,a);
    const d=Math.max(.001,along.length());
    along.divideScalar(d);
    const reach=(l1*l1-l2*l2+d*d)/(2*d);
    const height=Math.sqrt(Math.max(.0001,l1*l1-reach*reach));
    bend.set(px,py,pz);
    bend.addScaledVector(along,-bend.dot(along)).normalize().multiplyScalar(height)
      .addScaledVector(along,reach).add(a);
    link(upper,a,bend,l1);
    link(lower,bend,b,l2);
  };
}

export function makePerson(T,index,{pedestrian=false,dealer=false,host=false}={}) {
  const id=host?looks.length:((index%looks.length)+looks.length)%looks.length;
  const appearance=host?hostLook:looks[id];
  const [skin,hair,streak,,,,,cut,,size,width]=appearance;
  // Mix the street crowd's wardrobes separately, so passers-by aren't
  // identical to the regulars visible through the arcade windows.
  const [,,,coat,panel,accent,pants,,fit]=pedestrian&&!host?looks[(id+4)%looks.length]:appearance;
  const style={id,skin,hair,streak,coat,panel,accent,pants,cut,fit,width,light:host?'!#4cefc1':'!'+accent};
  if(dealer) Object.assign(style,{coat:'#252851',panel:'#701c60',accent:'#40fcff',pants:'#151628',fit:'racer',light:'!#ff327d'});
  const root=new T.Group();
  root.name=(host?'Lounge Host ':pedestrian?'Pedestrian ':'Customer ')+index;
  const {part,finish}=tailor(T);
  const {head,eyes}=styleHead(part,style);
  const {torso,hips}=jacket(part,style);
  const limbs=[-1,1].map(s=>({s,...legs(part,style,s),...arms(part,style,s)}));
  const mesh=finish();
  mesh.scale.setScalar(size);
  const {disc,penumbra}=fabrics(T);
  const shadow=new T.Mesh(disc,penumbra);
  shadow.rotation.x=-Math.PI/2;
  shadow.scale.set(.43*width,.34,1);
  shadow.position.set(0,.006,.032);
  root.add(mesh,shadow);

  const ik=solver(T), start=new T.Vector3(), goal=new T.Vector3(), target=new T.Vector3();
  const {sin,cos,abs,max,min}=Math;
  let play=0,walk=0,sit=0,agree=0,refuse=0,turn=0,nod=0,initial=true;
  function animate(dt,{mode='idle',phase=0,look=0,pitch=0,move=1,gesture='',progress=0,service}={}) {
    const dealing=dealer && mode==='deal' ? dealerMotion(service,phase) : null;
    const k=initial?1:-Math.expm1(-max(0,dt)*13);
    initial=false;
    play+=((mode==='play'?1:0)-play)*k;
    walk+=((mode==='walk'?min(1,max(0,move)):0)-walk)*k;
    sit+=((mode==='sit'?1:0)-sit)*k;
    agree+=((mode==='agree'?1:0)-agree)*k;
    refuse+=((mode==='refuse'?1:0)-refuse)*k;
    turn+=(max(-1.36,min(1.36,look))-turn)*k;
    nod+=(max(-.68,min(.74,pitch))-nod)*k;
    const t=phase+index*.817, breath=sin(2.3*t), sway=sin(t*1.27);
    const step=phase*(5.8+.33*(id%4)) + id*.89, stride=sin(step);
    // Normalized one-shot poses blend over locomotion. The feet stay
    // planted while the spine, shoulders and IK hand targets perform.
    const u=progress, amount=gesture ? min(1,u*6,(1-u)*5) : 0;
    const beat=sin(u*tau*3), bounce=.5-.5*cos(u*tau*4);
    const dance=gesture==='dance' ? amount : 0;
    const clap=gesture==='laugh' ? amount : 0;
    const flex=gesture==='cheer' ? amount : 0;
    const dismiss=gesture==='wave' ? amount : 0;
    const hipPat=gesture==='bow' ? amount : 0;
    const low=dance*(.5-.5*cos(u*tau));
    const serving=host ? max(0,1-play-walk-sit-refuse) : 0;
    const weight=(.105*dance*beat+.074*hipPat+.016*sway*(1-walk)+.021*cos(step)*walk)*(1-.8*sit);
    const bob=-.25*low-.026*dance*bounce+.018*flex+.003*breath-.019*stride*stride*walk;
    const shrug=agree*(.5+.5*sin(phase*9));
    const bend=.19*hipPat+.26*low-.08*flex+.024+.168*play+.046*walk+.028*refuse+(dealing?.lean??0)
      +.096*serving-(.108+.018*sway)*sit;
    const twist=.32*dance*beat+.82*hipPat-.22*dismiss+.092*stride*walk+.027*sway+.25*turn+.032*play*sin(5*t)+(dealing?.turn??0);
    hips.position.set(weight,.932+bob,-.035*play);
    // The root stays on the floor. Correct for stature so everyone sits on
    // the same .46 m cushion, even through a laugh or dance emote.
    hips.position.y+=(.54/size-hips.position.y)*sit;
    shadow.position.z=.032+.414*sit;
    hips.rotation.set(0,.72*hipPat+.22*low*beat-.076*stride*walk,-weight*.85);
    torso.position.copy(hips.position);
    torso.position.y+=.014*shrug;
    torso.rotation.set(bend,twist,.18*beat*dance-.033*walk*cos(step)+.032*sway-.055*agree,'YXZ');
    head.position.set(0,.689+.003*breath,.019).applyQuaternion(torso.quaternion).add(torso.position);
    // A camera looks down -Z; the face points along +Z, so pitch is reversed.
    head.rotation.set(-nod*(1-amount*.75)-.18*flex-.10*clap+.022+.025*breath-.058*play+.158*sin(phase*11)*agree,
      turn+.55*dismiss-.29*hipPat+.081*sway*(1-play)+.027*sin(3.6*t)*play+.32*sin(phase*12.5)*refuse,
      .17*clap-.11*dismiss+.033*sway+.106*agree-.06*refuse,'YXZ');
    if(sit) head.rotation.x+=sit*(.035+.047*sin(4.8*t));
    if(dealing) {head.rotation.x+=dealing.nod;head.rotation.y+=dealing.look;}
    eyes.position.copy(head.position);
    eyes.quaternion.copy(head.quaternion);
    const blink=((t%4.1)+4.1)%4.1;
    eyes.scale.y=blink<.13?max(.07,abs(blink-.065)/.065):1;

    for(const {s,thigh,shin,foot,upper,fore,hand,fingers} of limbs) {
      const swing=s*stride*walk, lift=max(0,s*cos(step))*walk;
      start.set(s*.092*width,0,0).applyQuaternion(hips.quaternion).add(hips.position);
      foot.position.set(s*(.113*width+.026*play),.098+.087*lift*lift,
        .239*swing+.055*s*play+.022*s*(1-walk));
      if(sit) foot.position.lerp(target.set(s*.19*width,.097,.455+.029*s*cos(id)),sit);
      foot.rotation.set(.23*lift*lift-.115*swing*lift,s*(.11-.065*walk+.12*sit),0);
      ik(thigh,shin,start,foot.position,.432,.422,s*(.10+.13*sit),0,1);

      start.set(s*(fit==='puff' ? .227:.211)*width,.477+.035*shrug,.004)
        .applyQuaternion(torso.quaternion).add(torso.position);
      goal.set(start.x+s*(.075+.014*sway),start.y-.579+.064*walk*abs(stride),
        start.z+.054-.219*swing+.018*sin(t*2+s));
      // Left grips the ball top. The other hand crosses between the three
      // buttons with a short retraction between bursts of presses.
      const press=max(0,sin(17*t)+.22*sin(29*t));
      if(s>0) target.set(.321+.017*sin(5.7*t),1.144+.008*breath,.422+.013*sin(7*t));
      else target.set(-.241+.077*sin(3*t),1.075-.016*press,.402+.013*cos(3*t));
      goal.lerp(target.divideScalar(size),play);
      // The host keeps the left hand on the 1.09 m bar while waving.
      if(serving) goal.lerp(target.set(s*.233,1.155+.002*s,.294+.011*s).divideScalar(size),serving);
      if(s<0) {
        goal.lerp(target.set(-.37+.073*sin(phase*15),1.535+.045*cos(phase*9),.22),agree);
        goal.lerp(target.set(-.225+.105*sin(phase*8),1.307+.036*sin(phase*5),.385),refuse);
      } else {
        if(!host) goal.lerp(target.set(.416,1.101+.041*shrug,.19),agree);
        goal.lerp(target.set(.199,1.04,.117),refuse);
      }
      if(sit) {
        // Rest palms on the actual thigh line, not a fixed lap height.
        target.lerpVectors(thigh.position,shin.position,.64+.045*s);
        target.y+=.132;
        goal.lerp(target,sit);
      }
      let handPitch=1.42, handRoll=0, raised=0;
      if (amount>0) {
        const x=start.x,y=start.y,z=start.z;
        switch (gesture) {
          case 'wave':
            if(s<0)target.set(x+.09,y+.08,z+.49);
            else target.set(x+.023,y-.39,z+.065);
            goal.lerp(target,amount);
            handPitch=s<0?-1.50:1.12;handRoll=s<0?Math.PI:.36;raised=amount;
            break;
          case 'cheer':
            goal.lerp(target.set(x+s*.097,y+.257+.032*bounce,z+.12),amount);
            handPitch=-1.15;handRoll=-s*1.1;raised=amount;
            break;
          case 'dance':
            goal.lerp(target.set(x+s*(.21-.085*low),y-.12-.23*low+.10*s*beat,z+.20+.085*s*beat),amount);
            handPitch=.63+.36*low;handRoll=s*.50;raised=amount;
            break;
          case 'finger':
            if(s<0) {
              goal.lerp(target.set(-.185,1.485+.012*beat-.39*sit,.369),amount);
              handPitch=-1.48; handRoll=Math.PI; raised=amount;
            }
            break;
          case 'laugh':
            // Two deliberate claps; hold the palms touching for a beat.
            goal.lerp(target.set(s*(.042+.24*max(0,cos(u*tau*2))),y-.06,z+.32),amount);
            handPitch=-.36;handRoll=s*1.51;raised=amount;
            break;
          case 'bow':
            if(s<0)target.set(-.20-.11*bounce,-.025,-.16-.064*bounce).applyQuaternion(hips.quaternion).add(hips.position);
            else target.set(x+.07,y-.21,z+.20);
            goal.lerp(target,amount);
            handPitch=s<0?1.44:.48;handRoll=s*.45;raised=amount;
        }
      }
      const wrist=dealing && (s<0 ? dealing.right:dealing.left);
      if(wrist){
        goal.set(wrist.x,wrist.y,wrist.z).divideScalar(size);
        target.subVectors(goal,start).clampLength(.07,.582);
        goal.copy(start).add(target);
      }
      ik(upper,fore,start,goal,.322,.264,s*(.63+.7*flex),-.84+.98*flex,-.56);
      hand.position.copy(goal);
      const wave=s<0?agree:0, stop=s<0?refuse:0, idle=1-play-agree-refuse;
      hand.rotation.set(
        1.425*idle+play*(s>0 ? .32:.185+.064*press)-1.51*wave-1.21*stop+.36*(s>0?agree+refuse:0),
        s*(1.023*idle+.19*agree+.07*refuse)+play*(s>0?-.16:.09),
        -.055*s*idle-(s>0?1.04:.06)*play+.33*wave*sin(phase*15)+.23*stop*sin(phase*8)
          +(s>0?2.34*agree+1.33*refuse:0),'YXZ'
      );
      const resting=sit+serving*(s>0?1:1-agree);
      if(resting) {
        hand.rotation.x+=(.11+.25*serving-hand.rotation.x)*resting;
        hand.rotation.y+=(-s*(.17+.09*serving)-hand.rotation.y)*resting;
        hand.rotation.z+=(-s*.055-hand.rotation.z)*resting;
      }
      if(wrist)hand.rotation.set(wrist.tilt,-s*.18,wrist.roll,'YXZ');
      if (raised) {
        hand.rotation.x+=(handPitch-hand.rotation.x)*raised;
        hand.rotation.y*=1-raised;
        hand.rotation.z+=(handRoll-hand.rotation.z)*raised;
      }
      // The skin uses sibling bones. Pose each digit relative to the wrist
      // after IK, curling the neighbouring fingers towards the palm.
      const up=gesture==='finger' ? amount : 0;
      for(let j=0;j<fingers.length;j++){
        const digit=fingers[j];
        digit.position.set((1.5-j)*.023,0,.079).applyQuaternion(hand.quaternion).add(hand.position);
        digit.quaternion.copy(hand.quaternion);
        digit.rotateX((j===1 ? 0 : 2.16*up)+1.76*flex+(dealing?.curl??0)*(1+j*.055));
        digit.scale.z=1+(j===1 ? .47 : -.26)*up;
      }
    }
  }
  animate(0);
  initial=true;
  // Fabrics and the shadow disc are shared; only the skin belongs to this rig.
  return {root,animate,dispose(){ mesh.geometry.dispose(); mesh.skeleton.dispose(); }};
}
