// One hidden engine cut-off per launch. Absolute times keep a suspended
// tab or a restored hand from gaining extra time to cash out.
const maxDuration=24000,ignition=650;
export function validFlight(flight) {
  return !!flight && [1,2,5,10].includes(flight.stake) &&
    Number.isSafeInteger(flight.started) && Number.isSafeInteger(flight.deadline) &&
    flight.deadline>flight.started && flight.deadline-flight.started<=maxDuration;
}

export function launch(wallet,stake,now=Date.now(),random=Math.random()) {
  if(wallet.flight || wallet.hand || ![1,2,5,10].includes(stake) || stake>wallet.chips) return false;
  const duration=Math.min(maxDuration,Math.round(ignition-4250*Math.log(1-random)));
  const flight={stake,started:now,deadline:now+duration};
  if(!validFlight(flight)) return false;
  wallet.chips-=stake;
  wallet.flight=flight;
  return true;
}

export function flightValue(flight,now) {
  const elapsed=Math.max(0,Math.min(now,flight.deadline)-flight.started);
  const cents=Math.floor(100*Math.exp(Math.max(0,elapsed-ignition)/4900));
  return {elapsed,multiplier:cents/100,payout:Math.floor(flight.stake*cents/100)};
}

export function settleFlight(wallet,now,cashOut) {
  const f=wallet.flight;
  if (!f || (!cashOut && now<f.deadline)) return null;
  const crashed=now>=f.deadline, value=flightValue(f,now);
  const payout=crashed ? 0:value.payout;
  delete wallet.flight;
  wallet.chips+=payout;
  return {...value,crashed,net:payout-f.stake,payout};
}
