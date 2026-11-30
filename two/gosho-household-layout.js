import { DAY_MINUTES, INITIAL_WORLD_MINUTE, SECONDS_PER_MINUTE } from './world-clock.js';

const { PI, asin, atan2, cos, sin, min, max, hypot }=Math;
const sides=[-1,1], tau=2*PI;
const dawn=6*60, dusk=19*60, swing=4, guardWalk=5;
export const GOSHO_DOOR={halfDepth:.11,bottom:.04,top:4.90,meetingGap:.02,handleAlong:.83,handleHeight:1.30};

const clamp=t=>min(1,max(0,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,t)=>a+(b-a)*t;
const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t;
const minuteOfDay=minute=>{
  const time=Number.isFinite(minute)?minute:INITIAL_WORLD_MINUTE;
  return ((time%DAY_MINUTES)+DAY_MINUTES)%DAY_MINUTES;
};
const point=(x,z,yaw,u,v)=>({x:x+u*cos(yaw)+v*sin(yaw),z:z-u*sin(yaw)+v*cos(yaw)});

export function goshoGateOpenness(worldMinute){
  const minute=minuteOfDay(worldMinute);
  return ease((minute-dawn)/swing)*ease((dusk-minute)/swing);
}

export function goshoGateLeaves(gate,worldMinute){
  const halfOpening=gate.opening/2, width=halfOpening-GOSHO_DOOR.meetingGap;
  const opening=goshoGateOpenness(worldMinute)*PI/2;
  return sides.map(side=>{
    const hinge=point(gate.x,gate.z,gate.yaw,side*halfOpening,0);
    const angle=-side*opening,yaw=gate.yaw+angle;
    return {
      ...point(hinge.x,hinge.z,yaw,-side*width/2,0),side,hinge,angle,yaw,
      halfWidth:width/2,halfDepth:GOSHO_DOOR.halfDepth,bottom:GOSHO_DOOR.bottom,top:GOSHO_DOOR.top,
    };
  });
}

export function goshoGateGuardPose(gate,leaf,worldMinute){
  const minute=minuteOfDay(worldMinute),{side,yaw}=leaf;
  const start=minute<(dawn+dusk)/2?dawn:dusk-swing;
  const opening=start===dawn,after=minute>start+swing;
  const inside=opening ? after : minute<start;
  const t=minute<start ? (minute-start+guardWalk)/guardWalk : (start+swing+guardWalk-minute)/guardWalk;
  const progress=clamp(t),v=inside?-5.2:5.0;
  const post=point(gate.x,gate.z,gate.yaw,side*5.65,v);
  const elbow=point(gate.x,gate.z,gate.yaw,side*2.18,v);
  // Work the ring on the street face. As the door folds inward, this
  // leaves the guard beside the open aisle and clear of the stone piers.
  const handle=point(leaf.hinge.x,leaf.hinge.z,yaw,-side*2*leaf.halfWidth*GOSHO_DOOR.handleAlong,.16);
  const grip=point(handle.x,handle.z,yaw,-side*.24,.34);
  const gripYaw=atan2(handle.x-grip.x,handle.z-grip.z)-asin(.244/hypot(.24,.34));
  const contact=ease((progress-.82)/.18),first=progress<.40;
  const a=first?post:elbow,b=first?elbow:grip;
  const step=ease(first?progress/.40:(progress-.40)/.60);
  const yawWalk=atan2(b.x-a.x,b.z-a.z)+(after?PI:0);
  const facing=turn(turn(gate.yaw,yawWalk,ease(progress/.12)),gripYaw,ease((progress-.76)/.24));
  return {x:mix(a.x,b.x,step),z:mix(a.z,b.z,step),yaw:facing,contact,handle};
}

export const GOSHO_LAWN={x:112,z:-831,width:4.60,depth:6.0};
const childScales=[.58,.64,.55];
const firstPlay=379,lastPlay=1122,stroll=13;

function gardenPlay(index,seconds){
  const angle=index*tau/3+seconds*tau/31;
  const loop=angle+.104*sin(seconds*.41+index*1.6);
  const ring=.83+.102*sin(seconds*.55+index*2.6);
  return {
    x:GOSHO_LAWN.x+GOSHO_LAWN.width*ring*cos(loop),
    z:GOSHO_LAWN.z+GOSHO_LAWN.depth*ring*sin(loop),
  };
}
const bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z);

