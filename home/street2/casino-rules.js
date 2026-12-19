import { validFlight } from './afterburn.js';
// All amounts are whole, fictional chips. Net results exclude the original stake.
export const chipsPerNote = 10;
const balance = n => Number.isSafeInteger(n) && n >= 0;
export function readBalance(saved) {
  if (!balance(saved?.notes) || !balance(saved.coins)) return {notes:3,coins:3,chips:0};
  const wallet={notes:saved.notes, coins:saved.coins, chips:balance(saved.chips) ? saved.chips : 0};
  if ([1,2,'armed',3].includes(saved.spurLatch)) wallet.spurLatch=saved.spurLatch;
  if (wallet.spurLatch && ['counter','held'].includes(saved.spurGlass)) wallet.spurGlass=saved.spurGlass;
  if(saved.bong===true)wallet.bong=true;
  if(saved.bud==='whole' || saved.bud==='ground' || (saved.bud==='packed' && wallet.bong))wallet.bud=saved.bud;
  if (pendingHand(saved.hand,wallet.chips)) wallet.hand=saved.hand;
  else if(validFlight(saved.flight)) wallet.flight=saved.flight;
  return wallet;
}

// The shoe and deducted stake are a single session snapshot. Only accept
// complete, unsettled deals, never replay the payout of a completed hand.
function pendingHand(hand,chips) {
  if (!hand || hand.result!==null || hand.stake!==hand.paid) return false;
  const {game,player,dealer,deck,stake}=hand;
  if (![player,dealer,deck].every(Array.isArray)) return false;
  const cards=[...player,...dealer,...deck];
  if (cards.length!==52 || new Set(cards).size!==52 ||
      !cards.every(c=>typeof c==='string' && /^[2-9TJQKA][SHDC]$/.test(c))) return false;
  if (game==='bus') return dealer.length===0 && player.length<4 && [1,2,5,10].includes(stake);
  if (game==='poker') return player.length===3 && dealer.length===3 && [1,2,5,10].includes(stake) && chips>=stake;
  return game==='blackjack' && [2,4,6,10].includes(stake) && player.length>=2 && dealer.length===2 &&
    total(player)<21 && total(dealer)<21;
}

export function exchangeChips(wallet, action) {
  const notes = action==='buy' ? -1 : action==='cash' ? 1 : 0;
  const chips = wallet.chips - notes*chipsPerNote;
  if (!notes || !balance(chips) || !balance(wallet.notes+notes)) return false;
  wallet.chips=chips;
  wallet.notes+=notes;
  return true;
}

export const wheelOrder = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
export const pocketColour = n => !n ? 'green' : wheelOrder.indexOf(n)%2 ? 'red' : 'black';
export const outsideBets = {low:'1–18', even:'Even', red:'Red', black:'Black', odd:'Odd', high:'19–36'};
const affordable = (wallet,stake) => Number.isSafeInteger(stake) && stake>0 && wallet.chips>=stake;

export function spinLayout(wallet,layout,pocket=Math.floor(Math.random()*37)) {
  if (!layout.length || !wheelOrder.includes(pocket)) return null;
  const winners=pocket===0 ? [] : [pocketColour(pocket),pocket%2 ? 'odd' : 'even',pocket<19 ? 'low' : 'high'];
  let stake=0,net=0;
  // Validate the whole board against the starting balance, not interim wins.
  for(const chip of layout) {
    const straight=wheelOrder.includes(chip.bet);
    if (!straight && !Object.hasOwn(outsideBets,chip.bet)) return null;
    if (!affordable(wallet,chip.stake) || (stake+=chip.stake)>wallet.chips) return null;
    const win=straight ? chip.bet===pocket : winners.includes(chip.bet);
    net+=win ? chip.stake*(straight ? 35 : 1) : -chip.stake;
  }
  if (!balance(wallet.chips+net)) return null;
  wallet.chips+=net;
  return {pocket,stake,net};
}

