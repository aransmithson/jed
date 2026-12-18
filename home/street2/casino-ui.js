import { act, deal, total, rankThree, exchangeChips, chipsPerNote, busStops, busOffer } from './casino-rules.js';
import { stations } from './casino-floor.js';
import { button, element, count, netLabel, chipButton } from './table-controls.js';
import { rouletteTable } from './roulette-table.js';

const suits={S:'♠',H:'♥',D:'♦',C:'♣'};
const suitNames={S:'spades',H:'hearts',D:'diamonds',C:'clubs'};
const faceNames={A:'Ace',K:'King',Q:'Queen',J:'Jack',T:'10'};
const help={
  cashier:'These are game chips. Arcade coins stay in your wallet.',
  blackjack:'Beat the dealer without going over 21. Blackjack pays 3:2. Dealer stands on all 17s.',
  poker:'Play matches your ante. Dealer needs queen high. Ante bonus: straight 1:1 · three of a kind 4:1 · straight flush 5:1.',
  bus:'Aces are high. Ties lose. Cash out after any correct guess. Multipliers include your stake.',
  roulette:'Number 35:1 · Outside 1:1 · Zero beats outside bets. Let it ride repeats the same stakes.'
};

function playingCard(card,index) {
  const node=element('span','playing-card');
  node.style.setProperty('--order',index);
  node.setAttribute('role','img');
  if(!card) {
    node.classList.add('face-down');
    node.setAttribute('aria-label','Face-down card');
    node.append(element('b','','7'));
    return node;
  }
  const [r,s]=card, rank=r==='T'?'10':r;
  const suit=suits[s];
  node.setAttribute('aria-label',(faceNames[r]||r)+' of '+suitNames[s]);
  if(s==='H'||s==='D') node.classList.add('scarlet');
  const corner=element('b','pip',rank);
  corner.append(element('small','',suit));
  const centre=element('span','card-emblem',suit);
  if ('JQK'.includes(r)) centre.classList.add('court');
  node.append(corner,centre,corner.cloneNode(true));
  return node;
}

