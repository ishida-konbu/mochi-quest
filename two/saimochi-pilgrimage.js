import { ROADS, groundHeight, terrainHeight, terrainContactHeight } from './terrain.js';
import { MARKET_HIGHWAYS } from './market-highways.js';
import { cartPosition, measureRoute } from './trade-routes.js';
import { carriageGroundHeight, carriagePose } from './traveller-positions.js';
import { ISE_BRIDGE_TORII } from './ise-bridge-torii-layout.js';
import { ISE_PRAYER, onIseBridge } from './ise-landscape.js';
import { ISE_SHRINE, iseShrinePoint } from './ise-shrine-layout.js';
import { DAY_MINUTES, INITIAL_WORLD_MINUTE, SECONDS_PER_MINUTE } from './world-clock.js';
import { inGoshoEstate } from './gosho-layout.js';
import { SAIMOCHI_BED_TRANSITION, saimochiBedPose, saimochiBedroomRoute, saimochiEstateLeisure } from './saimochi-estate-rest.js';
import { estateFooting, estateFootpath, SAIMOCHI_ESTATE_ARRIVAL, SAIMOCHI_ESTATE_DEPARTURE, SAIMOCHI_HOME,
  SAIMOCHI_HOME_BINS, SAIMOCHI_HOME_ESCORT, SAIMOCHI_OX_REST } from './saimochi-estate-travel.js';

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
const sharedRoad=joinRoads(capital,paddy.slice().reverse(),coastKnots,beforeBridge,[[SAIMOCHI_PARK.x,SAIMOCHI_PARK.z]]);
export const SAIMOCHI_ROUTE=joinRoads(SAIMOCHI_ESTATE_DEPARTURE,sharedRoad.points);
export const SAIMOCHI_RETURN_ROUTE=joinRoads(sharedRoad.points.slice().reverse(),SAIMOCHI_ESTATE_ARRIVAL);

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

const homePoint=(along,lateral=0)=>offset(SAIMOCHI_HOME,lateral,along);
const homeSteps=homePoint(-3.72), homePersonRoute=saimochiBedroomRoute(homeSteps);
const cabinetRoutes=stations.map((s,i)=>estateFootpath(homePoint(s.along),i===0?1.65:-1.65,SAIMOCHI_HOME_BINS[i],true));
const homeMemberRoutes=party.map((member,i)=>{
  const seat=SAIMOCHI_HOME_ESCORT[i];
  if(!member.carrier)return estateFootpath(homePoint(member.along,member.lateral),[0,0,1.05,.55,0,0,-2.3,-.78][i],seat,false,i===2?-850.45:-851.65);
  const [index,end]=member.carrier, route=cabinetRoutes[index], [x,z]=route.points.at(-1);
  const yaw=bearing(route.points.at(-2),[x,z]);
  const begin=offset({x,z,yaw},member.side*carrySide,end*SAIMOCHI_CARRY_SPAN/2);
  return joinRoads([begin,seat]);
});
const oxRoute=measureRoute([homePoint(3.78),[117.8,-859.1],[118.8,-861.6],[SAIMOCHI_OX_REST.x,SAIMOCHI_OX_REST.z]]);
const homeMemberDelay=[0,0,8.5,3.4,0,0,3.6,5.1];
const homeWalkTime=max(...cabinetRoutes.map(r=>r.length/footSpeed),
  ...homeMemberRoutes.flatMap((r,i)=>party[i].carrier?[]:[r.length/footSpeed+homeMemberDelay[i]]));
const travel=SAIMOCHI_ROUTE.length/speed+runup, returnTravel=SAIMOCHI_RETURN_ROUTE.length/speed+runup;
const down=6.4, setDown=8, pray=10, restTime=108, pivot=12;
const homeSettle=down+homeWalkTime, homeStoreroom=homeSettle+9;
const bedBegin=down+homePersonRoute.length/footSpeed;
const homeRest=max(homeStoreroom,bedBegin+SAIMOCHI_BED_TRANSITION);
const arrive=travel, walk=arrive+down;
const partyRoutes=[approach,reverseApproach,...stations.map(s=>s.route),...party.flatMap(a=>a.route?[a.route]:[])];
const walkTime=max(...partyRoutes.map(r=>r.length))/footSpeed;
const unload=walk+walkTime, prayerStart=unload+setDown, leaveGate=prayerStart+pray;
const restStart=leaveGate+restWalk.length/footSpeed, leaveRest=restStart+restTime;
const gatherTime=max(...party.filter(a=>a.role==='escort').map(a=>a.toRest.length))/footSpeed;
const load=leaveRest+gatherTime, walkBack=load+setDown, stepUp=walkBack+walkTime;
const turnCart=stepUp+down, returnStart=turnCart+pivot, home=returnStart+returnTravel;
export const SAIMOCHI_TIMES={arrive,walk,unload,prayer:prayerStart,leaveGate,rest:restStart,leaveRest,
  load,walkBack,stepUp,turnCart,return:returnStart,home,homeRest:home+homeRest};

