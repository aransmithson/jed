import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readBalance, exchangeChips, wheelOrder, pocketColour, spinLayout, deal, act, total, rankThree, shoe
} from '../home/street2/casino-rules.js';

const purse = (chips=10) => ({notes:1,coins:3,chips});
const pack = cards => cards.split(' ').reverse();
const spin = (wallet,stake,bet,pocket)=>spinLayout(wallet,[{stake,bet}],pocket);

test('all chips on a layout settle against one pocket, including stacks and mixed bets',()=>{
  const layout=[{bet:17,stake:2},{bet:17,stake:1},{bet:'black',stake:5},{bet:'red',stake:2}];
  const wallet=purse();
  const result=spinLayout(wallet,layout,17);
  assert.deepEqual(result,{pocket:17,stake:10,net:108});
  assert.equal(wallet.chips,118);
  assert.equal(spinLayout(wallet,layout,0).net,-10);
  assert.equal(wallet.chips,108);
});

test('a bad, empty or over-budget roulette board never settles partially',()=>{
  const wallet=purse(5);
  for (const layout of [[],[{bet:'red',stake:2},{bet:0,stake:4}],
    [{bet:'red',stake:1},{bet:43,stake:1}],[{bet:'black',stake:-1}]]) {
    assert.equal(spinLayout(wallet,layout,1),null);
    assert.equal(wallet.chips,5);
  }
});

test('Ride the Bus is one stake, four guesses and one final payout',()=>{
  const wallet=purse(),hand=deal(wallet,'bus',2,pack('3D AS 5S QC'));
  assert.ok(hand);
  assert.equal(act(wallet,hand,'higher'),false);
  for(const choice of ['red','higher','inside','C']) {
    assert.equal(wallet.chips,8);
    assert.ok(act(wallet,hand,choice));
  }
  assert.deepEqual(hand.player,['3D','AS','5S','QC']);
  assert.equal(wallet.chips,48);
  assert.equal(act(wallet,hand,'cash'),false);
  assert.equal(wallet.chips,48);
});

test('Ride the Bus supports early cash-out, aces high, outside and ties losing',()=>{
  for(const [cards,choices,chips] of [
    ['AS',['cash'],10],['AS',['black','cash'],11],['AS 8H',['black','lower','cash'],12],
    ['9H 5S KD',['red','lower','outside','cash'],14],['5S 5D',['black','higher'],9],
    ['4S 6D 4H',['black','higher','outside'],9],['QD',['black'],9],
    ['2D 8H KS TC',['red','higher','outside','D'],9]
  ]) {
    const wallet=purse(),hand=deal(wallet,'bus',1,pack(cards));
    for (const action of choices) assert.ok(act(wallet,hand,action),cards);
    assert.equal(wallet.chips,chips,cards);
    assert.equal(hand.result.net,chips-10);
  }
});

test('resuming the bus does not charge twice or change the next card',()=>{
  const wallet=purse(1);
  const deck=shoe().filter(c=>c!=='2S' && c!=='KH');
  wallet.hand=deal(wallet,'bus',1,[...deck,'KH','2S']);
  assert.ok(act(wallet,wallet.hand,'black'));
  const restored=readBalance(JSON.parse(JSON.stringify(wallet)));
  assert.equal(restored.chips,0);
  assert.ok(act(restored,restored.hand,'higher'));
  assert.deepEqual(restored.hand.player,['2S','KH']);
  assert.ok(act(restored,restored.hand,'cash'));
  assert.equal(restored.chips,3);
});

test('an old arcade wallet keeps its coins and notes, never inherits invalid chips', () => {
  assert.deepEqual(readBalance({notes:7,coins:6}), {notes:7,coins:6,chips:0});
  assert.deepEqual(readBalance(purse(-9)), purse(0));
  assert.deepEqual(readBalance(purse(19)), purse(19));
  assert.deepEqual(readBalance(null), {notes:3,coins:3,chips:0});
});

test('cashier exchanges whole notes and preserves the remainder and arcade coins', () => {
  const wallet=purse(4);
  assert.ok(exchangeChips(wallet,'buy'));
  assert.deepEqual(wallet,{notes:0,coins:3,chips:14});
  assert.ok(!exchangeChips(wallet,'buy'));
  assert.ok(exchangeChips(wallet,'cash'));
  assert.ok(!exchangeChips(wallet,'cash'));
  assert.ok(!exchangeChips(wallet,'invalid'));
  assert.deepEqual(wallet,purse(4));
});

