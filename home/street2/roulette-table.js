import {paintWheel} from './casino-art.js?v=signal';
import {spinLayout,wheelOrder,pocketColour,outsideBets} from './casino-rules.js?v=signal';
import {text,chip,white,cyan,netLabel,count,limit} from './table-art.js';

const tau=2*Math.PI;
const colours={red:'#ac1a4c',black:'#0a1125',green:'#09644e'};
export function rouletteTable(wallet,save,sound,refresh,reduced) {
  const wheel=document.createElement('canvas');
  wheel.width=wheel.height=960;paintWheel(wheel.getContext('2d'));
  const drops=[];
  let result,spinning,angle=0,selected=1;
  const total=()=>drops.reduce((sum,d)=>sum+d.stake,0);
  const left=()=>wallet.chips-(result?0:total());
  function reset(){result=null;drops.length=0;}
  function place(bet,stake) {
    if(spinning || stake>left())return;
    if(result)reset();
    drops.push({bet,stake});selected=stake;
    if(left() && selected>left())selected=1;
    sound('card');refresh();
  }
  function spin() {
    if(spinning || result)return;
    const outcome=spinLayout(wallet,drops);
    if(!outcome)return;
    const target=-tau*wheelOrder.indexOf(outcome.pocket)/37;
    spinning={outcome,start:performance.now(),duration:reduced.matches?0:2850,delta:3*tau+(target-angle+tau)%tau};
    // Settle immediately; animation can never award or refund a wager.
    save();sound('spin');refresh();
  }
  function drawWheel(c,x,y,r,time) {
    let turn=angle,ballAngle=0,radius=.62;
    if(spinning) {
      const p=spinning.duration?limit((time-spinning.start)/spinning.duration,0,1):1;
      turn+=spinning.delta*(1-(1-p)**3);
      ballAngle=4*tau*(1-p)**2;
      radius+=.29*(1-p**3)+.013*Math.sin(60*p)*(1-p);
      if(p===1) {result=spinning.outcome;angle=-tau*wheelOrder.indexOf(result.pocket)/37;spinning=null;refresh();}
    }
    c.save();c.translate(x,y);c.scale(1,.92);
    c.shadowColor='#020821';c.shadowBlur=20;c.shadowOffsetY=10;
    c.beginPath();c.arc(0,3,r,0,tau);c.fillStyle='#071729';c.fill();c.shadowBlur=c.shadowOffsetY=0;
    c.save();c.rotate(turn);c.drawImage(wheel,-r,-r,2*r,2*r);c.restore();
    if(result || spinning) {
      c.beginPath();c.arc(r*radius*Math.sin(ballAngle),-r*radius*Math.cos(ballAngle),Math.max(4,r*.044),0,tau);
      c.shadowColor=white;c.shadowBlur=9;c.fillStyle='white';c.fill();
    }
    c.restore();
  }
  function draw(view,time) {
    const {c,w,top,bottom,compact,hit,controls,rack,actionRow,say,buy}=view;
    const height=bottom-top;
    const stacks=new Map();
    for(const d of drops)stacks.set(d.bet,(stacks.get(d.bet)||0)+d.stake);
    let boardX,boardY,bw,bh,cols,rows;
    if(compact) {
      const wheelH=limit(height*.34,80,235);
      drawWheel(c,w/2,top+wheelH*.49,wheelH*.51,time);
      boardX=w*.04;boardY=top+wheelH+6;bw=w*.92;bh=bottom-boardY;cols=6;rows=9;
    } else {
      const rw=Math.min(w*.34,height*1.06);
      drawWheel(c,rw*.53+w*.018,top+height*.5,rw*.47,time);
      boardX=rw*1.06+w*.05;bw=w*.965-boardX;bh=Math.min(height,bw*.39);boardY=top+(height-bh)/2;
      cols=13;rows=4;
    }
    const sw=bw/cols,sh=bh/rows;
    function spot(value,x,y,width=sw,height=sh) {
      const sum=stacks.get(value),win=result?.pocket===value,over=controls.drag?.over===value;
      const colour=typeof value==='number'?pocketColour(value):value;
      const label=String(outsideBets[value]??value);
      c.fillStyle=win?'#ffda7b':over?'#317e85':colours[colour]||'#0c4858';
      c.fillRect(x+1,y+1,width-2,height-2);
      c.lineWidth=over||sum?2.5:1;c.strokeStyle=over||sum?cyan:'#9ddfea99';c.strokeRect(x+1,y+1,width-2,height-2);
      text(c,label.toUpperCase(),x+width*.5,y+height*.5-(sum?3:0),limit(Math.min(sh,sw)*.5,14,29),win?'#091127':white,width-6);
      if(sum)chip(c,x+width*.76,y+height*.76,limit(Math.min(width,height)*.26,9,21),sum,false,2);
      hit('pocket-'+value,label,x,y,width,height,()=>place(value,selected),{bet:value,amount:sum,drop:n=>place(value,n),disabled:!!spinning || !left()});
    }
    spot(0,boardX,boardY,compact ? bw : sw,compact ? sh : sh*3);
    for(let i=0;i<36;i++){
      const col=compact ? i%6:Math.floor(i/3)+1,row=compact ? 1+Math.floor(i/6):2-i%3;
      spot(i+1,boardX+col*sw,boardY+row*sh);
    }
    const n=compact?3:6;
    Object.keys(outsideBets).forEach((bet,i)=>spot(bet,boardX+i%n*bw/n,boardY+(rows-(compact?2:1)+Math.floor(i/n))*sh,bw/n));
    const amount=total(),short=result && wallet.chips<amount;
    const offer=!spinning && (!wallet.chips || short) && wallet.notes>0;
    const message=spinning?'No more bets  /  '+count(amount):result ?
      result.pocket+' '+pocketColour(result.pocket)+'  /  '+netLabel(result.net)+'  /  '+(short?'Low balance':'Repeat '+count(amount)+'?') :
      !wallet.chips ? (wallet.notes?'Exchange a note to play':'Get notes at the ATM by the cinema') :
      amount?'On table  '+amount+'    /    Available  '+left()+'    /    '+count(stacks.size).replace(/chip/,'spot'):
      'Drag chips or tap a bet   /   Number 35:1   ·   Outside 1:1';
    say(message,result?.net);
    if(!spinning && left()>0 && selected>left())selected=1;
    rack(selected,n=>{selected=n;refresh();},[1,2,5,10],spinning?0:left(),true);
    const buttons=[];
    if(!result && !offer) buttons.push(['Undo',()=>drops.pop(),null,!amount || !!spinning]);
    if(!offer || result) buttons.push(['Clear',reset,null,!amount || !!spinning]);
    if(offer) buttons.push(['1 note → 10 chips',buy,'accent']);
    else if(result)buttons.push(['Let it ride',()=>{result=null;},'accent',short]);
    else buttons.push(['Spin',spin,'accent',!amount || !!spinning]);
    actionRow(buttons,true);
    return !!spinning;
  }
  return {draw};
}