// The estate doors have a daylight opening. The dawn outing leaves before
// dusk and takes the night road slowly, then makes an earlier evening return.
const morning=8*60, night=DAY_MINUTES+22*60, circuit=3*DAY_MINUTES;
const morningRide=(morning+DAY_MINUTES-(18*60+18))*SECONDS_PER_MINUTE;
const morningReturn=(18*60+30-morning)*SECONDS_PER_MINUTE-(returnStart-arrive);
const schedule=[{visit:'morning',at:morning,ride:morningRide,returnRide:morningReturn},
  {visit:'night',at:night,ride:travel,returnRide:returnTravel}];
const starts=schedule.map(s=>s.at-(s.ride+homeRest)/SECONDS_PER_MINUTE);
export function saimochiItinerary(worldMinute){
  const minute=Number.isFinite(worldMinute)?worldMinute:INITIAL_WORLD_MINUTE;
  const cycle=Math.floor((minute-starts[0])/circuit);
  const second=minute-cycle*circuit>=starts[1];
  const entry=schedule[Number(second)],arrivalMinute=cycle*circuit+entry.at;
  const departureMinute=arrivalMinute-entry.ride/SECONDS_PER_MINUTE;
  const returnMinute=arrivalMinute+(returnStart-arrive)/SECONDS_PER_MINUTE;
  const homeMinute=returnMinute+entry.returnRide/SECONDS_PER_MINUTE;
  const arriving=(minute-arrivalMinute)*SECONDS_PER_MINUTE;
  let phase=arrive+arriving;
  if(minute<departureMinute)phase=(minute-departureMinute)*SECONDS_PER_MINUTE;
  else if(minute<arrivalMinute)phase=(1+arriving/entry.ride)*travel;
  else if(minute>=returnMinute && minute<homeMinute)phase=returnStart+(minute-returnMinute)*SECONDS_PER_MINUTE/entry.returnRide*returnTravel;
  else if(minute>=homeMinute)phase=home+(minute-homeMinute)*SECONDS_PER_MINUTE;
  const nextPrepareMinute=cycle*circuit+(second?circuit+starts[0]:starts[1]);
  return {minute,arrivalMinute,departureMinute,returnMinute,homeMinute,nextPrepareMinute,visit:entry.visit,
    visitId:Math.floor(arrivalMinute/DAY_MINUTES),phase,trip:cycle*2+Number(second)};
}
function tripDistance(t,length,duration) {
  if(t<runup)return .5*speed*t*t/runup;
  if(t>duration-runup)return length-.5*speed*(duration-t)**2/runup;
  return speed*(t-runup/2);
}
function routePoint(route,distance){return cartPosition(route,min(route.length,max(0,distance)),1);}
function routeBearing(route,distance,span=3) {
  const a=routePoint(route,distance-span),b=routePoint(route,distance+span);
  return atan2(b.x-a.x,b.z-a.z);
}
function roadYaw(route,distance,returning){
  const end=route.length-distance,startYaw=returning?parkYaw+PI:SAIMOCHI_HOME.yaw;
  const endYaw=returning?SAIMOCHI_HOME.yaw:parkYaw;
  const heading=turn(routeBearing(route,distance),startYaw,ease(1-distance/(returning?16:5)));
  return turn(heading,endYaw,ease(1-end/(returning?6:16)));
}
export function saimochiCarriagePose(worldMinute) {
  const trip=saimochiItinerary(worldMinute),{phase}=trip;
  const going=phase>=0 && phase<arrive,returning=phase>=returnStart;
  const route=returning?SAIMOCHI_RETURN_ROUTE:SAIMOCHI_ROUTE;
  const duration=returning?returnTravel:travel,elapsed=returning?phase-returnStart:phase;
  const riding=going || returning && phase<home;
  const distance=riding?tripDistance(elapsed,route.length,duration):phase<0?0:route.length;
  const q=routePoint(route,distance),heading=roadYaw(route,distance,returning);
  const spin=phase>=turnCart && !returning?PI*ease((phase-turnCart)/pivot):0;
  const pace=riding?min(1,elapsed/runup,(duration-elapsed)/runup):0;
  const tripLength=SAIMOCHI_ROUTE.length+SAIMOCHI_RETURN_ROUTE.length;
  const estate=phase<0 || phase>=home;
  return {...q,...trip,bearing:heading,yaw:heading+spin,returning,moving:pace>0,pace,estate,
    steps:phase>=arrive && phase<turnCart || estate && Math.abs(phase<0?phase:phase-home)<down,
    travelled:trip.trip*tripLength+(returning?SAIMOCHI_ROUTE.length:0)+distance};
}

