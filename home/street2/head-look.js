// The camera leads the feet. Reversing a glance within the neck's range
// gives a shake, not a full-body spin. Walking brings the shoulders around.
export function trackLook(player,dt,moving) {
  const angle=player.yaw-(player.bodyYaw ?? player.yaw);
  const offset=Math.atan2(Math.sin(angle),Math.cos(angle));
  const limit=moving ? 0 : .55;
  const rest=Math.max(-limit,Math.min(limit,offset));
  const turn=rest+(offset-rest)*Math.exp(-dt*(moving ? 10 : 6));
  player.headYaw=Math.max(-.95,Math.min(.95,turn));
  player.bodyYaw=player.yaw-player.headYaw;
}
