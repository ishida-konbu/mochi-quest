import { ISE_ARRIVAL, ISE_SHRINE } from './ise-shrine-layout.js';
import { WATER_Y } from './geography.js';
import { todaijiPoint } from './todaiji-geography.js';

const {abs,cos,sin,hypot,min,max,exp}=Math;
function smooth(a,b,x) {
  const t=min(1,max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
}
const lobes=[[336,586,154,121],[487,625,176,125],[546,614,130,106]];
export function iseShore(x,z) {
  if(x<210 || x>740 || z<428 || z>820)return -Infinity;
  const erosion=3.1*sin(x*.048+z*.025)+2.4*cos(z*.057-x*.039)+1.5*sin(x*.091-z*.084);
  let shore=-Infinity;
  for(const [u,v,w,d] of lobes){
    const margin=(1-hypot((x-u)/w,(z-v)/d))*min(w,d)+erosion;
    const overlap=max(0,1-abs(shore-margin)/23);
    shore=max(shore,margin)+5*overlap*overlap;
  }
  return shore;
}
export const ISE_RIVER = {head:520, mouth:773};
export const iseRiverX = z => 471 + .13*(z-665) + 15*sin((z-665)*.023) + 4.5*sin((z-665)*.051);
export const iseRiverHalfWidth = z => (6.4+1.28*cos(z*.045)+3.15*smooth(735,765,z))*smooth(520,537,z);
export const iseRiverLevel = z => WATER_Y + 9.7*(1-smooth(520,773,z));
export const ISE_BRIDGE = {x:iseRiverX(657),z:657, width:5.3, length:22, yaw:Math.PI/2 };
export const ISE_DECK = iseRiverLevel(ISE_BRIDGE.z)+1.93;
export const onIseBridge = (x,z) => abs(x-ISE_BRIDGE.x)<=ISE_BRIDGE.length/2+.08 && abs(z-ISE_BRIDGE.z)<ISE_BRIDGE.width/2;
const bridgeEnd = ISE_BRIDGE.x+ISE_BRIDGE.length/2;
export const ISE_ROAD = {id:'ise-approach',destination:'伊勢神宮',origin:'東大寺街道',width:4.6,knots:[
  todaijiPoint(230,544),[171,596],[209,609],[253,626],[300,638],[347,648],[401,657],
  [ISE_BRIDGE.x-23,657],[ISE_BRIDGE.x-11,657],[bridgeEnd,657],
  [492,657],[505,653],[ISE_ARRIVAL.x,ISE_ARRIVAL.z],
]};

export function iseWaterAt(x,z) {
  if(z<=ISE_RIVER.head || z>=ISE_RIVER.mouth || x<431 || x>520)return -Infinity;
  return abs(x-iseRiverX(z))<iseRiverHalfWidth(z) ? iseRiverLevel(z) : -Infinity;
}
export function iseDistrictAt(x,z) {
  return x>345 && z>505 && z<758 && iseShore(x,z)>2;
}
function approachGrade(x,z,ground) {
  if(x>273 && x<360){
    const along=z-(638+.22*(x-300));
    const strength=smooth(273,291,x)*(1-smooth(335,360,x))*(1-smooth(3,14,abs(along)));
    const level=11.5+1.65*(1-smooth(280,310,x))+2*smooth(323,360,x);
    return ground+(level-ground)*strength;
  }
  if(x>bridgeEnd && x<515){
    const along=z-(657-.52*max(0,x-493));
    const level=ISE_DECK+(12-ISE_DECK)*smooth(bridgeEnd,513,x);
    const strength=(1-smooth(511,515,x))*(1-smooth(2.8,12,abs(along)));
    return ground+(level-ground)*strength;
  }
  return ground;
}
export function iseTerrain(x,z,native,shore) {
  if(shore< -19)return native;
  const grove=(u,v,rx,rz)=>exp(-(((x-u)/rx)**2+((z-v)/rz)**2));
  const ridge=20*grove(523,545,91,40)+17*grove(612,624,65,82)+14*grove(551,703,72,36)
    +8*grove(362,573,101,56)+3*sin(x*.035+z*.021)*cos(z*.029);
  const valley=10.5+ridge;
  let y=max(native,-2+(valley+2)*smooth(-10,22,shore)*smooth(241,361,x));
  const dx=x-ISE_SHRINE.x,dz=z-ISE_SHRINE.z;
  const plaza=hypot(dx,dz);
  if(plaza<52)y=12+(y-12)*smooth(31,52,plaza);
  // Keep the waterline running downhill from the springhead to the sea.
  if(z>514 && z<ISE_RIVER.mouth+12 && x>411 && x<543){
    const w=iseRiverHalfWidth(z),distance=abs(x-iseRiverX(z));
    const water=iseRiverLevel(z),bed=water-1.65-.5*sin(z*.16)**2;
    const bank=bed+(water-bed)*smooth(.36,1,distance/max(1,w))
      +max(0,distance-w)*.34;
    const blend=(1-smooth(w+3,w+26,distance))*smooth(515,531,z)*(1-smooth(770,785,z));
    y+=(min(y,bank)-y)*blend;
  }
  // The last stretch of the approach meets the two abutments at deck level.
  if(x>389 && x<507 && abs(z-657)<13){
    const distance=abs(x-ISE_BRIDGE.x);
    const ramp=1-smooth(18,54,distance);
    const bank=smooth(7,10,distance);
    y+=(ISE_DECK-y)*ramp*bank*(1-smooth(3,13,abs(z-657)));
  }
  return approachGrade(x,z,y);
}
