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
  mesh.position.set(-.112,.157,.285);mesh.rotation.z=.22;
  return mesh;
}

function buildSinger(T) {
  const cast=workshop(T), body=cast(), face=cast(), trousers=cast();
  const skin='#bd7452', hair='#401e29', jacket='#bc284f', denim='#212340', turquoise='#2de7ce';
  const root=new T.Group();root.name='Copper Spur · house singer';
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
  body.rings(jacket,[[-.05,.207,.137],[.10,.156,.115],[.26,.18,.13],[.39,.206,.127],[.447,.216,.104],[.495,.082,.069]]);
  body.rings(dark,[[-.029,.211,.138],[.031,.192,.133]]);
  body.rings(skin,[[.43,.067,.066],[.61,.060,.063]]);
  body.block(cream,0,.292,.126,.068,.278,.015);
  body.oval(turquoise,0,.423,.132,.026,.039,.011);
  for(const s of [-1,1]){
    body.cord(gold,[[s*.2,.424,.057],[s*.139,.389,.111],[s*.095,.4,.123],[s*.033,.35,.137]],.009);
    body.cord(cream,[[s*.178,.456,.06],[s*.114,.431,.103],[s*.045,.467,.09]],.007);
    for(let j=0;j<6;j++)body.block(gold,s*(.076+j*.021),.345,.12-j*.005,.006,.069+.026*(j%2),.008);
    body.oval(hair,s*.12,.5,-.069,.063,.184,.084,s*.22);
  }
  body.cord('#71321e',[[.174,.442,-.048],[.161,.451,.07],[.071,.31,.182],[-.202,.176,.23]],.025);
  const torso=body.finish('Rose fringe and bolo tie');
  torso.position.y=.935;root.add(torso);
  const guitar=sixString(T,cast);torso.add(guitar);
  face.oval(hair,0,.014,-.037,.143,.181,.129);
  face.oval(skin,0,-.003,.024,.112,.143,.109);
  face.oval('#d78c68',0,-.017,.128,.019,.022,.017);
  const eyes=cast();
  for(const s of [-1,1]){
    face.oval(hair,s*.1,.049,.021,.029,.125,.088,s*.21);
    face.oval(gold,s*.126,-.058,.057,.016,.038,.013);
    face.oval(turquoise,s*.126,-.079,.064,.012,.022,.014);
    face.oval(hair,s*.045,.045,.123,.031,.006,.006,s*.11);
    eyes.oval(cream,s*.046,0,.123,.024,.012,.008);
    eyes.oval('#2d1525',s*.046,0,.13,.012,.012,.005);
    eyes.oval('#fffaf1',s*.042,.004,.135,.003,.003,.002);
    eyes.oval(dark,s*.048,.011,.125,.027,.004,.005,s*.08);
  }
  const brim=(y,rx,rz,cz,a)=>[rx*Math.sin(a),y+.076*Math.sin(a)**6-.014*Math.cos(a)**4,rz*Math.cos(a)+cz];
  face.rings(cream,[[.10,.098,.117],[.087,.229,.219],[.094,.251,.224],[.108,.247,.22],[.12,.108,.116]],brim,60);
  face.rings('#de9854',[[.098,.132,.142],[.183,.129,.126],[.238,.106,.112],[.255,.093,.093],[.228,.001,.001]]);
  face.rings(dark,[[.122,.134,.145],[.154,.134,.14]]);
  face.rings(turquoise,[[.127,.135,.146],[.137,.135,.144]]);
  face.oval(gold,0,.137,.146,.029,.022,.006);
  const head=face.finish('Ivory Stetson and turquoise earrings');
  head.position.set(0,.635,.046);torso.add(head);
  const gaze=eyes.finish('Lashes');head.add(gaze);gaze.position.y=.014;
  const lips=cast();lips.oval('#931936',0,0,0,.037,.017,.006);
  lips.oval('#321328',0,-.001,.004,.029,.011,.005);
  lips.oval(cream,0,.007,.008,.022,.003,.002);
  const mouth=lips.finish('Vocals');head.add(mouth);mouth.position.set(0,-.059,.126);

  // Solve elbows against the two points on the instrument, not against
  // the stage: both wrists stay planted while the singer rocks and sways.
  function arm(side) {
    const sleeve=cast(),forearm=cast(),hand=cast();
    sleeve.rings(jacket,[[-.307,.059,.063],[-.23,.067,.068],[-.043,.081,.083],[.018,.078,.08],[.061,.04,.04]]);
    sleeve.rings(gold,[[-.30,.062,.066],[-.276,.065,.068]]);
    forearm.rings(skin,[[-.27,.036,.039],[-.119,.049,.051],[0,.059,.061],[.037,.047,.046]]);
    forearm.rings('#232137',[[-.234,.041,.045],[-.189,.046,.048]]);
    forearm.rings(turquoise,[[-.217,.046,.047],[-.209,.046,.048]]);
    hand.oval(skin,0,0,0,.046,.047,.029);
    for(let j=0;j<4;j++)hand.oval('#d18964',(j-1.5)*.019,side===1?.033:-.031,.013,.011,.036,.014,-.2);
    hand.oval(skin,-side*.037,.003,.011,.014,.035,.016,.56);
    const upper=sleeve.finish('Embroidered sleeve'),lower=forearm.finish('Wrist cuff'),palm=hand.finish(side===1?'Fret hand':'Strum hand');
    torso.add(upper,lower,palm);
    const shoulder=new T.Vector3(side*.21,.417,0),wrist=new T.Vector3(),elbow=new T.Vector3();
    const down=new T.Vector3(0,-1,0),axis=new T.Vector3(),delta=new T.Vector3();
    function span(mesh,a,b,length) {
      mesh.position.copy(a);delta.subVectors(b,a);mesh.scale.y=delta.length()/length;
      mesh.quaternion.setFromUnitVectors(down,delta.normalize());
    }
    return (x,y,z,tilt)=>{
      wrist.set(x,y,z).applyQuaternion(guitar.quaternion).add(guitar.position);
      axis.subVectors(wrist,shoulder);
      const d=axis.length();axis.normalize();
      const along=(.307**2-.27**2+d*d)/(2*d);
      elbow.set(side*.92,-1,-.23);
      elbow.addScaledVector(axis,-elbow.dot(axis)).normalize()
        .multiplyScalar(Math.sqrt(Math.max(0,.307**2-along**2))).add(shoulder).addScaledVector(axis,along);
      span(upper,shoulder,elbow,.307);span(lower,elbow,wrist,.27);
      palm.position.copy(wrist);palm.rotation.z=tilt;
    };
  }
  const strum=arm(-1),fret=arm(1);
  const chords=[.529,.46,.576,.493,.525,.574,.436,.495];
  function sing(seconds,reduced){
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
    mouth.scale.y=.24+(beat%8<6.95?Math.abs(Math.sin(phase*.83)+.38*Math.sin(phase*1.32)):0);
    guitar.rotation.z=.225+.027*Math.sin(phase/2)*amount;
    const stroke=Math.sin(phase-.45)+.23*Math.sin(phase*2);
    strum(.03+stroke*.022,.02-stroke*.088,.058,-.68+.23*stroke);
    fret(finger,-.037,.035,.19);
  }
  return {root,sing};
}

