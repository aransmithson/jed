import {paintWheel} from './casino-art.js?v=physical';
import {spinLayout,wheelOrder,pocketColour,outsideBets} from './casino-rules.js?v=signal';
import {text,circle,white,cyan,pink,gold,netLabel,count} from './table-art.js?v=physical';
import {boardCells,wheelMotion,clamp,smooth} from './table-space.js';
import {dealerMotion} from './dealer.js';

const tau=Math.PI*2;
const colours={red:'#ab1746',black:'#0b1022',green:'#047254'};

export function buildWheel(T,root,kit) {
  const wheel=new T.Group(),rotor=new T.Group();
  wheel.name='Roulette bowl';rotor.name='Numbered rotor';root.add(wheel);wheel.add(rotor);
  kit.drum(wheel,0,.044,0,.583,.088,'#15132d');
  kit.ring(wheel,0,.054,0,.58,.008,kit.light(pink));
  kit.ring(wheel,0,.093,0,.56,.019,'#547381');
  kit.ring(wheel,0,.11,0,.542,.005,kit.light(cyan));
  kit.drum(rotor,0,.086,0,.54,.03,'#322544');
  kit.flat(rotor,0,.103,0,1.115,1.115,kit.art('pockets',1024,1024,paintWheel),true);
  kit.ring(rotor,0,.11,0,.402,.006,'#c09564');
  kit.ring(rotor,0,.11,0,.316,.009,'#af854c');
  // 37 raised metal frets separate the pockets; all share one draw call.
  const frets=new T.InstancedMesh(new T.BoxGeometry(.006,.021,.088),kit.light('#b8a484'),37);
  const pose=new T.Object3D();
  for(let i=0;i<37;i++){
    const a=tau*(i+.5)/37;
    pose.position.set(Math.sin(a)*.359,.112,-Math.cos(a)*.359);
    pose.rotation.y=-a;pose.updateMatrix();frets.setMatrixAt(i,pose.matrix);
  }
  rotor.add(frets);
  kit.drum(rotor,0,.122,0,.12,.038,'#22294a');
  kit.ring(rotor,0,.134,0,.118,.007,kit.light(cyan));
  kit.mesh(rotor,new T.CylinderGeometry(.038,.099,.075,40),'#91684d',0,.169,0);
  kit.drum(rotor,0,.225,0,.029,.098,'#dab988');
  for(let j=0;j<4;j++){
    const a=j*tau/4;
    kit.box(rotor,Math.sin(a)*.081,.239,Math.cos(a)*.081,.014,.017,.161,'#b67c47').rotation.y=a;
    kit.ball(rotor,Math.sin(a)*.16,.239,Math.cos(a)*.16,.021,kit.light(gold));
  }
  kit.ball(rotor,0,.273,0,.04,'#eab877');
  const ball=kit.ball(wheel,0,.14,-.48,.027,kit.light('#fffae4'));
  ball.name='Ivory ball';ball.visible=false;
  const pointer=kit.mesh(wheel,new T.ConeGeometry(.032,.097,3),kit.light(gold),0,.147,.54);
  pointer.rotation.x=-Math.PI/2;
  // WebGL allocates immutable storage on first upload. A phone rotation
  // changes the layout, never the image dimensions of the live cloth.
  const cloth=kit.texture(1536,1024,()=>{}),c=cloth.map.image.getContext('2d');
  const textile=kit.art('roulette-cloth',1536,768,c=>{
    const g=c.createRadialGradient(767,320,10,767,355,890);
    g.addColorStop(0,'#15545d');g.addColorStop(1,'#082332');
    c.fillStyle=g;c.fillRect(0,0,1536,768);
    for(let i=0;i<768;i+=3){c.fillStyle='#4feeea0b';c.fillRect(0,i,1536,1);}
    c.strokeStyle='#548e95';c.lineWidth=3;
    for(const k of [8,15])c.strokeRect(k,k,1536-k*2,768-k*2);
    for(const s of [-1,1]){
      circle(c,768+s*485,320,159,null,'#386970',2);
      text(c,'7',768+s*485,320,197,'#25606a');
    }
  });
  kit.flat(root,0,.001,0,3.195,1.45,textile);
  const print=kit.flat(root,0,.007,0,1,1,cloth);
  const markers=new T.Group();root.add(markers);
  const drops=[],history=[];
  let compact,cells,result,spinning,angle=0,selected=1,active=false;
  const total=()=>drops.reduce((sum,d)=>sum+d.stake,0);
  const left=()=>wallet.chips-(result?0:total());
  let wallet,save,sound,refresh,reduced;
  function reset(){result=null;drops.length=history.length=0;ball.visible=false;}
  function undo(){
    const move=history.pop();
    if(move)for(const d of move.moved)d.bet=move.origin;
    else drops.pop();
  }
  function place(bet,stake,origin) {
    if(spinning || origin===bet)return;
    if(origin!==undefined){
      const moved=drops.filter(d=>d.bet===origin);
      if(!moved.length || result)return;
      history.push({moved,origin});
      for(const d of moved)d.bet=bet;
      sound('card');refresh();return;
    }
    if(stake>left())return;
    if(result)reset();
    history.push(null);
    drops.push({bet,stake});selected=stake;
    if(left() && selected>left())selected=1;
    sound('card');refresh();
  }
  function spin() {
    if(spinning || result)return;
    const outcome=spinLayout(wallet,drops);
    if(!outcome)return;
    spinning={outcome,start:performance.now()/1000,duration:reduced.matches?0:3.8,angle};
    save();sound('spin');refresh();
  }
  function layout(portrait) {
    compact=portrait;
    wheel.scale.setScalar(compact?.46:1);
    wheel.position.set(compact?0:-.935,0,compact?-.465:-.073);
    cells=boardCells(compact);
    const dx=compact?.81:1.82,dz=compact?.63:.934;
    print.scale.set(dx,dz,1);
    print.position.set(compact?0:.612,.007,compact?.135:-.059);
    paint();
  }
  function paint() {
    const {width,height}=c.canvas;
    const sx=width/print.scale.x,sz=height/print.scale.y;
    const sums=new Map();
    for(const d of drops)sums.set(d.bet,(sums.get(d.bet)||0)+d.stake);
    markers.clear();
    c.fillStyle='#0b2d38';c.fillRect(0,0,width,height);
    for(const cell of cells){
      const {bet,x,z,w,d}=cell;
      const u=width/2+(x-print.position.x)*sx,v=height/2+(z-print.position.z)*sz;
      const colour=typeof bet==='number'?pocketColour(bet):bet;
      const win=result?.pocket===bet;
      cell.amount=sums.get(bet);
      c.fillStyle=win?gold:colours[colour]||'#0c4858';
      c.fillRect(u-w*sx/2+2,v-d*sz/2+2,w*sx-4,d*sz-4);
      c.lineWidth=cell.amount?6:2;c.strokeStyle=cell.amount?cyan:'#82c2c9';
      c.strokeRect(u-w*sx/2+2,v-d*sz/2+2,w*sx-4,d*sz-4);
      text(c,String(outsideBets[bet]??bet).toUpperCase(),u,v-(cell.amount?d*sz*.12:0),
        (compact?84:89),win?'#131329':'#c2d4d9',w*sx*.84,'body');
      if(cell.amount){
        const stack=kit.token(markers,cell.amount,Math.min(4,Math.ceil(cell.amount/2)));
        stack.position.set(x+w*.236,.009,z+d*.265);
        stack.scale.setScalar(compact?.48:.83);
      }
    }
    cloth.map.needsUpdate=true;
  }
  function update(now,portrait,lowMotion) {
    if(compact!==(active&&portrait))layout(active&&portrait);
    if(spinning){
      const p=spinning.duration?clamp((now-spinning.start)/spinning.duration):1;
      const q=wheelMotion(clamp((p-.125)/.875),spinning.outcome.pocket,spinning.angle);
      angle=q.rotor;ball.visible=true;
      ball.position.set(Math.sin(q.ball)*q.radius,.135+q.lift,-Math.cos(q.ball)*q.radius);
      const cue=p<.3?{kind:'spin',progress:p/.3}:null;
      if(p<.125){
        const r=dealerMotion(cue,0).right;
        const t=smooth((p-.065)/.06);
        const held=new T.Vector3(r.x-.008,r.y-1.059,r.z-.95).sub(wheel.position).divideScalar(wheel.scale.x);
        ball.position.lerp(held,1-t);
        ball.position.y+=.057*Math.sin(t*Math.PI);
      }
      if(p===1){result=spinning.outcome;spinning=null;angle%=tau;refresh();}
      rotor.rotation.y=angle;
      return cue;
    }
    if(!active && !lowMotion)angle=now*.22%tau;
    rotor.rotation.y=angle;
    if(result && !reduced.matches){
      const progress=clamp((now-result.ended)/.85);
      if(progress<1)return {kind:result.net>=0?'pay':'collect',progress};
    }
    return null;
  }
  function controls(view) {
    const {register,rack,actionRow,say,buy}=view;
    if(compact!==view.compact)layout(view.compact);else paint();
    for(const {x,z,w,d,bet,amount} of cells)register('pocket-'+bet,String(outsideBets[bet]??bet),x,.008,z,w,d,()=>place(bet,selected),
      {bet,amount,draggable:!!amount&&!result,drop:(n,from)=>place(bet,n,from),disabled:!!spinning || (!left()&&!drops.length)});
    const amount=total(),short=result&&wallet.chips<amount;
    const offer=!spinning && wallet.notes>0 && (!wallet.chips || short);
    if(result && !result.ended)result.ended=performance.now()/1000;
    say(spinning?'No more bets · '+count(amount):result ?
      result.pocket+' '+pocketColour(result.pocket)+' · '+netLabel(result.net)+' · '+(short?'Low balance':'Repeat '+count(amount)+'?'):
      !wallet.chips?(wallet.notes?'Exchange a note to play':'Get notes at the ATM by the cinema'):
      amount?'On table: '+amount+'   /   Available: '+left():'Drag a chip or tap a bet · Number 35:1 · Outside 1:1',result?.net);
    if(!spinning && left()>0 && selected>left())selected=1;
    rack(selected,n=>{selected=n;},[1,2,5,10],spinning?0:left(),true);
    const buttons=[];
    if(!result && !offer) buttons.push(['Undo',undo,null,!amount || !!spinning]);
    if(!offer || result) buttons.push(['Clear',reset,null,!amount || !!spinning]);
    if(offer) buttons.push(['1 note → 10 chips',buy,'accent']);
    else if(result)buttons.push(['Let it ride',()=>{result=null;history.length=0;ball.visible=false;},'accent',short]);
    else buttons.push(['Spin',spin,'accent',!amount || !!spinning]);
    actionRow(buttons,true);
  }
  layout(false);
  return {update,controls,get pendingReturn(){return spinning ? spinning.outcome.net+spinning.outcome.stake:0;},enter(context){
    ({wallet,save,sound,refresh,reduced}=context);active=true;selected=1;
  },exit(){reset();spinning=null;active=false;layout(false);}};
}
