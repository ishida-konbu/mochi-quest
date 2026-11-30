import {GOSHO_FALLS_WALK} from './gosho-planting-layout.js';
const {abs,atan2,cos,hypot,max,min,sin,PI}=Math;
const clamp=n=>max(0,min(1,n));
const ease=n=>{const t=clamp(n);return t*t*(3-2*t);};
export const GOSHO_POND={x:77,z:-831,rx:18.4,rz:9.45,level:4.02};
export const GOSHO_ISLAND={x:74.8,z:-829.8,rx:3.52,rz:2.48};
function shoreRadius(a){
  return 1+.115*sin(3*a+.35)+.063*cos(5*a-.38)+.04*sin(2*a-.68);
}
export function goshoShorePoint(a,scale=1){
  const q=GOSHO_POND,r=shoreRadius(a)*scale;
  return {x:q.x+q.rx*r*cos(a),z:q.z+q.rz*r*sin(a)};
}
export function pondRadius(x,z){
  const q=GOSHO_POND,u=(x-q.x)/q.rx,v=(z-q.z)/q.rz;
  return hypot(u,v)/shoreRadius(atan2(v,u));
}
export function islandRadius(x,z){
  const q=GOSHO_ISLAND,u=(x-q.x)/q.rx,v=(z-q.z)/q.rz;
  return hypot(u,v)*(1+.075*sin(atan2(v,u)*3));
}
export function nearGoshoPond(x,z){
  return abs(x-GOSHO_POND.x)<28 && abs(z-GOSHO_POND.z)<14.6;
}
export function goshoBasin(x,z,native){
  if(!nearGoshoPond(x,z))return native;
  const r=pondRadius(x,z);
  if(r>=1.32)return native;
  const level=GOSHO_POND.level, islet=islandRadius(x,z);
  const edge=r<=1?level-1.43*(1-ease((r-.47)/.53)):level+.56*ease((r-1)/.16);
  const hummock=level+.89-2.48*ease((islet-.35)/1.16);
  const bed=max(edge,hummock)+.095*sin(x*.73)*cos(z*.53)*clamp((.94-r)*4)*clamp((islet-.43)*2);
  return bed+(native-bed)*ease((r-1.13)/.19);
}
// The surface and swimming queries use the same shoreline. The terrain mesh
// clips the beach and island at the waterline, including the irregular bays.
export function goshoWaterAt(x,z,groundAt){
  if(!nearGoshoPond(x,z) || pondRadius(x,z)>1.07)return -Infinity;
  return groundAt(x,z)<GOSHO_POND.level?GOSHO_POND.level:-Infinity;
}
export const GOSHO_WALKS=[
  GOSHO_FALLS_WALK,
  {w:6.1,points:[[141,-848],[128,-848],[118,-848],[111,-848],[103,-849]]},
  {w:3.2,points:[[104,-849],[94,-849],[86,-850],[81,-852],[81,-854.55]]},
  {w:1.62,points:[[118,-848],[113,-845],[107,-842],[102,-837],[100,-830],[96,-822],[88,-818],[82,-817],[72,-817],[62,-818.65],[55,-821],[53,-828],[53.8,-835],[57,-842],[63,-846],[73,-848],[84,-849.8]]},
  {w:1.45,points:[[83.9,-817.2],[81.4,-820.7]]},
];
export function distanceToWalk(x,z,walk){
  let d=Infinity;
  for(let i=1;i<walk.points.length;i++){
    const [u,v]=walk.points[i-1],[e,f]=walk.points[i],dx=e-u,dz=f-v;
    const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz));
    d=min(d,hypot(x-u-t*dx,z-v-t*dz));
  }
  return d;
}
export const GOSHO_BRIDGE={from:[81.4,-820.7],to:[75.65,-828.9],width:1.87};
export function gardenBridgePoint(t,u,groundAt){
  const {from,to}=GOSHO_BRIDGE,dx=to[0]-from[0],dz=to[1]-from[1],length=hypot(dx,dz),yaw=atan2(dx,dz);
  const h0=groundAt(...from)+.085,h1=groundAt(...to)+.085;
  return {x:from[0]+dx*t+u*cos(yaw),z:from[1]+dz*t-u*sin(yaw),
    y:h0+(h1-h0)*t+.90*sin(PI*t),yaw,length};
}

export const GARDEN_PINES=[
  {x:73.1,z:-830.7,h:4.3,yaw:1.7},{x:57.9,z:-839.6,h:6.1,yaw:-.6},
  {x:96.5,z:-820.6,h:3.65,yaw:.82},{x:48.3,z:-824.2,h:5.9,yaw:2.1},
];
export const GARDEN_STONES=[
  [61.2,-834.9,2.3,1.37,1.5,.84],[59.1,-833.8,1.52,.79,1.02,.25],[60.7,-832.95,.94,.43,1.06,2.6],
  [69.9,-838.8,1.83,.78,1.33,-.7],[71.6,-839.44,.88,.52,1.43,-.2],
  [74.4,-830.98,1.10,.65,1.29,1.85],[72.55,-829.2,1.38,.76,.94,.28],
  [92.1,-832.9,1.87,1.18,1.34,-.42],[93.44,-832.14,1.29,.62,.86,1.3],[91.25,-831.96,.78,.38,1.08,.85],
  [84.3,-822.8,1.72,.58,1.19,1.21],[85.74,-823.4,.82,.48,.69,-.32],
  [51.6,-831.5,2.18,1.73,1.62,-.5],[49.9,-831.1,1.52,.82,1.18,.12],[52.4,-830.5,1.02,.57,1.28,1.74],
];
export function gardenSolids(put,groundAt){
  const width=GOSHO_BRIDGE.width;
  for(let i=0;i<32;i++){
    const p=gardenBridgePoint((i+.5)/32,0,groundAt);
    put(p.x,p.z,width/2,p.length/64+.008,p.yaw,p.y,'slab',true,0,p.y-.20);
  }
  for(const u of [-width/2,width/2])for(let i=0;i<8;i++){
    const p=gardenBridgePoint((i+.5)/8,u,groundAt);
    put(p.x,p.z,.069,p.length/16,p.yaw,p.y+.82,'box',false,0,p.y+.04);
  }
  for(const q of GARDEN_PINES)
    put(q.x,q.z,q.h*.065,q.h*.065,0,groundAt(q.x,q.z)+q.h*.59,'oval',false);
}