function onFoot(x,z,yaw,phase,pace=0,dip=0,hands=0){
  const feet=onIseBridge(x,z)?groundHeight(x,z):max(carriageGroundHeight(x,z)-.08,groundHeight(x,z,terrainHeight(x,z)+1.15));
  return {x,z,y:feet,yaw,phase,pace,dip,hands};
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
function stairPose(q,seconds,back,rearPoint=rear,footing=onFoot(...rearPoint,q.yaw,'walking').y){
  const t=clamp(seconds/down),u=ease(back?1-t:t),s=SAIMOCHI_SEAT;
  const [x,z]=offset(q,s.x*(1-u),mix(s.z,-3.72,u));
  const step=ease((u-.33)/.67);
  const seated=1-ease(u/.29);
  return {x,z,y:mix(q.y+s.y,footing,step),yaw:q.yaw+turn(s.yaw,back?0:PI,1-seated),seated,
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
  const route=q.returning?SAIMOCHI_RETURN_ROUTE:SAIMOCHI_ROUTE,d=q.distance+along;
  const road=routePoint(route,d),yaw=roadYaw(route,road.distance,q.returning);
  const [rx,rz]=offset(road,lateral,d-road.distance,yaw);
  const f=ease(min(q.distance,route.length-q.distance)/18);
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

function homeWalking(route,elapsed,back,label,delay=down){
  const duration=route.length/footSpeed;
  const progress=clamp((elapsed-delay)/duration);
  const p=walking(route,progress,label,false,SAIMOCHI_HOME.yaw);
  return {...p,y:estateFooting(p.x,p.z),yaw:p.yaw+(back?PI:0)};
}
function homeStand(x,z,yaw,phase){
  return {x,z,y:estateFooting(x,z),yaw,phase,pace:0,dip:0,hands:0};
}
function estatePoses(cart){
  const back=cart.phase<0,t=back?-cart.phase:cart.phase-home;
  let person;
  if(t<down)person=stairPose(cart,back?down-t:t,back,homeSteps,estateFooting(...homeSteps));
  else if(t<bedBegin)person=homeWalking(homePersonRoute,t,back,'estate-walk');
  else person=saimochiBedPose(t-bedBegin);
  const leisure=!back && t>=homeRest ? saimochiEstateLeisure(t-homeRest,(cart.nextPrepareMinute-cart.minute)*SECONDS_PER_MINUTE) : null;
  const chests=stations.map((station,i)=>{
    const route=cabinetRoutes[i],onGround=t>=homeSettle+2.7;
    const p=homeWalking(route,t,back && t<homeSettle,'estate-carry');
    return {id:station.id,...p,y:p.y+carryHeight*(1-ease((t-homeSettle)/2.7)),carried:!onGround,serving:false};
  });
  const attendants=party.map((member,i)=>{
    if(leisure)return leisure[i];
    const route=homeMemberRoutes[i],seat=SAIMOCHI_HOME_ESCORT[i];
    if(!member.carrier)return t>=homeSettle?homeStand(...seat,0,'estate-rest'):homeWalking(route,t,back,'estate-walk',down+homeMemberDelay[i]);
    const [index,end]=member.carrier,chest=chests[index];
    if(t<homeSettle){
      const sign=back?-1:1,side=member.side*sign;
      const p=homeStand(...offset(chest,side*carrySide,sign*end*SAIMOCHI_CARRY_SPAN/2),chest.yaw,'carrying');
      return {...p,pace:chest.pace,hands:1,side};
    }
    if(t<homeSettle+2.7)return homeStand(...route.points[0],chest.yaw,back?'lifting':'lowering');
    if(t<homeStoreroom)return homeWalking(route,t,back,'estate-walk',homeSettle+2.7);
    return homeStand(...seat,0,'estate-rest');
  });
  const oxTime=max(0,t-down);
  const ox=t<down?null:oxTime<oxRoute.length/footSpeed?homeWalking(oxRoute,oxTime,back,'estate-ox',0)
    :homeStand(SAIMOCHI_OX_REST.x,SAIMOCHI_OX_REST.z,SAIMOCHI_OX_REST.yaw,'estate-ox');
  if(ox)ox.stride=min(oxRoute.length,oxTime*footSpeed);
  return {person,chests,attendants,ox};
}

export function saimochiPose(worldMinute,cart=carriagePose(null,0,saimochiCarriagePose(worldMinute))) {
  const minute=(cart.minute%DAY_MINUTES+DAY_MINUTES)%DAY_MINUTES;
  const lit=minute>=19*60 || minute<6*60;
  const estate=cart.estate?estatePoses(cart):null;
  const chests=estate?.chests??stations.map(station=>chestPose(cart,station));
  const attendants=party.map((member,i)=>{
    const p=estate?.attendants[i]??memberPose(cart,member,chests),chest=member.carrier&&chests[member.carrier[0]];
    const lantern=!cart.estate && !inGoshoEstate(p.x,p.z);
    return {...p,id:member.id,role:member.role,side:p.side??member.side,lantern,lit:lantern&&lit,
      chestId:chest?.id,carrying:p.phase==='carrying'?chest.id:null,serviceReady:p.phase==='serving'};
  });
  return {cart,person:estate?.person??personPose(cart),attendants,chests,ox:estate?.ox??null};
}