export function casinoTables(dialog,wallet,save,sound,onLeave) {
  const find=s=>dialog.querySelector(s);
  const play=find('.table-play'), controls=find('.table-controls'), status=find('.table-result');
  let game,hand,stake,confirming,closeRoulette;

  function balance() {
    find('.note-count').textContent=count(wallet.notes,'note');
    find('.chip-count').textContent=count(wallet.chips,'chip');
  }
  function message(text,net=0) {
    status.textContent=text;
    status.dataset.tone=net>0?'win':net<0?'loss':'neutral';
  }
  function stop() {
    closeRoulette?.();closeRoulette=null;
    dialog.close();
    play.replaceChildren();controls.replaceChildren();
  }
  function leave() {
    if(hand && !hand.result) {
      if (confirming) {confirming=false;drawHand();return;}
      confirming=true;
      const bus=game==='bus', poker=game==='poker';
      const action=bus ? 'cash' : poker ? 'fold':'stand';
      const exit=bus ? (hand.player.length ? 'Cash out & leave':'Cancel & leave') : poker?'Fold & leave':'Stand & leave';
      message(bus ? 'Leaving returns '+count(busOffer(hand),'chip')+' to your wallet.' :
        poker?'Folding gives up the ante.':'Standing lets the dealer finish.');
      controls.replaceChildren(
        button(exit,()=>{
          act(wallet,hand,action);saveHand();leave();
        }),
        button('Keep playing',()=>{confirming=false;drawHand();},'gold-action')
      );
      controls.lastChild.focus({preventScroll:true});
      return;
    }
    stop();onLeave();
  }
  find('.leave-table').addEventListener('click',leave);
  dialog.addEventListener('cancel',event=>{event.preventDefault();leave();});

  function exchange(action) {
    if(!exchangeChips(wallet,action)) return;
    save();balance();sound('chips');
    drawCashier(action==='buy'?'One note exchanged for '+chipsPerNote+' chips.':chipsPerNote+' chips exchanged for one note.');
  }
  function drawCashier(feedback) {
    const note=element('div','house-note');
    note.append(element('small','','NEON QUAY'),element('b','','1'),element('small','','J E D I N'));
    const rack=element('div','chip-rack');
    for(let i=0;i<chipsPerNote;i++) {
      const chip=element('i','tender','7');
      chip.style.setProperty('--order',i);
      rack.append(chip);
    }
    const currency=element('div','cash-art');
    currency.setAttribute('aria-hidden','true');
    currency.append(note,element('span','swap-sign','⇄'),rack);
    play.replaceChildren(currency,element('strong','exchange-rate','1 note = '+chipsPerNote+' chips'));
    message(!wallet.notes ? 'Need notes? Use the ATM between the arcade and cinema.' : feedback || 'Buy chips or exchange them back for notes.');
    controls.replaceChildren(
      button('Cash in '+chipsPerNote+' chips',()=>exchange('cash'),'',wallet.chips<chipsPerNote),
      button('Buy '+chipsPerNote+' chips',()=>exchange('buy'),'gold-action',!wallet.notes)
    );
  }

  function wagerControls() {
    const blackjack=game==='blackjack', poker=game==='poker';
    const values=blackjack ? [2,4,6,10]:[1,2,5,10];
    const canPay=n=>wallet.chips>=n*(poker?2:1);
    if(!canPay(stake)) stake=values[0];
    const rack=element('div','bet-rack');
    rack.setAttribute('role','group');rack.setAttribute('aria-label',poker?'Ante':'Stake');
    rack.append(element('span','',poker?'Ante':'Bet'));
    for(const n of values) {
      const b=chipButton(n,()=>{
        stake=n;wagerControls();
        controls.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      });
      b.disabled=!canPay(n);
      b.setAttribute('aria-pressed',String(stake===n));rack.append(b);
    }
    const ready=canPay(stake);
    const start=button(game==='bus'?'Start ride':'Deal',startHand,'gold-action',!ready);
    controls.replaceChildren(rack,start);
    if(!ready) {
      const hint='You need '+count(values[0]*(poker?2:1),'chip')+' to play. Visit the cashier by the entrance.';
      if(hand?.result) {
        const tip=element('span','low-chips',hint);
        status.append(tip);
      } else message(hint);
    }
  }
  function saveHand() {
    if (hand.result) delete wallet.hand;
    else wallet.hand=hand;
    save();balance();
  }
  function startHand() {
    const next=deal(wallet,game,stake);
    if(!next) return;
    hand=next;saveHand();sound('deal');drawHand();
  }
  function choose(action) {
    if(!act(wallet,hand,action)) return;
    saveHand();sound(action==='fold'?'card':'deal');drawHand();
  }
  function drawBus() {
    const cards=hand?.player ?? [], current=cards.length;
    const line=element('div','bus-line');
    for (const [i,stop] of busStops.entries()) {
      const active=hand && !hand.result && current===i;
      const state=active ? 'next' : cards[i] ? 'past' : '';
      const slot=element('div','bus-stop '+state);
      const card=playingCard(cards[i],i);
      slot.append(element('span','stop-name',stop.label),card,element('b','stop-pay',stop.multiplier+'×'));
      line.append(slot);
    }
    const banner=element('div','bus-banner');
    banner.append(element('span','bus-route','07'),element('span','',hand && !hand.result ?
      'Stop '+(current+1)+' of 4  ·  '+count(hand.stake,'chip')+' staked' : 'Neon Quay  /  Night Line'));
    play.replaceChildren(banner,line);
    if (!hand || hand.result) {
      if (hand) message(hand.result.summary+' · '+netLabel(hand.result.net),hand.result.net);
      else message('Guess the next card at each stop, or cash out along the way.');
      wagerControls();
      return;
    }
    const questions=['Red or black?', 'Higher or lower than the first card?',
      'Inside or outside the first two ranks?', 'Which suit comes next?'];
    message(questions[current]+' · For '+count(stake*busStops[current].multiplier,'chip'));
    controls.replaceChildren();
    for (const choice of busStops[current].choices) {
      const name=suits[choice] ? suitNames[choice] : choice;
      const text=name[0].toUpperCase()+name.slice(1);
      const option=button(text,()=>choose(choice),'bus-choice');
      option.dataset.call=choice;
      if(suits[choice]) {
        const suit=element('span','',suits[choice]);
        suit.setAttribute('aria-hidden','true');option.prepend(suit);
      }
      controls.append(option);
    }
    if(current) controls.append(button('Cash out · '+count(busOffer(hand),'chip'),()=>choose('cash'),'gold-action'));
  }

  function drawHand() {
    if(game==='bus') return drawBus();
    const poker=game==='poker';
    play.replaceChildren();
    if(!hand) {
      const fan=element('div','card-fan');
      fan.setAttribute('aria-hidden','true');
      for(let i=0;i<3;i++) fan.append(playingCard(null,i));
      play.append(fan,element('strong','table-motto',poker?'Pair · Flush · Straight':'Blackjack pays 3 to 2'));
      message(poker?'Choose an ante. Keep the same amount for Play.':'Choose a bet and deal your hand.');
    } else {
      for(const who of ['dealer','player']) {
        const row=element('section','card-row');
        const cards=hand[who], hide=who==='dealer' && !hand.result;
        const value=hide ? '' : poker ? rankThree(cards).name : total(cards);
        const title=element('div','hand-name',who==='player'?'You':'Dealer');
        title.append(element('b','',value));
        const line=element('div','hand-cards');
        line.style.setProperty('--cards',cards.length);
        cards.forEach((card,i)=>line.append(playingCard(hide && (poker || i>0) ? null : card,i)));
        row.append(title,line);play.append(row);
      }
      if(hand.result) message(hand.result.summary+' · '+netLabel(hand.result.net),hand.result.net);
      else {
        message(poker?'Ante '+stake+' · Match your ante to play, or fold.':'Bet '+stake+' · Take another card or stand.');
        controls.replaceChildren(
          button(poker?'Fold':'Stand',()=>choose(poker?'fold':'stand')),
          button(poker?'Play · '+count(stake,'chip'):'Hit',()=>choose(poker?'play':'hit'),'gold-action')
        );
        return;
      }
    }
    wagerControls();
  }

  function open(station) {
    game=station.id;hand=wallet.hand ?? null;confirming=false;
    stake=hand?.stake ?? (game==='blackjack'?2:1);
    dialog.dataset.game=game;
    find('#table-title').textContent=station.title;
    find('.house-rules').textContent=help[game];
    find('.leave-table').setAttribute('aria-label',game==='cashier'?'Leave cashier':'Leave table');
    balance();
    if(game==='cashier') drawCashier();
    else if(game==='roulette') closeRoulette=rouletteTable(dialog,wallet,{save,sound,balance,message});
    else drawHand();
    dialog.showModal();
    dialog.scrollTop=0;
  }
  function restore() {
    if (dialog.open) {stop();if (!wallet.hand) onLeave();}
    if (!wallet.hand) return;
    open(stations.find(s=>s.id===wallet.hand.game));
    message('Hand resumed · '+status.textContent);
  }
  return {open,restore,get active(){return dialog.open;}};
}
