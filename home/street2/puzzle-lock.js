async function check(attempt) {
  const result = await fetch('/api/puzzle-tap', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(attempt), signal: AbortSignal.timeout(7000)
  });
  if (!result.ok) return 0;
  const { progress } = await result.json();
  return progress === 1 || progress === 2 ? progress : 0;
}

export function remoteLock(pad, door, unlocked = false, validate = check) {
  let open = unlocked, progress = 0, previous = null, over = false;
  let queue = Promise.resolve(), pending = 0, epoch = 0;
  return {
    get open() { return open; },
    get armed() { return progress === 2; },
    reset() {
      open = false; progress = 0; previous = null;
      epoch++; pending = 0; queue = Promise.resolve();
    },
    touch(item) {
      if (open) return Promise.resolve(false);
      const generation = epoch;
      pending++;
      const operation = queue.then(async () => {
        if (generation !== epoch || open) return false;
        let next;
        try { next = await validate({ door, previous, item }); } catch { next = 0; }
        if (generation !== epoch || open) return false;
        progress = next === 1 || next === 2 ? next : 0;
        previous = progress === 1 ? item : null;
        return progress !== 0;
      }).finally(() => {
        if (generation === epoch) pending--;
      });
      queue = operation;
      return operation;
    },
    step(p) {
      const on = Math.abs(p.x - pad.x) < pad.rx && Math.abs(p.z - pad.z) < pad.rz;
      if (on && !over && pending) return false;
      const clicked = !open && on && !over && progress === 2;
      over = on;
      if (clicked) { open = true; progress = 0; }
      return clicked;
    }
  };
}
