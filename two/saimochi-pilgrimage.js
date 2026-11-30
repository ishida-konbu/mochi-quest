import { ROADS, groundHeight, terrainHeight, terrainContactHeight } from './terrain.js';
import { MARKET_HIGHWAYS } from './market-highways.js';
import { cartPosition, measureRoute } from './trade-routes.js';
import { carriageGroundHeight, carriagePose } from './traveller-positions.js';
import { ISE_BRIDGE_TORII } from './ise-bridge-torii-layout.js';
import { ISE_PRAYER } from './ise-landscape.js';
import { ISE_SHRINE, iseShrinePoint } from './ise-shrine-layout.js';
import { DAY_MINUTES, INITIAL_WORLD_MINUTE, SECONDS_PER_MINUTE } from './world-clock.js';

const { atan2, cos, sin, min, max, PI }=Math;
const speed=1.65, runup=5, footSpeed=1.38, shrineYaw=ISE_SHRINE.yaw+PI;
const parkYaw=ISE_BRIDGE_TORII.yaw;
export const SAIMOCHI_SEAT={x:.12,y:1.56,z:-.46,yaw:.57};
export const SAIMOCHI_REST=iseShrinePoint(-4.85,21.7);
export const SAIMOCHI_PARK={x:ISE_BRIDGE_TORII.x-11.65,z:ISE_BRIDGE_TORII.z+3.8};
export const SAIMOCHI_CARRY_SPAN=2.34;
const carrySide=.27,carryHeight=.91;
const clamp=t=>min(1,max(0,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,t)=>a+(b-a)*t;
const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t;
const bearing=(a,b)=>atan2(b[0]-a[0],b[1]-a[1]);

function nearestIndex(points,x,z){
  let nearest=0,distance=Infinity;
  for(const [i,[u,v]] of points.entries()){
    const d=(x-u)**2+(z-v)**2;
    if(d<distance){nearest=i;distance=d;}
  }
  return nearest;
}
function samePoint([x,z],[u,v]) { return Math.hypot(x-u,z-v)<.001; }
function joinRoads(...roads) {
  const points=[];
  for(const road of roads)for(const point of road)
    if(!points.length || !samePoint(points.at(-1),point))points.push(point);
  return measureRoute(points);
}
function local(u,v){const p=iseShrinePoint(u,v);return [p.x,p.z];}
function offset(q,lateral,along,yaw=q.yaw){
  return [q.x+lateral*cos(yaw)+along*sin(yaw),q.z-lateral*sin(yaw)+along*cos(yaw)];
}
const parkPoint=(along,lateral=0)=>offset(SAIMOCHI_PARK,lateral,along,parkYaw);
const capital=MARKET_HIGHWAYS.find(r=>r.id==='kyoto-spring').points;
const paddy=ROADS.find(r=>samePoint(r.points[0],[156,105]) && samePoint(r.points.at(-1),[144,-107])).points;
const dawn=ROADS.find(r=>samePoint(r.points[0],[156,105]) && samePoint(r.points.at(-1),[311,173])).points;
const ise=ROADS.find(r=>r.id==='ise-approach').points;
const coastKnots=dawn.slice(0,nearestIndex(dawn,290,182)+1);
const beforeBridge=ise.slice(0,nearestIndex(ise,SAIMOCHI_PARK.x-8,ISE_BRIDGE_TORII.z)+1);
export const SAIMOCHI_ROUTE=joinRoads(capital.slice(10),paddy.slice().reverse(),coastKnots,beforeBridge,
  [[SAIMOCHI_PARK.x,SAIMOCHI_PARK.z]]);

const prayer=[ISE_PRAYER.x,ISE_PRAYER.z],rest=[SAIMOCHI_REST.x,SAIMOCHI_REST.z];
const rear=parkPoint(-3.72),gateZ=ISE_BRIDGE_TORII.z;
const courtRoad=ise.filter(([x])=>x>=ISE_BRIDGE_TORII.x+2 && x<510);
function bridgeWalk(start,lane,finish){
  const [x,z]=start;
  return joinRoads([start,[x+.66,mix(z,gateZ+lane,.62)],[x+1.43,gateZ+lane],
    [ISE_BRIDGE_TORII.x,gateZ+lane]],courtRoad.map(([u,v])=>[u,v+lane]),finish);
}
const approach=bridgeWalk(rear,0,[local(0,25),local(0,20.3),prayer]);
const restWalk=measureRoute([prayer,local(0,16),local(-1.3,19.6),rest]);
const reverseApproach=bridgeWalk(rear,0,[local(0,25),local(-2.65,23.2),rest]);

const stations=[
  {id:'refreshments',along:8.2,lane:-1.35,pad:local(-8.1,26)},
  {id:'beans',along:-7.35,lane:1.35,pad:local(8.4,26.4)},
];
for(const station of stations){
  station.route=bridgeWalk(parkPoint(station.along),station.lane,
    [local(station.lane*4,27.8),station.pad]);
  station.routeYaw=bearing(station.route.points.at(-2),station.pad);
}
// Repeated visits leave a little bare earth for the lowered poles, serving boards and hot coals.
export function onSaimochiServingPad(x,z,leafReach=0) {
  return stations.some(({pad})=>Math.abs(x-pad[0])<2+leafReach && Math.abs(z-pad[1])<2+leafReach &&
    (x-pad[0])**2+(z-pad[1])**2 < (1.9+leafReach)**2);
}
// A serving set is level, but each support meets the sloping ground at its own footprint.
export function saimochiServingFloor(id) {
  const station=stations.find(s=>s.id===id);
  const [x,z]=station.pad, base=onFoot(x,z,station.routeYaw,'station').y;
  const c=cos(station.routeYaw),s=sin(station.routeYaw);
  return (u,v)=>terrainContactHeight(x+u*c+v*s,z-u*s+v*c)-base;
}
const stand=(id,role,along,lateral,side,prayer,rest,carrier)=>({
  id,role,along,lateral,side,prayer:prayer&&local(...prayer),rest:rest&&local(...rest),carrier,
});
const party=[
  stand('front-1','refreshments',0,0,-1,[-6.7,24.85],[-6.7,24.85],[0,1]),
  stand('front-2','escort',0,0,1,[-2.4,15.9],[-5.3,19.3],[0,-1]),
  stand('front-3','escort',5.9,-1.52,-1,[4.35,15.75],[-2.35,19.5]),
  stand('front-4','escort',5.9,1.52,1,[-5.15,17.05],[-7.45,21.25]),
  stand('rear-1','beans',0,0,1,[6.95,25.4],[6.95,25.4],[1,1]),
  stand('rear-2','escort',0,0,-1,[4.85,20.2],[-2.45,22.1],[1,-1]),
  stand('rear-3','guard',-4.68,-1.57,-1),
  stand('rear-4','escort',-6.02,1.57,1,[1.25,21.3],[-4.15,24.65]),
];
const guardPost=parkPoint(-1.5,-2.94);
const guardWalk=measureRoute([parkPoint(-4.68,-1.57),guardPost]);
const gather=local(0,25);
for(const member of party){
  if(member.carrier){
    const [index,end]=member.carrier,station=stations[index];
    const [x,z]=station.pad;
    member.nearPad=offset({x,z,yaw:station.routeYaw},member.side*carrySide,end*SAIMOCHI_CARRY_SPAN/2);
    const aroundGate=member.id==='front-2'?[local(-2.2,22.2)]:[];
    member.toPrayer=measureRoute([member.nearPad,...aroundGate,member.prayer]);
  }else if(member.role!=='guard'){
    const [lane,entry]=({
      'front-3':[.54,[local(4.2,26),local(4.55,21.3)]],
      'front-4':[-.20,[local(-1,24.5),local(-4.2,23.5)]],
      'rear-4':[.65,[local(1.35,26)]],
    })[member.id];
    member.route=bridgeWalk(parkPoint(member.along,member.lateral),lane,[...entry,member.prayer]);
  }
  if(member.role==='escort'){
    member.toRest=measureRoute([member.prayer,member.rest]);
  }
}

const travel=SAIMOCHI_ROUTE.length/speed+runup, down=6.4, setDown=8, pray=10, restTime=108, pivot=12;
const arrive=travel, walk=arrive+down;
const partyRoutes=[approach,reverseApproach,...stations.map(s=>s.route),...party.flatMap(a=>a.route?[a.route]:[])];
const walkTime=max(...partyRoutes.map(r=>r.length))/footSpeed;
const unload=walk+walkTime, prayerStart=unload+setDown, leaveGate=prayerStart+pray;
const restStart=leaveGate+restWalk.length/footSpeed, leaveRest=restStart+restTime;
const gatherTime=max(...party.filter(a=>a.role==='escort').map(a=>a.toRest.length))/footSpeed;
const load=leaveRest+gatherTime, walkBack=load+setDown, stepUp=walkBack+walkTime;
const turnCart=stepUp+down, returnStart=turnCart+pivot, home=returnStart+travel;
export const SAIMOCHI_TIMES={arrive,walk,unload,prayer:prayerStart,leaveGate,rest:restStart,leaveRest,
  load,walkBack,stepUp,turnCart,return:returnStart,home};

// A full outward and homeward ride at walking pace takes more than the short
// overnight gap. Each three-day circuit has room for both complete visits.
const schedule=[{visit:'morning',at:8*60},{visit:'night',at:DAY_MINUTES+22*60}];
const circuit=3*DAY_MINUTES;
function itinerary(worldMinute){
  const minute=Number.isFinite(worldMinute)?worldMinute:INITIAL_WORLD_MINUTE;
  const sinceFirstDeparture=minute-schedule[0].at+arrive/SECONDS_PER_MINUTE;
  const cycle=Math.floor(sinceFirstDeparture/circuit);
  const second=sinceFirstDeparture-cycle*circuit>=schedule[1].at-schedule[0].at;
  const entry=schedule[Number(second)],arrivalMinute=cycle*circuit+entry.at;
  return {minute,arrivalMinute,visit:entry.visit,visitId:Math.floor(arrivalMinute/DAY_MINUTES),
    phase:arrive+(minute-arrivalMinute)*SECONDS_PER_MINUTE,trip:cycle*2+Number(second)};
}
function tripDistance(t) {
  if(t<runup)return .5*speed*t*t/runup;
  if(t>travel-runup)return SAIMOCHI_ROUTE.length-.5*speed*(travel-t)**2/runup;
  return speed*(t-runup/2);
}
function routePoint(route,distance){return cartPosition(route,min(route.length,max(0,distance)),1);}
function routeBearing(route,distance,span=3) {
  const a=routePoint(route,distance-span),b=routePoint(route,distance+span);
  return atan2(b.x-a.x,b.z-a.z);
}
function roadYaw(distance){
  const end=SAIMOCHI_ROUTE.length-distance;
  return turn(routeBearing(SAIMOCHI_ROUTE,distance),parkYaw,ease(1-end/16));
}
// This cheap pose is used for culling before fitting the vehicle to the ground.
export function saimochiCarriagePose(worldMinute) {
  const trip=itinerary(worldMinute),{phase}=trip;
  const going=phase<arrive,returning=phase>=returnStart && phase<home;
  const elapsed=going?phase:phase-returnStart;
  const along=going||returning?tripDistance(elapsed):SAIMOCHI_ROUTE.length;
  const distance=phase>=home?0:returning?SAIMOCHI_ROUTE.length-along:along;
  const q=routePoint(SAIMOCHI_ROUTE,distance),heading=roadYaw(distance);
  const spin=phase>=home?PI*(1-ease((phase-home)/pivot))
    :phase>=turnCart?PI*ease((phase-turnCart)/pivot):0;
  const pace=going||returning?min(1,elapsed/runup,(travel-elapsed)/runup):0;
  const travelled=(2*trip.trip+(phase>=home?2:returning?1:0))*SAIMOCHI_ROUTE.length+(phase>=home?0:along);
  return {...q,...trip,bearing:heading,yaw:heading+spin,moving:pace>0,pace,travelled};
}

function onFoot(x,z,yaw,phase,pace=0,dip=0,hands=0){
  return {x,z,y:max(carriageGroundHeight(x,z)-.08,groundHeight(x,z,terrainHeight(x,z)+1.15)),yaw,phase,pace,dip,hands};
}
function walking(route,progress,label,back=false,startYaw){
  const distance=clamp(back?1-progress:progress)*route.length;
  const p=routePoint(route,distance),flip=back?PI:0;
  const byRoad=routeBearing(route,distance,.65);
  const yaw=startYaw===undefined?byRoad:turn(startYaw,byRoad,ease(distance/2.1));
  return onFoot(p.x,p.z,yaw+flip,label,progress>0 && progress<1?1:0);
}
function crossing(route,elapsed,label,back=false){
  const duration=route.length/footSpeed;
  const progress=back?(elapsed-walkTime+duration)/duration:elapsed/duration;
  return walking(route,progress,label,back,parkYaw);
}
function still(point,target,phase){return onFoot(...point,bearing(point,target),phase);}
function stairPose(q,seconds,back){
  const t=clamp(seconds/down),u=ease(back?1-t:t),s=SAIMOCHI_SEAT;
  const [x,z]=offset(q,s.x*(1-u),mix(s.z,-3.72,u));
  const step=ease((u-.33)/.67),foot=onFoot(...rear,parkYaw,'walking').y;
  const seated=1-ease(u/.29);
  return {x,z,y:mix(q.y+s.y,foot,step),yaw:parkYaw+turn(s.yaw,back?0:PI,1-seated),seated,
    phase:back?'board':'dismount',pace:.75*(1-seated),dip:0,hands:0};
}
function personPose(q){
  const t=q.phase;
  if(t<arrive || t>=turnCart)return {phase:'seated',pace:0,dip:0,hands:0};
  if(t<walk)return stairPose(q,t-arrive,false);
  if(t<unload)return crossing(approach,t-walk,'approach');
  if(t<prayerStart)return onFoot(...prayer,shrineYaw,'wait');
  if(t<leaveGate){
    const a=t-prayerStart;
    const bow=(start,length)=>sin(PI*clamp((a-start)/length))**2;
    return onFoot(...prayer,shrineYaw,'pray',0,.59*max(bow(.35,1.95),bow(2.55,1.32),bow(7.64,1.95)),
      ease((a-2.8)/1.3)*(1-ease((a-7.25)/.7)));
  }
  if(t<restStart)return walking(restWalk,(t-leaveGate)/(restStart-leaveGate),'to-rest');
  if(t<walkBack)return onFoot(...rest,ISE_SHRINE.yaw-.7,'rest');
  if(t<stepUp)return crossing(reverseApproach,t-walkBack,'return-to-carriage',true);
  return stairPose(q,t-stepUp,true);
}

function ridingPlace(q,lateral,along){
  const [x,z]=offset(q,lateral,along);
  if(!q.moving)return onFoot(x,z,q.yaw,'procession');
  const returning=q.phase>=returnStart;
  const d=q.distance+along*(returning?-1:1);
  const road=routePoint(SAIMOCHI_ROUTE,d),yaw=roadYaw(road.distance)+(returning?PI:0);
  const [rx,rz]=offset(road,lateral,(d-road.distance)*(returning?-1:1),yaw);
  const f=ease(min(q.distance,SAIMOCHI_ROUTE.length-q.distance)/18);
  return onFoot(mix(x,rx,f),mix(z,rz,f),turn(q.yaw,yaw,f),'procession',q.pace);
}
function chestPose(q,station){
  const t=q.phase;
  const withCart=t<walk || t>=stepUp;
  const going=t>=walk && t<unload,coming=t>=walkBack && t<stepUp;
  let position,lift=1,serving=false;
  if(withCart)position=ridingPlace(q,0,station.along);
  else if(going||coming){
    position=crossing(station.route,t-(going?walk:walkBack),'carrying',coming);
  }else{
    const down=ease((t-unload)/2.4),up=ease((t-(walkBack-2.4))/2.4);
    lift=1-down+up;
    serving=t>=prayerStart && t<load;
    position=onFoot(...station.pad,station.routeYaw,'station');
  }
  const {x,y,z,yaw,pace}=position;
  return {id:station.id,x,y:y+lift*carryHeight,z,yaw,pace,carried:withCart||going||coming||lift>.001,serving};
}
function memberPose(q,member,chests){
  const t=q.phase,withCart=t<arrive || t>=turnCart;
  if(member.role==='guard'){
    if(withCart)return ridingPlace(q,member.lateral,member.along);
    if(t<walk || t>=stepUp){
      const back=t>=stepUp;
      return walking(guardWalk,back?(t-stepUp)/down:(t-arrive)/down,'guard',back);
    }
    return still(guardPost,parkPoint(2),'guard');
  }
  if(member.carrier){
    const [index,end]=member.carrier,chest=chests[index];
    const transitioning=t>=unload && t<walkBack;
    if(!transitioning){
      const direction=t>=walkBack && t<stepUp?-1:1;
      const side=member.side*direction,along=end*SAIMOCHI_CARRY_SPAN/2*direction;
      return {...onFoot(...offset(chest,side*carrySide,along),chest.yaw,'carrying',chest.pace,0,1),side};
    }
    if(t<prayerStart){
      if(t<unload+2.4)return still(member.nearPad,stations[index].pad,'lowering');
      return walking(member.toPrayer,(t-unload-2.4)/(setDown-2.4),'taking-station');
    }
    if(t>=load){
      if(t>=walkBack-2.4)return still(member.nearPad,stations[index].pad,'lifting');
      return walking(member.toPrayer,(t-load)/(setDown-2.4),'returning-to-chest',true);
    }
    if(member.role!=='escort')return still(member.prayer,gather,'serving');
  }else{
    if(withCart || t<walk || t>=stepUp)return ridingPlace(q,member.lateral,member.along);
    if(t<unload)return crossing(member.route,t-walk,'approach');
    if(t>=walkBack)return crossing(member.route,t-walkBack,'return-to-carriage',true);
  }
  if(t<leaveGate || t>=load)return still(member.prayer,prayer,'escort');
  if(t<restStart)return walking(member.toRest,(t-leaveGate)/(restStart-leaveGate),'to-rest');
  if(t<leaveRest)return still(member.rest,rest,'escort');
  return walking(member.toRest,(t-leaveRest)/gatherTime,'gathering',true);
}

export function saimochiPose(worldMinute,cart=carriagePose(null,0,saimochiCarriagePose(worldMinute))) {
  const minute=(cart.minute%DAY_MINUTES+DAY_MINUTES)%DAY_MINUTES;
  const lit=minute>=19*60 || minute<6*60;
  const chests=stations.map(station=>chestPose(cart,station));
  const attendants=party.map(member=>{
    const p=memberPose(cart,member,chests),chest=member.carrier&&chests[member.carrier[0]];
    return {...p,id:member.id,role:member.role,side:p.side??member.side,lit,
      chestId:chest?.id,carrying:p.phase==='carrying'?chest.id:null,serviceReady:p.phase==='serving'};
  });
  return {cart,person:personPose(cart),attendants,chests};
}
