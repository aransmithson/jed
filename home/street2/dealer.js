// Dealer coordinates: +Z points towards the player. The rig and the
// card leaving the hand both sample this motion before the release.
import {smooth} from './table-space.js';
const mix=(a,b,t)=>a+(b-a)*t;
export function dealerMotion(service,phase) {
  const {kind='',progress:u=0,side=0}=service || {};
  const take=smooth(u/.23),send=smooth((u-.23)/.34),back=smooth((u-.60)/.40);
  const lift=Math.sin(Math.PI*send),reach=take*(1-back);
  const idle=Math.sin(phase*1.7)*.008;
  const pose={lean:.12,turn:0,nod:0,look:0,
    right:{x:-.268,y:1.114+idle,z:.395,tilt:.12,roll:.08},
    left:{x:.215,y:1.124-idle,z:.388,tilt:.09,roll:-.13}};
  const r=pose.right,l=pose.left;
  if(kind==='deal'){
    r.x=mix(r.x,mix(.011,-.135+side*.185,send),reach);
    r.y=mix(r.y,1.151-.033*send+.061*lift,reach)+.038*Math.sin(take*Math.PI)*(1-back);
    r.z=mix(r.z,.337+.209*send,reach);
    r.tilt+=reach*(-.08+.19*lift);r.roll-=reach*(.32+.34*send);
    l.x=.158;l.y=1.155+.016*lift;l.z=.364;l.roll=-.56;
    pose.curl=reach*(.62-.58*send);
    pose.lean+=.17*reach;pose.turn=.2*reach*(1-1.4*send);
    pose.look=reach*(.17-send*.34+side*.28);pose.nod=.33*reach;
  }else if(kind==='spin'){
    const swing=smooth((u-.14)/.52),flick=Math.sin(Math.PI*swing);
    r.x-=reach*(.238+.046*flick);r.y+=reach*(.137+.06*flick);
    r.z+=reach*(.016+.20*swing);r.roll-=.9*reach;r.tilt-=.34*flick;
    pose.turn=-.30*reach;pose.lean+=.13*reach;pose.look=-.41*reach;pose.nod=.23*reach;
    pose.curl=reach*(.99-.94*swing);
  }else if(kind==='pay' || kind==='collect' || kind==='flip'){
    const grab=kind==='collect', p=grab?1-send:send;
    r.x=mix(r.x,-.34+.23*p,reach);
    r.y=mix(r.y,1.116+(kind==='flip'?.12:.052)*lift,reach);
    r.z=mix(r.z,.36+.196*p,reach);
    r.roll+=reach*(kind==='flip'?2.6*send:.7);
    pose.curl=reach*(.27+.5*lift);
    pose.nod=.36*reach+.085*Math.sin(2*Math.PI*u);pose.lean+=.19*reach;pose.turn=-.12*reach;
    if(kind==='pay'){l.x+=reach*.074;l.y+=.094*reach;l.roll-=2.1*reach;}
  }else if(kind==='welcome'){
    const wave=Math.sin(Math.PI*u);
    l.y+=wave*.21;l.x+=wave*.113;l.z-=wave*.131;l.roll-=wave*2.77;
    pose.nod=.17*Math.sin(u*Math.PI*2)*wave;
  }
  return pose;
}
