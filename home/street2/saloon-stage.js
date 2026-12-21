import { rangeMural } from './saloon-art.js?v=radio';
import { workshop } from './saloon-service.js?v=radio';
import { ampKnob } from './saloon-floor.js?v=radio';

const tau=2*Math.PI, gold='#f3b35f', dark='#211624', cream='#ffe4b1';

function sixString(T,cast) {
  const guitar=cast();
  // A waisted dreadnought, built in the plane of the strings with its neck
  // running towards the fretting hand (+X). The bridge is the strum origin.
  const outline=new T.Shape();
  outline.moveTo(-.243,0);
  outline.bezierCurveTo(-.25,.18,-.13,.229,-.018,.159);
  outline.bezierCurveTo(.092,.093,.137,.207,.217,.127);
  outline.quadraticCurveTo(.256,.09,.256,0);
  outline.quadraticCurveTo(.256,-.09,.217,-.127);
  outline.bezierCurveTo(.137,-.207,.092,-.093,-.018,-.159);
  outline.bezierCurveTo(-.13,-.229,-.25,-.18,-.243,0);
  const wood=new T.ExtrudeGeometry(outline,{depth:.084,bevelSize:.008,bevelThickness:.008,bevelSegments:2,curveSegments:13});
  guitar.add(wood,'#5a2217',0,0,-.09);
  const top=new T.ShapeGeometry(outline,22);
  guitar.add(top,cream,0,0,.003,1.019,1.019,1);
  guitar.add(top,'#d67b2e',0,0,.005,.985,.985,1);
  for(const [z,r,m] of [[.007,.068,'#54291c'],[.008,.064,cream],[.009,.059,'#0e0c14']])
    guitar.add(new T.CircleGeometry(r,36),m,.049,0,z);
  guitar.oval('#7c3120',.048,-.091,.008,.079,.03,.003,-.21);
  guitar.block('#592d20',-.087,0,.015,.026,.142,.013);
  guitar.block(cream,-.080,0,.023,.006,.09,.005);
  guitar.block('#582a21',.464,0,-.015,.547,.061,.053);
  guitar.block('#251526',.425,0,.012,.604,.057,.013);
  guitar.block('#9e4e26',.782,0,.001,.135,.084,.033);
  for(let i=0;i<19;i++){
    const x=.712-.677*(1-2**(-i/12));
    guitar.block(i===0?cream:'#d4ac74',x,0,.021,.0028,.058,.003);
    if([3,5,7,9,12,15].includes(i))guitar.oval(cream,x-.012,0,.024,.004,.004,.002);
  }
  for(let i=0;i<6;i++){
    guitar.block('#e3bb89',.327,(i-2.5)*.008,.026,.819,.0021,.0015);
    guitar.oval(cream,.747+Math.floor(i/2)*.036,(i%2?1:-1)*.05,0,.011,.015,.008);
  }
  const mesh=guitar.finish('Copperbound six-string');
  mesh.position.set(-.112,.102,.249);mesh.rotation.z=.22;
  return mesh;
}

