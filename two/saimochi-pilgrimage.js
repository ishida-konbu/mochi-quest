import { ROADS, groundHeight, terrainHeight } from './terrain.js';
import { MARKET_HIGHWAYS } from './market-highways.js';
import { cartPosition, measureRoute } from './trade-routes.js';
import { carriagePose } from './traveller-positions.js';
import { ISE_CARRIAGE_STOP, ISE_PRAYER } from './ise-landscape.js';
import { ISE_SHRINE, iseShrinePoint } from './ise-shrine-layout.js';

const { atan2, cos, sin, min, max, PI }=Math;
const speed=1.65, runup=5, footSpeed=1.38, shrineYaw=ISE_SHRINE.yaw+PI;
export const SAIMOCHI_SEAT={x:.12,y:1.56,z:-.46,yaw:.57};
export const SAIMOCHI_REST=iseShrinePoint(-4.85,21.7);
const footGround=(x,z)=>groundHeight(x,z,terrainHeight(x,z)+1.15);
const clamp=t=>min(1,max(0,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t;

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
function local(x,z){const p=iseShrinePoint(x,z);return [p.x,p.z];}
const capital=MARKET_HIGHWAYS.find(r=>r.id==='kyoto-spring').points;
const paddy=ROADS.find(r=>samePoint(r.points[0],[156,105]) && samePoint(r.points.at(-1),[144,-107])).points;
const dawn=ROADS.find(r=>samePoint(r.points[0],[156,105]) && samePoint(r.points.at(-1),[311,173])).points;
const ise=ROADS.find(r=>r.id==='ise-approach').points;
const coastKnots=dawn.slice(0,nearestIndex(dawn,290,182)+1);
const shrineRoad=ise.slice(0,nearestIndex(ise,ISE_CARRIAGE_STOP.x,ISE_CARRIAGE_STOP.z)+1);
export const SAIMOCHI_ROUTE=joinRoads(capital.slice(5),paddy.slice().reverse(),coastKnots,shrineRoad,
  [[ISE_CARRIAGE_STOP.x,ISE_CARRIAGE_STOP.z]]);

const rear=local(0,41.72);
const prayer=[ISE_PRAYER.x,ISE_PRAYER.z],rest=[SAIMOCHI_REST.x,SAIMOCHI_REST.z];
const shrineWalk=measureRoute([rear,local(-3.2,41.9),local(-3.8,38.1),local(-3.05,30.1),
  local(-1.5,23.2),local(0,20.3),prayer]);
const restWalk=measureRoute([prayer,local(0,16),local(-1.3,19.6),rest]);
const returnWalk=measureRoute([rest,local(-2.65,23.2),local(-3.05,30.1),local(-3.8,38.1),local(-3.2,41.9),rear]);
const travel=SAIMOCHI_ROUTE.length/speed+runup, down=5.4, pray=10, restTime=24, pivot=10;
const arrive=travel, walk=arrive+down, prayerStart=walk+shrineWalk.length/footSpeed;
const leaveGate=prayerStart+pray, restStart=leaveGate+restWalk.length/footSpeed;
const leaveRest=restStart+restTime, stepUp=leaveRest+returnWalk.length/footSpeed;
const turnCart=stepUp+down, returnStart=turnCart+pivot, home=returnStart+travel, period=home+pivot;
export const SAIMOCHI_TIMES={arrive,walk,prayer:prayerStart,leaveGate,rest:restStart,leaveRest,
  stepUp,turnCart,return:returnStart,home,period};

function tripDistance(t) {
  if(t<runup)return .5*speed*t*t/runup;
  if(t>travel-runup)return SAIMOCHI_ROUTE.length-.5*speed*(travel-t)**2/runup;
  return speed*(t-runup/2);
}
function travelBearing(distance) {
  const a=cartPosition(SAIMOCHI_ROUTE,max(0,distance-3),1);
  const b=cartPosition(SAIMOCHI_ROUTE,min(SAIMOCHI_ROUTE.length,distance+3),1);
  return atan2(b.x-a.x,b.z-a.z);
}
function phaseTime(time){const phase=time%period;return phase<0?phase+period:phase;}
// This itinerary shares the journey clock with the other travellers. Only the
// terrain fit needs to run after the carriage enters the camera's neighbourhood.
export function saimochiCarriagePose(time) {
  const phase=phaseTime(time),going=phase<arrive,returning=phase>=returnStart && phase<home;
  const elapsed=going?phase:phase-returnStart;
  const along=going||returning ? tripDistance(elapsed) : SAIMOCHI_ROUTE.length;
  const distance=phase>=home ? 0 : returning ? SAIMOCHI_ROUTE.length-along : along;
  const q=cartPosition(SAIMOCHI_ROUTE,distance,1);
  const byRoad=travelBearing(distance),endBlend=ease(1-(SAIMOCHI_ROUTE.length-distance)/14);
  const bearing=turn(byRoad,shrineYaw,endBlend);
  const spin=phase>=home ? PI*(1-ease((phase-home)/pivot))
    : phase>=turnCart ? PI*ease((phase-turnCart)/pivot) : 0;
  const pace=going||returning ? min(1,elapsed/runup,(travel-elapsed)/runup) : 0;
  return {...q,bearing,yaw:bearing+spin,moving:pace>0,pace,phase,
    travelled:2*SAIMOCHI_ROUTE.length*Math.floor(time/period)+(phase>=home?2*SAIMOCHI_ROUTE.length:returning?SAIMOCHI_ROUTE.length+along:along)};
}

function onFoot(x,z,yaw,phase,pace=0,dip=0,hands=0){
  return {x,z,y:footGround(x,z),yaw,phase,pace,dip,hands};
}
function walking(route,t,label){
  const distance=min(route.length,t*footSpeed);
  const q=cartPosition(route,distance,1);
  const before=cartPosition(route,max(0,distance-.36),1);
  const after=cartPosition(route,min(route.length,distance+.36),1);
  return onFoot(q.x,q.z,atan2(after.x-before.x,after.z-before.z),label,1);
}
function stairPose(q,time,back){
  const t=clamp(time/down),u=ease(back?1-t:t);
  const s=SAIMOCHI_SEAT;
  const z=s.z+(-3.72-s.z)*u,x=s.x*(1-u);
  const p=iseShrinePoint(-x,38-z);
  const step=ease((u-.33)/.67);
  const foot=footGround(...rear),y=foot+(q.y+s.y-foot)*(1-step);
  const seated=1-ease(u/.29);
  const yaw=shrineYaw+turn(s.yaw,back?0:PI,1-seated);
  return {...p,y,yaw,seated,phase:back?'board':'dismount',pace:.75*(1-seated),dip:0,hands:0};
}
export function saimochiPose(time,cart=carriagePose(null,time,saimochiCarriagePose(time))) {
  const t=cart.phase;
  let person;
  if(t<arrive || t>=turnCart)person={phase:'seated',pace:0,dip:0,hands:0};
  else if(t<walk)person=stairPose(cart,t-arrive,false);
  else if(t<prayerStart)person=walking(shrineWalk,t-walk,'approach');
  else if(t<leaveGate){
    const a=t-prayerStart;
    const bow=(start,length)=>Math.sin(PI*clamp((a-start)/length))**2;
    person=onFoot(...prayer,shrineYaw,'pray',0,.59*max(bow(.35,1.95),bow(2.55,1.32),bow(7.64,1.95)),
      ease((a-2.8)/1.3)*(1-ease((a-7.25)/.7)));
  }else if(t<restStart)person=walking(restWalk,t-leaveGate,'to-rest');
  else if(t<leaveRest)person=onFoot(...rest,ISE_SHRINE.yaw-.7,'rest');
  else if(t<stepUp)person=walking(returnWalk,t-leaveRest,'return-to-carriage');
  else person=stairPose(cart,t-stepUp,true);
  return {cart,person};
}