function strollPath(index,t,garden){
  const lane=(index-1)*.81;
  const route=[
    {x:133.8+index*.54,z:-848+lane},
    {x:122.7+index*.24,z:-848+lane},
    {x:119.6+index*.34,z:-841.0+lane},
    garden,
  ];
  const leg=min(Math.floor(t*3),2), a=route[leg],b=route[leg+1],u=ease(3*t-leg);
  return {x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),yaw:bearing(a,b),pace:.70};
}

export function goshoGardenPlay(worldMinute){
  const minute=minuteOfDay(worldMinute);
  if(minute<firstPlay-stroll || minute>=lastPlay+stroll)return {children:[],ball:null};
  const duration=(lastPlay-firstPlay)*SECONDS_PER_MINUTE;
  const seconds=clamp((minute-firstPlay)/(lastPlay-firstPlay))*duration;
  const cycle=seconds/5.60, thrower=Math.floor(cycle)%childScales.length;
  const landing=(thrower+1)%childScales.length, phase=cycle%1;
  const playing=minute>=firstPlay && minute<lastPlay;

  const children=childScales.map((scale,index)=>{
    const position=gardenPlay(index,seconds), future=gardenPlay(index,seconds+.06);
    const gaitYaw=bearing(position,future), step=seconds*4.65+index*2.04;
    if(!playing){
      const arrival=minute<firstPlay;
      const progress=arrival?(minute-firstPlay+stroll)/stroll:(lastPlay+stroll-minute)/stroll;
      const walk=strollPath(index,progress+.20*(1-index)*progress*(1-progress),position);
      return {...walk,yaw:walk.yaw+(arrival?0:PI),scale,index,step:minute*8.4+index*2.93,hop:0,reach:0};
    }
    const throwing=index===thrower, catching=index===landing;
    const watch=throwing?gardenPlay(landing,seconds):gardenPlay(thrower,seconds);
    const notice=throwing?ease((phase-.34)/.23)*(1-ease((phase-.76)/.13))
      :catching?ease((phase-.54)/.23):.20;
    const yaw=turn(gaitYaw,bearing(position,watch),notice*.84);
    const leap=catching?sin(PI*clamp((phase-.59)/.32))**2:0;
    const pace=min(.88,10*hypot(future.x-position.x,future.z-position.z));
    return {...position,yaw,scale,index,step,pace,hop:.24*leap,reach:notice};
  });
  if(!playing)return {children,ball:null};

  const held=(index,at,other,looking)=>{
    const p=gardenPlay(index,at), q=gardenPlay(index,at+.06);
    const yaw=turn(bearing(p,q),bearing(p,gardenPlay(other,at)),looking);
    const reach=.46*childScales[index];
    return {...point(p.x,p.z,yaw,.13*childScales[index],reach),h:.94*childScales[index]};
  };
  const launch=.57, receive=.88;
  const facing=ease(phase/.13)*ease((1-phase)/.12);
  const from=held(thrower,seconds,landing,children[thrower].reach*.84*facing);
  const to=held(landing,seconds,thrower,children[landing].reach*.84*facing);
  const flight=clamp((phase-launch)/(receive-launch));
  return {
    children,
    ball:{
      x:mix(from.x,to.x,flight),z:mix(from.z,to.z,flight),
      h:mix(from.h,to.h,flight)+.72*sin(PI*flight)+children[landing].hop*flight,
      roll:seconds*2.9,
    },
  };
}