export const ranks='23456789TJQKA';
const rank = card => ranks.indexOf(card[0])+2;
export function shoe() {
  const deck=[...'SHDC'].flatMap(s=>[...ranks].map(r=>r+s));
  for(let i=deck.length-1; i>0; i--) {
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}

export function total(cards) {
  let points=0, ace=false;
  for (const card of cards) {
    if (card[0]==='A') { points++; ace=true; }
    else points+=Math.min(rank(card),10);
  }
  return points+(ace && points<=11 ? 10 : 0);
}

export function rankThree(cards) {
  const [a,b,c]=cards.map(rank).sort((x,y)=>y-x);
  const flush=cards.every(card=>card[1]===cards[0][1]);
  const high=a===14 && b===3 && c===2 ? 3 : a===b+1 && b===c+1 ? a : 0;
  const pair=a===b || b===c;
  const category=high && flush ? 5 : a===c ? 4 : high ? 3 : flush ? 2 : pair ? 1 : 0;
  const tie=high ? [high,0,0] : pair ? [b,a===b ? c : a,0] : [a,b,c];
  // Base 15 keeps all kickers below the next rank, regardless of suit.
  const value=tie.reduce((v,k)=>v*15+k,category);
  const name=['High card','Pair','Flush','Straight','Three of a kind','Straight flush'][category];
  return {value,name,qualifies:category>0 || a>=12,bonus:[0,0,0,1,4,5][category]};
}

function finish(wallet, hand, summary, net) {
  wallet.chips+=hand.paid+net;
  hand.result={summary,net};
}

function blackjack(wallet,hand) {
  const {player,dealer,stake}=hand;
  const p=total(player);
  if (p>21) return finish(wallet,hand,'You bust',-stake);
  if (dealer.length===2 && total(dealer)===21) {
    return p===21 && player.length===2 ? finish(wallet,hand,'Both blackjack · Push',0)
      : finish(wallet,hand,'Dealer blackjack',-stake);
  }
  if (player.length===2 && p===21) return finish(wallet,hand,'Blackjack',stake*1.5);
  while (total(dealer)<17) dealer.push(hand.deck.pop());
  const d=total(dealer);
  if (d>21) finish(wallet,hand,'Dealer busts',stake);
  else if (p===d) finish(wallet,hand,'Push',0);
  else finish(wallet,hand,p>d ? 'You win' : 'Dealer wins',p>d ? stake : -stake);
}

export function deal(wallet,game,stake,deck=shoe()) {
  if (!affordable(wallet,stake) || !['blackjack','poker','bus'].includes(game)) return null;
  // Even blackjack stakes keep the 3:2 payout integral. A poker player
  // must have enough left for a matching Play bet before seeing cards.
  if ((game==='blackjack' && stake%2) || (game==='poker' && wallet.chips<2*stake)) return null;
  const hand={game,stake,paid:stake,deck,player:[],dealer:[],result:null};
  wallet.chips-=stake;
  if (game==='bus') return hand;
  for (let i=0;i<(game==='poker' ? 3 : 2);i++) {
    hand.player.push(deck.pop());
    hand.dealer.push(deck.pop());
  }
  if (game==='blackjack' && (total(hand.player)===21 || total(hand.dealer)===21)) blackjack(wallet,hand);
  return hand;
}

// Multipliers include the fare. Each correct call replaces the previous offer.
export const busStops=[
  {label:'Colour',choices:['red','black'],multiplier:2},
  {label:'Rank',choices:['higher','lower'],multiplier:3},
  {label:'Range',choices:['inside','outside'],multiplier:5},
  {label:'Suit',choices:['H','D','C','S'],multiplier:20}
];
export const busOffer=hand=>hand.stake*(busStops[hand.player.length-1]?.multiplier ?? 1);

function ride(wallet,hand,action) {
  const {player,stake}=hand, stop=player.length;
  if (action==='cash') {
    finish(wallet,hand,stop ? 'Cashed out' : 'Ride cancelled',busOffer(hand)-stake);
    return true;
  }
  if (!busStops[stop]?.choices.includes(action)) return false;
  const card=hand.deck.pop(), value=rank(card);
  let correct;
  if (stop===0) correct='HD'.includes(card[1]) ? 'red':'black';
  if (stop===1) {
    const first=rank(player[0]);
    correct=value===first ? 'tie' : value>first ? 'higher':'lower';
  }
  if (stop===2) {
    const [lo,hi]=player.map(rank).sort((a,b)=>a-b);
    correct=value===lo || value===hi ? 'tie' : value>lo && value<hi ? 'inside':'outside';
  }
  if (stop===3) correct=card[1];
  player.push(card);
  if (action!==correct) finish(wallet,hand,correct==='tie' ? 'Matching rank · Ride over':'Ride over',-stake);
  else if (player.length===busStops.length) finish(wallet,hand,'All four stops!',busOffer(hand)-stake);
  return true;
}

export function act(wallet,hand,action) {
  if (!hand || hand.result) return false;
  if (hand.game==='bus') return ride(wallet,hand,action);
  const {stake,player,dealer}=hand;
  if (hand.game==='blackjack') {
    if (action!=='hit' && action!=='stand') return false;
    if (action==='hit') player.push(hand.deck.pop());
    if (action==='stand' || total(player)>=21) blackjack(wallet,hand);
  } else if (action==='fold') finish(wallet,hand,'Folded',-stake);
  else if (action==='play' && affordable(wallet,stake)) {
    hand.paid+=stake;
    wallet.chips-=stake;
    const p=rankThree(player), d=rankThree(dealer);
    const diff=Math.sign(p.value-d.value);
    const label=!d.qualifies ? 'Dealer doesn’t qualify' : !diff ? 'Push' : diff>0 ? 'You win' : 'Dealer wins';
    const bonus=p.bonus ? ' · Ante bonus +'+p.bonus*stake : '';
    finish(wallet,hand,label+bonus,stake*((d.qualifies ? 2*diff : 1)+p.bonus));
  } else return false;
  return true;
}