test('an unfinished hand reloads with its exact shoe, settles once, and is not replayed',()=>{
  const cards=pack('TS 9D 5H 7D 4S TC');
  const deck=[...shoe().filter(c=>!cards.includes(c)),...cards];
  const wallet=purse();
  wallet.hand=deal(wallet,'blackjack',2,deck);
  act(wallet,wallet.hand,'hit');
  const resumed=readBalance(JSON.parse(JSON.stringify(wallet)));
  assert.deepEqual(resumed,wallet);
  assert.ok(act(resumed,resumed.hand,'stand'));
  assert.deepEqual(readBalance(resumed),purse(12));
  const poker=purse();
  poker.hand=deal(poker,'poker',5);
  assert.deepEqual(readBalance(poker),poker);
  poker.hand.deck.push(poker.hand.player[0]);
  assert.deepEqual(readBalance(poker),purse(5));
});

test('single zero is green and loses every even-money bet; straight-up wins 35:1', () => {
  assert.deepEqual([...wheelOrder].sort((a,b)=>a-b),Array.from({length:37},(_,i)=>i));
  assert.equal(pocketColour(0),'green');
  assert.equal(wheelOrder.filter(n=>pocketColour(n)==='red').length,18);
  for (const bet of ['red','black','odd','even','low','high']) {
    const wallet=purse();
    assert.equal(spin(wallet,2,bet,0).net,-2);
    assert.equal(wallet.chips,8);
  }
  for (const [bet,pocket,net] of [[0,0,70],[35,35,70],[1,12,-2],['odd',5,2],['even',10,2],
    ['black',28,2],['red',32,2],['high',19,2],['low',18,2]]) {
    const wallet=purse();
    assert.equal(spin(wallet,2,bet,pocket).net,net);
    assert.equal(wallet.chips,10+net);
  }
});

test('rejects invalid wagers, not enough to play, and unknown bets before taking chips', () => {
  const wallet=purse(3);
  for (const stake of [-1,0,1.5,NaN,Infinity,4]) assert.equal(spin(wallet,stake,2,3),null);
  assert.equal(spin(wallet,2,'purple',0),null);
  assert.equal(deal(wallet,'blackjack',1),null);
  assert.equal(deal(wallet,'poker',2),null);
  assert.equal(deal(wallet,'unknown',2),null);
  assert.deepEqual(wallet,purse(3));
});

test('blackjack counts soft aces, pays a natural 3:2 and pushes matching naturals', () => {
  assert.equal(new Set(shoe()).size,52);
  assert.equal(total(['AS','AH','9D']),21);
  assert.equal(total(['AS','AH','9D','TS']),21);
  for(const [cards,net] of [['AS 5H KD TC',3],['AS TH KD AC',0],['9C KS TD AH',-2]]) {
    const wallet=purse();
    assert.equal(deal(wallet,'blackjack',2,pack(cards)).result.net,net);
    assert.deepEqual(wallet,purse(10+net));
  }
});

test('hit, bust and stand settle exactly once, dealer stands on soft 17', () => {
  for (const [cards,action,net] of [['TS 7S 6D 9H QD','hit',-2],['9H AS 9D 6S 3H','stand',2],
    ['9H 8D 8H 8S AS','stand',0],['TS 8D 9H 8S KD','stand',2],['TS KD 6S TH 5D','hit',2]]) {
    const wallet=purse(),hand=deal(wallet,'blackjack',2,pack(cards));
    assert.equal(wallet.chips,8);
    assert.equal(act(wallet,hand,'play'),false);
    assert.ok(act(wallet,hand,action));
    assert.equal(hand.result.net,net);
    assert.equal(act(wallet,hand,'stand'),false);
    assert.equal(wallet.chips,10+net);
  }
});

test('three-card ranks: low ace straight, straight beats flush, trips beat straight', () => {
  const hands=['AS KH JD','4S 4C 3D','AH JH 6H','AS 2C 3D','2S 3C 4D','QS KC AD','2S 2C 2D','5D 6D 7D'];
  const values=hands.map(h=>rankThree(pack(h)).value);
  for(let i=1;i<values.length;i++) assert.ok(values[i]>values[i-1],hands[i]);
  assert.equal(rankThree(['QS','QC','3H']).value,rankThree(['QD','3C','QH']).value);
});

test('three-card poker: fold, unqualified dealer, win, tie, loss and ante bonus', () => {
  for(const [cards,action,net] of [['8S 4C 7D AD 2H JS','fold',-1],['8S 4C 7D JD 2H 9S','play',1],
    ['KS QC 7D 8D 2H 4S','play',2],['QS QC 7D 7H 2H 2S','play',0],['2S QC 7D 8D 4H 6S','play',-2],
    ['2S QC 3S 7H 4S 6H','play',7],['AS QC 2H 7H 3D 6H','play',3],['9S QC 9H 7H 9D 6H','play',6]]) {
    const wallet=purse(2), hand=deal(wallet,'poker',1,pack(cards));
    assert.equal(wallet.chips,1);
    assert.equal(act(wallet,hand,'hit'),false);
    assert.ok(act(wallet,hand,action));
    assert.equal(hand.result.net,net,cards);
    assert.equal(act(wallet,hand,'play'),false);
    assert.deepEqual(wallet,purse(2+net));
  }
});
