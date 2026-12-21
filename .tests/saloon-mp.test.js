import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { saloonPlay, field } from '../home/street2/saloon-play.js';

// Minimal 3D view + simulated Worker relay matching .neon-rooms/worker.js
function makeView() {
  const obj = () => new T.Group();
  const scores = [];
  return {
    poolBalls: Array.from({ length: 7 }, obj),
    poolLine: obj(),
    cue: obj(),
    pucks: Array.from({ length: 8 }, obj),
    shuffleLine: obj(),
    meter: obj(),
    powerFill: obj(),
    dartMeshes: Array.from({ length: 3 }, obj),
    sight: obj(),
    dartScore: (hits, versus) => scores.push({ hits: [...hits], versus }),
    scores,
  };
}

function makeBroker() {
  const clients = [];
  const tables = { darts: null, shuffle: null, pool: null };
  function broadcast(except, msg) {
    for (const c of clients) if (c !== except) c.play.receive(msg);
  }
  function addClient(id, name) {
    const view = makeView();
    const play = saloonPlay(view);
    const notes = [];
    const client = { id, name, view, play, notes };
    play.setNet({
      me: () => ({ id, name }),
      send(data) {
        const { game, action } = data;
        let table = tables[game];
        if (action === 'join') {
          if (!table) table = tables[game] = { players: [{ id, name }], turn: 0, state: null };
          else if (!table.players.some(p => p.id === id) && table.players.length < (game === 'pool' ? 1 : 2)) {
            table.players.push({ id, name });
          } else return;
          broadcast(null, { game, action: 'sync', table: structuredClone(table) });
        } else if (action === 'shot') {
          if (!table) table = tables[game] = { players: [{ id, name }], turn: 0, state: null };
          if (table.players[table.turn]?.id !== id) return;
          if (typeof data.nextTurn === 'number' && data.nextTurn < table.players.length) table.turn = data.nextTurn;
          broadcast(client, { game, action: 'shot', id, name, payload: data.payload, table: structuredClone(table) });
          client.play.receive({ game, action: 'sync', table: structuredClone(table) });
        } else if (action === 'settle') {
          if (!table) return;
          table.state = data.state;
          broadcast(client, { game, action: 'settle', id, state: data.state, table: structuredClone(table) });
          client.play.receive({ game, action: 'sync', table: structuredClone(table) });
        } else if (action === 'reset') {
          tables[game] = null;
          broadcast(null, { game, action: 'sync', table: null });
        }
      }
    });
    clients.push(client);
    return client;
  }
  return { addClient, step(dt) { for (const c of clients) c.play.update(dt); } };
}

test('two players play head-to-head darts while a spectator watches live', () => {
  const broker = makeBroker();
  const p1 = broker.addClient(1, 'Alex');
  const p2 = broker.addClient(2, 'Sam');
  const spec = broker.addClient(3, 'Lee');

  const atBoard = () => ({ x: 23.5, z: field.darts.z, yaw: -Math.PI / 2, pitch: 0 });
  const pos1 = atBoard(), pos2 = atBoard(), pos3 = atBoard();

  // P1 starts, P2 sees join prompt and joins
  const t1 = p1.play.target(pos1);
  assert.equal(t1.id, 'darts');
  p1.play.interact(t1, pos1, m => p1.notes.push(m));
  const t2Join = p2.play.target(pos2);
  assert.match(t2Join.label, /Join Alex at darts/);
  p2.play.interact(t2Join, pos2, m => p2.notes.push(m));

  // Spectator sees the matchup label
  assert.match(spec.play.target(pos3).label, /Alex vs Sam/);
  // P2 cannot throw during P1's turn
  assert.match(p2.play.target(pos2).label, /Waiting for Alex/);

  // P1 throws 3 darts
  for (let i = 0; i < 3; i++) {
    const t = p1.play.target(pos1);
    assert.match(t.label, /Your turn/);
    p1.play.interact(t, pos1, m => p1.notes.push(m));
    // Spectator sees dart visibly flying
    assert.equal(spec.view.dartMeshes[i].visible, true);
    for (let k = 0; k < 30; k++) broker.step(1 / 60);
  }
  // Wait for switch delay (1.6s)
  for (let k = 0; k < 120; k++) broker.step(1 / 60);

  // Now it's P2's turn
  assert.match(p2.play.target(pos2).label, /Your turn · Throw dart 1\/3/);
  for (let i = 0; i < 3; i++) {
    const t = p2.play.target(pos2);
    p2.play.interact(t, pos2, m => p2.notes.push(m));
    for (let k = 0; k < 30; k++) broker.step(1 / 60);
  }
  assert.ok(p1.notes.some(n => /High Three · .*(wins|Tie)/.test(n)));
  assert.ok(spec.view.scores.some(s => s.versus?.names[0] === 'Alex' && s.versus?.names[1] === 'Sam'));
});

test('two players alternate 8 two-tone weights on shuffleboard with live spectator physics', () => {
  const broker = makeBroker();
  const p1 = broker.addClient(1, 'Alex');
  const p2 = broker.addClient(2, 'Sam');
  const spec = broker.addClient(3, 'Lee');

  const atShuffle = () => ({ x: field.shuffle.x, z: field.shuffle.z + field.shuffle.d + 1.0, yaw: 0, pitch: -.27 });
  const pos1 = atShuffle(), pos2 = atShuffle(), pos3 = atShuffle();

  p1.play.interact(p1.play.target(pos1), pos1, m => p1.notes.push(m));
  const join = p2.play.target(pos2);
  assert.match(join.label, /Join Alex at shuffleboard/);
  p2.play.interact(join, pos2, m => p2.notes.push(m));
  assert.match(spec.play.target(pos3).label, /Alex vs Sam · Shuffleboard/);

  // Alternate all 8 slides
  for (let s = 0; s < 8; s++) {
    const active = s % 2 === 0 ? p1 : p2;
    const pos = s % 2 === 0 ? pos1 : pos2;
    const t = active.play.target(pos);
    assert.match(t.label, /Your turn · Slide/);
    active.play.interact(t, pos, m => active.notes.push(m));
    for (let k = 0; k < 240; k++) broker.step(1 / 60);
  }
  assert.ok(spec.view.pucks.every(p => p.visible));
  assert.ok(p1.notes.some(n => /wins|Tie/.test(n)));
});

test('pool shots replicate live to spectators in Copper Spur', () => {
  const broker = makeBroker();
  const p1 = broker.addClient(1, 'Alex');
  const spec = broker.addClient(2, 'Sam');

  const pos1 = { x: field.pool.x, z: field.pool.z + field.pool.d + .92, yaw: 0, pitch: -.25 };
  const pos2 = { x: field.pool.x + 1.1, z: field.pool.z, yaw: Math.PI / 2, pitch: -.2 };
  p1.play.interact(p1.play.target(pos1), pos1, m => p1.notes.push(m));
  assert.match(spec.play.target(pos2).label, /Alex is playing pool/);

  const before = spec.view.poolBalls[0].position.z;
  p1.play.interact(p1.play.target(pos1), pos1, m => p1.notes.push(m));
  for (let k = 0; k < 300; k++) broker.step(1 / 60);
  assert.notEqual(spec.view.poolBalls[0].position.z, before);
});