function buildGuitarist(T) {
  const cast=workshop(T), body=cast(), face=cast(), trousers=cast();
  const skin='#bd7452', hair='#3c241e', jacket='#16747b', denim='#212340', turquoise='#2de7ce';
  const root=new T.Group();root.name='Copper Spur · house guitarist';
  let tappingBoot;
  for(const s of [-1,1]){
    const x=s*.122;
    trousers.oval(denim,x,.674,0,.105,.322,.109,s*.04);
    trousers.oval(denim,x*1.21,.391,.017,.085,.285,.092,s*.13);
    trousers.oval('#743123',x*1.4,.188,.026,.089,.143,.098);
    const foot=cast();
    foot.oval('#66251e',0,.071,.155,.099,.071,.173);
    foot.oval(dark,0,.029,.15,.097,.028,.174);
    const boot=foot.finish('Stacked heel');
    boot.position.set(x*1.4,0,-.071);root.add(boot);
    if(s<0)tappingBoot=boot;
    trousers.oval(gold,x*1.4,.243,.033,.094,.017,.1);
    trousers.cord(gold,[[x*1.65,.205,.11],[x*1.4,.153,.131],[x*1.15,.205,.11]],.006);
    trousers.cord('#876054',[[x*1.77,.90,.024],[x*1.82,.58,.008],[x*1.99,.28,.02]],.004);
  }
  trousers.oval(denim,0,.87,0,.214,.15,.131);
  root.add(trousers.finish('Boots and indigo denim'));
  body.rings(jacket,[[-.05,.209,.134],[.12,.20,.132],[.30,.232,.145],[.405,.262,.14],[.452,.245,.117],[.503,.092,.076]]);
  body.rings(dark,[[-.029,.214,.138],[.031,.21,.137]]);
  body.rings(skin,[[.45,.078,.074],[.63,.074,.075]]);
  body.block('#16343b',0,.323,.144,.034,.24,.012);
  body.oval(turquoise,0,.435,.146,.024,.033,.012);
  for(const s of [-1,1]){
    body.cord(gold,[[s*.24,.425,.058],[s*.17,.371,.111],[s*.114,.393,.129],[s*.044,.348,.147]],.008);
    body.cord(cream,[[s*.215,.449,.064],[s*.164,.419,.108],[s*.13,.426,.117]],.005);
    body.cord('#0c3946',[[s*.081,.491,.065],[s*.108,.44,.113],[s*.05,.372,.145],[s*.022,.453,.125]],.014);
    body.cord(gold,[[s*.008,.42,.154],[s*.014,.36,.156],[s*.021,.29,.154]],.003);
    body.oval(gold,s*.021,.286,.154,.005,.017,.005);
    body.block('#10505d',s*.129,.31,.121,.104,.048,.02,s*.075);
    body.oval(cream,s*.129,.305,.134,.007,.007,.005);
  }
  body.cord('#703b22',[[.191,.445,-.048],[.179,.469,.08],[.095,.313,.163],[-.202,.135,.20]],.023);
  const torso=body.finish('Teal western shirt and bolo tie');
  torso.position.y=.935;root.add(torso);
  const guitar=sixString(T,cast);torso.add(guitar);
  face.oval(hair,0,.046,-.033,.139,.134,.122);
  face.rings(skin,[[-.132,.073,.065,.036],[-.083,.111,.088,.029],[-.024,.126,.113,.021],
    [.049,.125,.118,.015],[.12,.111,.102,.012],[.15,.028,.03]]);
  face.oval('#ce865d',0,-.012,.13,.023,.031,.024);
  face.rings(hair,[[-.168,.003,.003,.047],[-.153,.069,.064,.05],[-.117,.105,.09,.04],
    [-.071,.117,.103,.027],[-.047,.119,.105,.021],[-.041,.11,.084,.016]]);
  face.cord('#21131a',[[-.038,-.074,.13],[0,-.077,.134],[.038,-.074,.13]],.004);
  const eyes=cast();
  for(const s of [-1,1]){
    face.oval(skin,s*.122,.001,.016,.022,.041,.025);
    face.oval(hair,s*.111,.017,.056,.013,.092,.019,-s*.045);
    face.cord(hair,[[s*.111,-.019,.061],[s*.095,-.054,.086],[s*.053,-.067,.121]],.016);
    face.oval('#291a18',s*.03,-.051,.134,.037,.014,.012,-s*.28);
    face.oval(hair,s*.048,.043,.124,.035,.009,.008,s*.14);
    eyes.oval(cream,s*.046,0,.124,.022,.009,.008);
    eyes.oval('#281713',s*.046,0,.131,.010,.010,.005);
    eyes.oval('#fffaf1',s*.042,.004,.136,.003,.003,.002);
  }
  const brim=(y,rx,rz,cz,a)=>[rx*Math.sin(a),y+.076*Math.sin(a)**6-.014*Math.cos(a)**4,rz*Math.cos(a)+cz];
  face.rings('#442b27',[[.10,.098,.117],[.087,.229,.219],[.094,.251,.224],[.108,.247,.22],[.12,.108,.116]],brim,60);
  face.rings(gold,[[.094,.252,.225],[.101,.252,.225]],brim,60);
  face.rings('#57362b',[[.098,.132,.142],[.183,.129,.126],[.238,.106,.112],[.255,.093,.093],[.228,.001,.001]]);
  face.rings(dark,[[.122,.134,.145],[.154,.134,.14]]);
  face.rings(turquoise,[[.127,.135,.146],[.137,.135,.144]]);
  face.oval(gold,0,.137,.146,.029,.022,.006);
  const head=face.finish('Bearded guitarist in a cattleman hat');
  head.position.set(0,.675,.039);torso.add(head);
  const gaze=eyes.finish('Eyes');head.add(gaze);gaze.position.y=.014;

  // The fretting elbow hangs below the neck. The picking elbow rests
  // over the rim, keeping the entire forearm in front of the soundboard.
  function arm(side) {
    const sleeve=cast(),forearm=cast(),hand=cast();
    sleeve.rings(jacket,[[-.307,.059,.063],[-.23,.067,.068],[-.043,.081,.083],[.018,.078,.08],[.061,.04,.04]]);
    sleeve.rings(gold,[[-.30,.062,.066],[-.276,.065,.068]]);
    forearm.rings(skin,[[-.27,.036,.039],[-.119,.049,.051],[0,.059,.061],[.037,.047,.046]]);
    forearm.oval(skin,0,.003,0,.059,.052,.060);
    forearm.rings('#232137',[[-.234,.041,.045],[-.189,.046,.048]]);
    forearm.rings(turquoise,[[-.217,.046,.047],[-.209,.046,.048]]);
    hand.oval(skin,0,0,0,.046,.047,.029);
    for(let j=0;j<4;j++)hand.oval('#d18964',(j-1.5)*.019,side===1?.033:-.031,.013,.011,.036,.014,-.2);
    hand.oval(skin,-side*.037,.003,.011,.014,.035,.016,.56);
    if(side<0){
      // The pick reaches the string plane while the knuckles stay above it.
      const pick=new T.ConeGeometry(.019,.047,3);
      hand.add(pick,cream,.048,-.020,-.026,1,1,1,-1.07,0,-.36);
    }
    const upper=sleeve.finish('Embroidered sleeve'),lower=forearm.finish('Wrist cuff'),palm=hand.finish(side===1?'Fret hand':'Strum hand');
    torso.add(upper,lower,palm);
    const shoulder=new T.Vector3(side*.242,.425,.035),wrist=new T.Vector3(),elbow=new T.Vector3();
    const down=new T.Vector3(0,-1,0),axis=new T.Vector3(),delta=new T.Vector3();
    function span(mesh,a,b,length) {
      mesh.position.copy(a);delta.subVectors(b,a);mesh.scale.y=delta.length()/length;
      mesh.quaternion.setFromUnitVectors(down,delta.normalize());
    }
    return value=>{
      if (side<0) {
        // Swing from the elbow in guitar-local space. Depth includes room
        // for the wrist cuff above the strings, even on the downstroke.
        const angle=.71+.31*value;
        elbow.set(-.211,.253,.087);
        wrist.set(elbow.x+.324*Math.cos(angle),elbow.y-.324*Math.sin(angle),.075);
        elbow.applyQuaternion(guitar.quaternion).add(guitar.position);
        wrist.applyQuaternion(guitar.quaternion).add(guitar.position);
        palm.rotation.z=.81-angle*.45;
      } else {
        wrist.set(value,-.037,.035).applyQuaternion(guitar.quaternion).add(guitar.position);
        axis.subVectors(wrist,shoulder);
        const d=axis.length();axis.normalize();
        const along=(.307**2-.27**2+d*d)/(2*d);
        elbow.set(.92,-1,-.23);
        elbow.addScaledVector(axis,-elbow.dot(axis)).normalize()
          .multiplyScalar(Math.sqrt(Math.max(0,.307**2-along**2))).add(shoulder).addScaledVector(axis,along);
        palm.rotation.z=.19;
      }
      span(upper,shoulder,elbow,.307);span(lower,elbow,wrist,.27);
      palm.position.copy(wrist);
    };
  }
  const strum=arm(-1),fret=arm(1);
  const chords=[.529,.46,.576,.493,.525,.574,.436,.495];
  function play(seconds,reduced){
    const beat=seconds*96/60,phase=beat*tau,amount=reduced ? .18 : 1;
    const index=Math.floor(beat/4)%chords.length;
    const change=Math.min(1,(beat%4)*4);
    const slide=change*change*(3-2*change);
    const finger=chords[(index+7)%8]*(1-slide)+chords[index]*slide;
    torso.rotation.z=.047*Math.sin(phase/4)*amount;
    torso.position.y=.933+.012*Math.cos(phase)*amount;
    torso.position.x=.024*Math.sin(phase/4)*amount;
    tappingBoot.rotation.x=-.21*amount*Math.max(0,-Math.cos(phase));
    head.rotation.set(.063*Math.sin(phase+.3)*amount,.19*Math.sin(phase/8)*amount,-torso.rotation.z*.7);
    gaze.scale.y=(beat%7.5)<.21 ? .1 : 1;
    guitar.rotation.z=.225+.027*Math.sin(phase/2)*amount;
    const stroke=Math.sin(phase-.45)+.23*Math.sin(phase*2);
    strum(stroke);
    fret(finger);
  }
  return {root,play};
}