export function buildStage(T,hall,kit,obstacle) {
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
  // Vintage pill microphone, weighted stand and a cable to the side cabinet.
  const hardware=workshop(T)();
  hardware.cord('#282236',[[.29,.39,1.50],[.29,1.54,1.5],[.21,1.68,1.45],[.078,1.815,1.32]],.014);
  hardware.cord('#171424',[[.3,.38,1.5],[.59,.38,1.68],[1.11,.38,1.56],[1.35,.39,1.17]],.012);
  hardware.oval('#ded1ae',.078,1.832,1.32,.039,.057,.038);
  for(let i=-2;i<=2;i++)hardware.block(dark,.078,1.832+i*.014,1.353,.058,.006,.013);
  stage.add(hardware.finish('Stage microphone'));
  tube(.29,.378,1.5,.146,.025,dark);
  const singer=buildSinger(T);
  singer.root.position.set(0,.365,1.058);live.add(singer.root);
  const spot=new T.PointLight('#ffb47a',3.3,3.9,2);
  spot.position.set(-.45,2.82,2.16);live.add(spot);
  const rim=new T.PointLight('#fa267d',2.8,3.5,2);
  rim.position.set(1.09,2.32,.54);live.add(rim);
  // The static stage joins the saloon's instance batch. Mount the moving
  // rig afterwards so its joints and the guitar remain independently posed.
  let elapsed=0,dialAngle=-.66;
  function update(dt,reduced,songTime) {
    if(!live.parent)stage.add(live);
    elapsed=songTime ?? elapsed+dt;
    singer.sing(elapsed,reduced);
    const pulse=reduced ? 0 : Math.sin(elapsed*tau*1.6);
    rim.intensity=2.8+.55*pulse;
    for(const meter of meters)meter.scale.x=.31+.13*pulse;
    pointer.rotation.z+=(dialAngle-pointer.rotation.z)*(reduced ? 1 : 1-Math.exp(-dt*14));
  }
  return {update,turnDial(){dialAngle=-dialAngle;}};
}
