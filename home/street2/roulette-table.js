import { paintWheel } from './casino-art.js';
import { spinLayout, wheelOrder, pocketColour, outsideBets, exchangeChips, chipsPerNote } from './casino-rules.js';
import { element, button, chipButton, count, netLabel } from './table-controls.js';

// Keep individual drops in order for Undo, but show one stack per betting spot.
// Only a spin changes the wallet. The last layout is a receipt, not another bet.
export function rouletteTable(dialog,wallet,{save,sound,balance,message}) {
  const play=dialog.querySelector('.table-play'), controls=dialog.querySelector('.table-controls');
  const rotor=element('div','rotor'), wheel=element('canvas'), ball=element('div','ivory');
  wheel.width=wheel.height=960;
  paintWheel(wheel.getContext('2d'));
  ball.hidden=true;
  rotor.append(wheel,ball);
  const board=element('div','bet-layout'), pockets=element('div','pockets'), outside=element('div','outside-bets');
  const cells=new Map();
  const rack=element('div','bet-rack'), actions=element('div','wheel-actions');
  let selected=1, angle=0, spinning=null, result=null, drag=null;
  const drops=[];
  const total=()=>drops.reduce((sum,chip)=>sum+chip.stake,0);
  const remaining=()=>wallet.chips-(result ? 0 : total());
  const undo=button('Undo',()=>{drops.pop();update();});
  const clear=button('Clear',()=>{reset();update();});
  const spin=button('Spin',roll,'gold-action');
  const ride=button('Let it ride',()=>{
    if (!result || total()>wallet.chips) return;
    result=null;
    update();
  },'gold-action');
  const buy=button('1 note → '+chipsPerNote+' chips',()=>{
    if (!exchangeChips(wallet,'buy')) return;
    save();balance();sound('chips');update();
  },'gold-action');

  function reset() {
    result=null;
    drops.length=0;
    board.querySelector('.winner')?.classList.remove('winner');
  }

  function place(bet,stake) {
    if (spinning || !cells.has(bet)) return;
    if (stake>remaining()) {
      message(wallet.chips ? 'Not enough chips left. Undo or clear a bet first.' : 'Exchange a note for chips to play.');
      return;
    }
    if (result) reset();
    drops.push({bet,stake});
    selected=stake;
    sound('card');
    update();
  }
  function spot(bet,group) {
    const label=String(outsideBets[bet] ?? bet);
    const colour=typeof bet==='number' ? pocketColour(bet) : bet;
    const cell=button(label,()=>place(bet,selected),'bet-cell '+colour);
    cell.dataset.bet=bet;
    cell.setAttribute('aria-label',label);
    cells.set(bet,cell);
    group.append(cell);
  }
  spot(0,pockets);
  for(let n=1;n<=36;n++) spot(n,pockets);
  for(const key of Object.keys(outsideBets)) spot(key,outside);
  board.append(pockets,outside);
  play.replaceChildren(rotor,board);

  // Pointer capture keeps both finger and mouse drags alive across the wheel,
  // buttons and gaps. A tap simply selects a denomination for the next tap.
  function dropTarget(event) {
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('.bet-cell');
    return board.contains(target) ? target : null;
  }
  function endDrag() {
    if (!drag) return;
    drag.ghost?.remove();
    drag.hover?.classList.remove('drop-here');
    drag=null;
  }
  function bindDrag(chip,stake) {
    chip.addEventListener('pointerdown',e=>{
      if (drag || spinning || !e.isPrimary || e.button!==0) return;
      chip.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    chip.addEventListener('pointermove',e=>{
      if (drag?.id!==e.pointerId) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) return;
        drag.ghost=element('span','tender moving-chip',stake);
        drag.ghost.dataset.value=stake;
        drag.ghost.setAttribute('aria-hidden','true');
        dialog.append(drag.ghost);
      }
      const frame=dialog.getBoundingClientRect();
      drag.ghost.style.left=e.clientX-frame.left-dialog.clientLeft+dialog.scrollLeft+'px';
      drag.ghost.style.top=e.clientY-frame.top-dialog.clientTop+dialog.scrollTop+'px';
      drag.hover?.classList.remove('drop-here');
      drag.hover=dropTarget(e);
      drag.hover?.classList.add('drop-here');
    });
    chip.addEventListener('pointerup',e=>{
      if (drag?.id!==e.pointerId) return;
      const cell=drag.ghost && dropTarget(e);
      endDrag();
      if(cell) place(isNaN(cell.dataset.bet) ? cell.dataset.bet : Number(cell.dataset.bet),stake);
    });
    chip.addEventListener('lostpointercapture',endDrag);
    chip.addEventListener('pointercancel',endDrag);
  }

  rack.setAttribute('role','group');rack.setAttribute('aria-label','Chips');
  rack.append(element('span','','Chips'));
  const chips=[1,2,5,10].map(value=>{
    const chip=chipButton(value,n=>{selected=n;update();});
    bindDrag(chip,value);
    rack.append(chip);
    return chip;
  });
  actions.append(undo,clear,spin,ride,buy);
  controls.replaceChildren(rack,actions);

  // Some phones suppress the next compatibility click after a drag. Handle
  // a tap on release, then discard only its duplicate native click. Preserve
  // keyboard/assistive activation (detail 0) and native mouse clicks.
  const taps=new AbortController();
  const capture={capture:true,signal:taps.signal};
  let touched=false;
  dialog.addEventListener('pointerdown',()=>{touched=false;},capture);
  dialog.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch' || !e.isPrimary) return;
    const b=e.target.closest('button');
    if(!b || !(controls.contains(b) || board.contains(b))) return;
    touched=true;
    if(!drag?.ghost && b.contains(document.elementFromPoint(e.clientX,e.clientY))) b.click();
  },capture);
  dialog.addEventListener('click',e=>{
    if(touched && e.detail>0) {e.preventDefault();e.stopPropagation();}
  },capture);

  function update() {
    const amount=total(),left=remaining(),locked=spinning!==null;
    board.inert=locked;
    board.classList.toggle('last-bets',!!result);
    const stacks=new Map();
    for(const {bet,stake} of drops) stacks.set(bet,(stacks.get(bet)||0)+stake);
    for(const [bet,cell] of cells) {
      const sum=stacks.get(bet);
      if(sum) {
        cell.dataset.amount=sum;
        cell.setAttribute('aria-description',(result?'Previous bet: ':'Bet: ')+count(sum,'chip'));
      } else {
        delete cell.dataset.amount;
        cell.removeAttribute('aria-description');
      }
    }
    if (!locked && left>0 && selected>left) selected=1;
    for(const chip of chips) {
      const value=Number(chip.dataset.value);
      chip.disabled=locked || value>left;
      chip.setAttribute('aria-pressed',String(selected===value));
    }
    const offer=!locked && wallet.notes>0 && (!wallet.chips || (result && wallet.chips<amount));
    undo.hidden=spin.hidden=!!result || offer;
    undo.disabled=spin.disabled=locked || !amount;
    clear.disabled=locked || !amount;
    clear.hidden=offer && !result;
    buy.hidden=!offer;
    ride.hidden=!result || offer;
    ride.disabled=wallet.chips<amount;
    rack.hidden=offer && !result;
    if (locked) message('No more bets · '+count(amount,'chip')+' in play');
    else if (result) {
      const repeat=amount>wallet.chips ? 'Not enough to repeat' : 'Ride repeats '+count(amount,'chip');
      message(result.pocket+' '+pocketColour(result.pocket)+' · '+netLabel(result.net)+' · '+repeat,result.net);
    } else if(!wallet.chips) message(offer?'Exchange a note to start betting.':'Get notes at the ATM between the arcade and cinema.');
    else if (amount) message('On table: '+amount+' · Available: '+left+' · '+count(stacks.size,'spot'));
    else message('Drag a chip onto the felt, or select a chip and tap a bet.');
  }

  function roll() {
    if (spinning || result || drag) return;
    const outcome=spinLayout(wallet,drops);
    if (!outcome) return;
    // Save exactly once before animation. Closing the table cannot cancel a
    // loss or let a timeout credit another round.
    save();sound('spin');
    board.querySelector('.winner')?.classList.remove('winner');
    const target=-360*wheelOrder.indexOf(outcome.pocket)/37;
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:2750;
    const end=angle+1080+(target-angle+360)%360;
    wheel.style.transform='rotate('+target+'deg)';
    ball.hidden=false;
    if(duration) {
      const timing={duration,easing:'cubic-bezier(.12,.52,.26,1)'};
      wheel.animate([{transform:'rotate('+angle+'deg)'},{transform:'rotate('+end+'deg)'}],timing);
      ball.animate([{transform:'rotate(0deg) scale(1.42)'},{transform:'rotate(-1440deg) scale(1)'}],timing);
    }
    angle=target;
    spinning=setTimeout(()=>{
      spinning=null;result=outcome;
      cells.get(result.pocket).classList.add('winner');
      balance();update();
    },duration);
    update();
  }
  update();
  return ()=>{taps.abort();clearTimeout(spinning);endDrag();};
}