export function buildStage(T,hall,kit,obstacle,scene) {
  const stage=new T.Group(),live=new T.Group();
  stage.name='Copper Range stage';stage.position.set(11.48,0,20.24);stage.rotation.y=Math.PI/2;
  hall.add(stage);
  const cyan=kit.lit('#32ffef'),pink=kit.lit('#ff3179'),litGold=kit.lit('#ffbd5e');
  const box=(x,y,z,w,h,d,m)=>kit.box(x,y,z,w,h,d,m,stage);
  const drum=new T.CylinderGeometry(1,1,1,24);
  function tube(x,y,z,r,h,mat,front=false) {
    const mesh=new T.Mesh(drum,typeof mat==='string'?kit.solid(mat):mat);
    mesh.scale.set(r,h,r);mesh.position.set(x,y,z);
    if(front)mesh.rotation.x=Math.PI/2;
    stage.add(mesh);return mesh;
  }
  box(0,.19,.89,4.55,.27,1.98,'#1a1322');
  box(0,.338,.89,4.58,.053,2.01,'#765040');
  box(0,.282,1.89,4.56,.035,.036,cyan);
  box(0,.103,1.89,4.56,.024,.035,pink);
  obstacle(12.35,20.24,2.03,4.56);
  for(let i=-12;i<=12;i++)box(i*.177,.365,.897,.007,.002,1.975,'#412628');
  const contact=kit.sprite(128,128,c=>{
    const fade=c.createRadialGradient(64,64,7,64,64,64);
    fade.addColorStop(0,'#150916ca');fade.addColorStop(1,'#15091600');
    c.fillStyle=fade;c.fillRect(0,0,128,128);
  });
  const shadow=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false});
  for(const s of [-1,1]){
    const foot=new T.Mesh(new T.PlaneGeometry(.45,.71),shadow);
    foot.rotation.x=-Math.PI/2;foot.position.set(s*.17,.368,1.11);stage.add(foot);
  }
  box(0,1.94,.038,4.53,2.99,.15,'#0c0f24');
  const sunset=kit.sprite(1280,410,rangeMural);sunset.magFilter=T.LinearFilter;
  kit.face(0,1.94,.122,4.39,2.36,sunset,stage);
  const meters=[];
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=s*(2.22-.118*i);
      box(x,1.94,.165,.088,2.85,.16,'#1b2034');
      box(x,1.94,.26,.039,2.69-.26*i,.034,i%2?pink:cyan);
    }
    const x=s*(stage.position.z-ampKnob.z);
    box(x,.912,1.36,.74,1.09,.52,'#181928');
    box(x,.913,1.637,.67,.99,.042,'#332535');
    for(const [y,r] of [[.772,.257],[1.21,.107]]){
      tube(x,y,1.668,r,.045,'#090c18',true);
      tube(x,y,1.695,r*.84,.016,'#42333b',true);
      tube(x,y,1.712,r*.38,.025,'#151625',true);
    }
    box(x,1.39,1.678,.64,.088,.04,'#9d6540');
    for(let j=-2;j<=2;j++)tube(x+j*.115,1.39,1.725,.029,.066,j===0?gold:dark,true);
    const meter=kit.box(x,.47,1.673,.38,.023,.015,cyan,live);
    meters.push(meter);
  }
  const pointer=kit.box(stage.position.z-ampKnob.z,1.39,1.761,.005,.041,.005,dark,live);
  box(0,3.32,.49,4.62,.175,.85,dark);
  box(0,3.286,.925,4.54,.046,.026,pink);
  for(let j=-3;j<=3;j++){
    tube(j*.58,3.15,.79,.109,.186,dark);
    tube(j*.58,3.05,.79,.091,.021,j%2?litGold:cyan);
  }
  const guitarist=buildGuitarist(T);
  guitarist.root.position.set(0,.365,1.058);live.add(guitarist.root);
  const lightParent=scene || live;
  const spot=new T.PointLight('#ffb47a',0,3.9,2);
  const rim=new T.PointLight('#fa267d',0,3.5,2);
  if (scene) {
    spot.position.set(11.48+2.16,2.82,20.24+.45);
    rim.position.set(11.48+.54,2.32,20.24-1.09);
  } else {
    spot.position.set(-.45,2.82,2.16);
    rim.position.set(1.09,2.32,.54);
  }
  lightParent.add(spot,rim);
  // The static stage joins the saloon's instance batch. Mount the moving
  // rig afterwards so its joints and the guitar remain independently posed.
  let elapsed=0,dialAngle=-.66,lit=false;
  function setLit(on) {
    lit=on;
    spot.intensity=on ? 3.3 : 0;
    if (!on) rim.intensity=0;
  }
  function update(dt,reduced,songTime) {
    if(!live.parent)stage.add(live);
    elapsed=songTime ?? elapsed+dt;
    guitarist.play(elapsed,reduced);
    const pulse=reduced ? 0 : Math.sin(elapsed*tau*1.6);
    rim.intensity=lit ? 2.8+.55*pulse : 0;
    for(const meter of meters)meter.scale.x=.31+.13*pulse;
    pointer.rotation.z+=(dialAngle-pointer.rotation.z)*(reduced ? 1 : 1-Math.exp(-dt*14));
  }
  return {update,setLit,turnDial(){dialAngle=-dialAngle;}};
}
