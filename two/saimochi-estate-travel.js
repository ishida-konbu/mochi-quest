import { GOSHO_GATE, GOSHO_HALL, GOSHO_STAIR, GOSHO_VERANDA, goshoDeckHeight, goshoStairs } from './gosho-layout.js';
import { groundHeight, terrainContactHeight, terrainHeight } from './terrain.js';
import { measureRoute } from './trade-routes.js';

const {PI,cos,sin}=Math;
const segment=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n));
const streetTurn=segment(12,f=>[232+8*sin(f*PI/2),-840-8*cos(f*PI/2)]);
const street=[[140,-848],[181,-848],[214,-848],...streetTurn,[240,-828],[240,-821]];
const {x:gateX,z:gateZ}=GOSHO_GATE;
export const SAIMOCHI_HOME={x:112,z:gateZ-11,yaw:PI/2};
export const SAIMOCHI_HOME_REST=GOSHO_VERANDA;
export const SAIMOCHI_OX_REST={x:117.2,z:-863.25,yaw:2.9};
const yardEast=segment(14,t=>{
  const u=1-t;
  const {x,z}=SAIMOCHI_HOME;
  return [u**3*x+3*u*u*t*116+3*u*t*t*116+t**3*123,
    u**3*z+3*u*u*t*z+3*u*t*t*gateZ+t**3*gateZ];
});
const yardTurn=segment(18,f=>[SAIMOCHI_HOME.x-5.5*sin(f*PI),gateZ-5.5+5.5*cos(f*PI)]);
export const SAIMOCHI_ESTATE_DEPARTURE=[...yardEast,[gateX,gateZ],...street];
export const SAIMOCHI_ESTATE_ARRIVAL=[...street.slice().reverse(),[gateX,gateZ],...yardTurn];
export const SAIMOCHI_HOME_BINS=[[89,-864.82],[72,-864.82]];
export const SAIMOCHI_HOME_ESCORT=[89.2,90.55,84.8,87.95,72.4,73.9,69.8,71.1].map(x=>[x,-863.95]);

export function estateFootpath(start,lane,target,packed=false,verge=-851.65){
  const {x,front,back}=GOSHO_STAIR;
  const east=start[0]>115;
  const steps=[...(lane===0?[[start[0]-2.15,start[1]]]:[]),
    east?[Math.max(start[0],119),-855.30]:[start[0]-3.1,-855.65],
    [101+lane,verge],[x+lane+8,verge],[x+lane,front+.42],
    [x+lane,packed?target[1]:target[1]+.52],
    packed?[target[0]+Math.sign(x+lane-target[0])*1.4,target[1]]:[target[0],target[1]+.52]];
  return measureRoute([start,...steps,target].filter((p,i,points)=>!i ||
    Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>.003));
}

const deck=goshoDeckHeight(terrainContactHeight), stairs=goshoStairs(terrainContactHeight,deck);
export function estateFooting(x,z){
  const hall=GOSHO_HALL, step=GOSHO_STAIR;
  if(Math.abs(x-hall.x)<hall.width/2 && Math.abs(z-hall.z)<hall.depth/2+.001)return deck;
  if(Math.abs(x-step.x)<step.width/2 && z>=step.back && z<=step.front){
    const tread=Math.floor((step.front-z)/(step.front-step.back)*stairs.length);
    return stairs[Math.min(stairs.length-1,tread)].top;
  }
  return groundHeight(x,z,terrainHeight(x,z)+.8);
}
