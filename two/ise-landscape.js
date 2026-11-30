import { ISE_ARRIVAL, ISE_COURT, ISE_SHRINE, iseShrinePoint } from './ise-shrine-layout.js';
import { WATER_Y } from './geography.js';

const {abs,cos,sin,hypot,min,max,exp}=Math;
const clamp01=t=>min(1,max(0,t));
function smooth(a,b,x) {
  const t=clamp01((x-a)/(b-a));
  return t*t*(3-2*t);
}
export const ISE_NAME='常若の餅宮';
export const ISE_PRAYER=iseShrinePoint(0,13.1);
export const ISE_CARRIAGE_STOP=iseShrinePoint(0,38);
const renewalSide=47;
export const ISE_RENEWAL=iseShrinePoint(renewalSide,ISE_COURT.z);
const lobes=[
  [348,296,83,81],[396,394,127,155],[481,491,160,158],
  [336,586,154,121],[455,615,135,115],[587,600,199,165],
  [653,668,211,169],[752,728,218,180],[843,815,210,161],[918,813,172,144],
];
export function iseShore(x,z) {
  if(x<185 || x>1160 || z<170 || z>1050)return -Infinity;
  const erosion=3.1*sin(x*.048+z*.025)+2.4*cos(z*.057-x*.039)+1.5*sin(x*.091-z*.084);
  let shore=-Infinity;
  for(const [u,v,w,d] of lobes){
    const margin=(1-hypot((x-u)/w,(z-v)/d))*min(w,d)+erosion;
    const overlap=max(0,1-abs(shore-margin)/23);
    shore=max(shore,margin)+5*overlap*overlap;
  }
  // Taper the new land into the working beach at the sunrise inlet.
  shore-=72*(1-smooth(246,326,z));
  // Leave the south-facing river mouth open between the old and new coasts.
  if(x<625 && z>725){
    const inlet=(hypot((x-488)/78,(z-823)/78)-1)*57;
    shore=min(shore,inlet);
  }
  return shore;
}
export const ISE_RIVER = {head:520, mouth:773};
export const iseRiverX = z => 471 + .13*(z-665) + 15*sin((z-665)*.023) + 4.5*sin((z-665)*.051);
export const iseRiverHalfWidth = z => (6.4+1.28*cos(z*.045)+3.15*smooth(735,765,z))*smooth(520,537,z);
export const iseRiverLevel = z => WATER_Y + 9.7*(1-smooth(520,773,z));
export const ISE_BRIDGE = {x:iseRiverX(657),z:657,width:5.3,length:22,yaw:Math.PI/2};
export const ISE_DECK = iseRiverLevel(ISE_BRIDGE.z)+1.93;
export const onIseBridge = (x,z) => abs(x-ISE_BRIDGE.x)<=ISE_BRIDGE.length/2+.08 && abs(z-ISE_BRIDGE.z)<ISE_BRIDGE.width/2;
const bridgeEnd = ISE_BRIDGE.x+ISE_BRIDGE.length/2;
const eastApproach=[
  [bridgeEnd,657,ISE_DECK],[491,657,7.25],[531,675,8.9],[578,708,12.6],[622,755,16.3],[668,796,18.1],
  [716,832,16.4],[758,851,13.35],[784,859,12.1],
  [ISE_CARRIAGE_STOP.x,ISE_CARRIAGE_STOP.z,12],[ISE_ARRIVAL.x,ISE_ARRIVAL.z,12],
];
export const ISE_ROAD = {id:'ise-approach',destination:ISE_NAME,origin:'初日の出の浦',width:4.6,knots:[
  [290,182],[287,212],[280,250],[280,289],[285,327],[288,365],[288,405],
  [289,447],[292,483],[303,517],[316,548],[338,580],[360,607],[380,632],[401,657],
  [ISE_BRIDGE.x-23,657],[ISE_BRIDGE.x-11,657],...eastApproach.map(([x,z])=>[x,z]),
]};

export function iseWaterAt(x,z) {
  if(z<=ISE_RIVER.head || z>=ISE_RIVER.mouth || x<431 || x>520)return -Infinity;
  return abs(x-iseRiverX(z))<iseRiverHalfWidth(z) ? iseRiverLevel(z) : -Infinity;
}
export function iseDistrictAt(x,z) {
  return x>345 && z>486 && z<1005 && iseShore(x,z)>2;
}
export function onIseSacredGround(x,z,pad=0) {
  if(x+pad<bridgeEnd-.1 || z+pad<500 || z-pad>1005 || x-pad>1110)return false;
  return iseShore(x,z)>-pad;
}
export function iseShrineLocal(x,z) {
  const dx=x-ISE_SHRINE.x,dz=z-ISE_SHRINE.z,c=cos(ISE_SHRINE.yaw),s=sin(ISE_SHRINE.yaw);
  return [dx*c-dz*s,dx*s+dz*c];
}
export function inIseSanctum(x,z,pad=0){
  if(abs(x-ISE_SHRINE.x)>30+pad || abs(z-ISE_SHRINE.z)>30+pad)return false;
  const [u,v]=iseShrineLocal(x,z);
  return abs(u)<17.05+pad && v> -14.98-pad && v<10.94+pad;
}
export const iseReservedModes=new Set(['habutae','kinako','dango']);
const gradeSegments=eastApproach.slice(1).map(([x,z,y],i)=>{
  const [u,v,h]=eastApproach[i],dx=x-u,dz=z-v;
  return {x:u,z:v,y:h,dx,dz,dy:y-h,inverse:1/(dx*dx+dz*dz)};
});
function approachGrade(x,z,ground) {
  if(x<bridgeEnd || x>836 || z<633 || z>882)return ground;
  let best=19**2,level=ground;
  for(const p of gradeSegments){
    const t=clamp01(((x-p.x)*p.dx+(z-p.z)*p.dz)*p.inverse);
    const squared=(x-p.x-t*p.dx)**2+(z-p.z-t*p.dz)**2;
    if(squared<best){best=squared;level=p.y+t*p.dy;}
  }
  return ground+(level-ground)*(1-smooth(4.2,19,Math.sqrt(best)));
}
export function iseTerrain(x,z,native,shore) {
  if(shore< -19)return native;
  const grove=(u,v,rx,rz)=>exp(-(((x-u)/rx)**2+((z-v)/rz)**2));
  const ridge=18*grove(548,549,103,50)+29*grove(679,625,119,82)+24*grove(822,723,103,62)
    +15*grove(945,844,87,90)+15*grove(751,893,96,46)+7*grove(372,573,101,56)
    +3*sin(x*.035+z*.021)*cos(z*.029);
  const rise=(5.4+5.1*smooth(437,535,z)+ridge)*smooth(235,335,x);
  let y=max(native,-2+(rise+2)*smooth(-10,22,shore)*smooth(195,248,z));
  const plaza=hypot(x-ISE_SHRINE.x,z-ISE_SHRINE.z);
  if(plaza<58)y=12+(y-12)*smooth(37,58,plaza);
  if(hypot(x-ISE_RENEWAL.x,z-ISE_RENEWAL.z)<43){
    const [u,v]=iseShrineLocal(x,z);
    const edge=max(abs(u-renewalSide)-ISE_COURT.width/2,abs(v-ISE_COURT.z)-ISE_COURT.depth/2);
    y=12+(y-12)*smooth(2,19,edge);
  }
  if(z>514 && z<ISE_RIVER.mouth+12 && x>411 && x<543){
    const w=iseRiverHalfWidth(z),distance=abs(x-iseRiverX(z));
    const water=iseRiverLevel(z),bed=water-1.65-.5*sin(z*.16)**2;
    const bank=bed+(water-bed)*smooth(.36,1,distance/max(1,w))+max(0,distance-w)*.34;
    const blend=(1-smooth(w+3,w+26,distance))*smooth(515,531,z)*(1-smooth(770,785,z));
    y+=(min(y,bank)-y)*blend;
  }
  if(x>389 && x<507 && abs(z-657)<13){
    const distance=abs(x-ISE_BRIDGE.x);
    const ramp=1-smooth(18,54,distance);
    const bank=smooth(7,10,distance);
    y+=(ISE_DECK-y)*ramp*bank*(1-smooth(3,13,abs(z-657)));
  }
  return approachGrade(x,z,y);
}

// The precinct is a vertical exclusion area, irrespective of height or mode.
export function clipIseSanctum(x,z,nextX,nextZ,pad=0) {
  if(min(x,nextX)>ISE_SHRINE.x+30+pad || max(x,nextX)<ISE_SHRINE.x-30-pad ||
    min(z,nextZ)>ISE_SHRINE.z+30+pad || max(z,nextZ)<ISE_SHRINE.z-30-pad)return {x:nextX,z:nextZ};
  const [u,v]=iseShrineLocal(x,z),[a,b]=iseShrineLocal(nextX,nextZ);
  let enter=0,exit=1;
  for(const [from,delta,low,high] of [[u,a-u,-17.05-pad,17.05+pad],[v,b-v,-14.98-pad,10.94+pad]]){
    if(abs(delta)<1e-8){
      if(from<=low || from>=high)return {x:nextX,z:nextZ};
      continue;
    }
    const t1=(low-from)/delta,t2=(high-from)/delta;
    enter=max(enter,min(t1,t2));exit=min(exit,max(t1,t2));
    if(enter>=exit)return {x:nextX,z:nextZ};
  }
  // Let a wider body already touching the boundary retreat.
  if(enter===0 && !inIseSanctum(nextX,nextZ,pad))return {x:nextX,z:nextZ};
  const t=max(0,enter-.002/max(.002,hypot(nextX-x,nextZ-z)));
  return {x:x+(nextX-x)*t,z:z+(nextZ-z)*t};
}

export function relocateFormerIse(x,z) {
  if(x<492 || hypot((x-533)/62,(z-637)/55)>1)return [x,z];
  const target=[x+300,z+200];
  return inIseSanctum(...target,1) ? [ISE_ARRIVAL.x,ISE_ARRIVAL.z] : target;
}
