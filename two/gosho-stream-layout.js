import { GOSHO_POND } from './gosho-garden-layout.js';
import { surveyMountainStream } from './mountain-streams.js';

const { atan2, cos, floor, hypot, max, min, sin, sqrt }=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const unit=t=>max(0,min(1,t));
const ease=t=>(t=unit(t))*t*(3-2*t);

// Each reach carries its actual bed and in-water height from the hillside
// spring, below the raised south side of the shinden, to the existing pond.
export const GOSHO_STREAM=surveyMountainStream({id:'gosho-stream',name:'御所の遣水と小滝',lip:2,water:[
  [43.90,-865.75,16.82,.34,.20],
  [45.22,-865.46,16.57,.62,.31],
  [46.66,-864.80,15.80,.86,.34],
  [48.40,-864.48,12.64,1.36,.82],
  [50.55,-862.00,12.02,1.12,.51],
  [54.80,-859.20,10.28,.96,.49],
  [58.90,-860.10,9.33,.94,.48],
  [62.80,-861.96,8.67,.94,.50],
  [66.20,-863.65,8.14,.85,.52],
  [70.20,-864.39,7.66,.80,.50],
  [74.38,-864.22,7.20,.80,.47],
  [76.10,-862.40,6.78,.82,.44],
  [75.85,-859.00,6.38,.84,.46],
  [74.00,-855.20,5.91,.89,.49],
  [73.10,-851.60,5.53,.94,.50],
  [72.70,-848.30,5.19,.94,.52],
  [74.20,-845.80,4.73,1.04,.54],
  [74.70,-843.70,4.30,1.10,.58],
  [75.43,-841.90,GOSHO_POND.level,1.24,.64],
  [76.80,-839.80,GOSHO_POND.level,1.20,.70],
]});

const surveySize=6, cells=new Map(), key=(u,v)=>u*512+v;
for(let i=0;i<GOSHO_STREAM.stations.length-1;i++){
  const a=GOSHO_STREAM.stations[i],b=GOSHO_STREAM.stations[i+1],dx=b.x-a.x,dz=b.z-a.z;
  const segment={a,b,dx,dz,inv:1/(dx*dx+dz*dz),fall:i===GOSHO_STREAM.lipIndex,
    first:i===0,last:i===GOSHO_STREAM.stations.length-2};
  const edge=max(a.width,b.width)+3.8;
  for(let u=floor((min(a.x,b.x)-edge)/surveySize);u<=floor((max(a.x,b.x)+edge)/surveySize);u++){
    for(let v=floor((min(a.z,b.z)-edge)/surveySize);v<=floor((max(a.z,b.z)+edge)/surveySize);v++){
      const id=key(u,v);
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(segment);
    }
  }
}

const section={};
function sample(x,z){
  if(x<38 || x>82 || z< -871 || z> -835)return;
  const list=cells.get(key(floor(x/surveySize),floor(z/surveySize)));
  if(!list)return;
  let best=Infinity,s,t;
  for(const q of list){
    const dx=x-q.a.x,dz=z-q.a.z,at=unit((dx*q.dx+dz*q.dz)*q.inv);
    const d=(dx-at*q.dx)**2+(dz-at*q.dz)**2;
    if(d<best){best=d;s=q;t=at;}
  }
  const {a,b}=s;
  section.d=sqrt(best);section.width=mix(a.width,b.width,t);section.y=mix(a.y,b.y,t);
  section.depth=mix(a.depth,b.depth,t);section.t=t;section.s=s;
  return section;
}

export function nearGoshoStream(x,z,pad=0){
  const q=sample(x,z);
  return !!q && q.d<q.width+pad;
}

export function goshoStreamTerrain(x,z,native){
  const q=sample(x,z);
  if(!q || q.d>q.width+1.67)return native;
  const {s,d,width,depth,t}=q;
  const level=s.fall?mix(s.a.y,s.b.y,ease((t-.05)/.50)):q.y;
  const cross=d/width;
  const side=level+min(.61,.32+max(0,d-width)*.29);
  const bed=level-(depth+.08)*(1-ease((cross-.31)/.78))-.035;
  const grade=mix(bed,side,ease((cross-.96)*width/.57));
  const shoulder=1-ease((d-width-.36)/1.31);
  const inlet=s.first?ease(t):1;
  const outlet=s.last?1-ease(t):1;
  return mix(native,grade,shoulder*inlet*outlet);
}

export function goshoStreamWaterAt(x,z,groundAt){
  const q=sample(x,z);
  if(!q || q.d>q.width+.48)return -Infinity;
  const {s,t}=q;
  const height=s.fall && t>0 && t<1?(t<.57?-Infinity:s.b.y):q.y;
  return groundAt(x,z)<height?height:-Infinity;
}

export const GOSHO_STREAM_BRIDGE={
  from:[69.86,-847.36],to:[75.67,-848.43],width:1.93,
};
export function goshoStreamBridgePoint(t,u,groundAt){
  const {from,to}=GOSHO_STREAM_BRIDGE,dx=to[0]-from[0],dz=to[1]-from[1];
  const length=hypot(dx,dz),yaw=atan2(dx,dz),a=groundAt(...from),b=groundAt(...to);
  const level=mix(a,b,t)+.07+.22*sin(Math.PI*t);
  return {x:from[0]+dx*t+u*cos(yaw),z:from[1]+dz*t-u*sin(yaw),y:level,yaw,length};
}

export const GOSHO_SPRING_BAMBOO={from:[44.5255,-865.4945],to:[44.9,-870.7]};

export const GOSHO_FALL_ROCKS=[
  {x:45.88,z:-866.30,rx:1.11,rz:.73,rise:.93,yaw:-.53},
  {x:46.68,z:-863.30,rx:1.10,rz:.81,rise:.82,yaw:.42},
  {x:47.79,z:-866.05,rx:1.34,rz:.66,rise:1.24,yaw:-.63},
  {x:48.32,z:-862.37,rx:.75,rz:.58,rise:.54,yaw:.86},
  {x:49.62,z:-864.94,rx:.67,rz:.70,rise:.48,yaw:1.58},
];

function fallRockVolume(rock,groundAt){
  const y=groundAt(rock.x,rock.z);
  return {...rock,rx:rock.rx*.78,rz:rock.rz*.77,bottom:y-.28,top:y+rock.rise};
}

export function goshoStreamRockObstacle(x,z,feet,radius,body,groundAt){
  return GOSHO_FALL_ROCKS.some(rock=>{
    if(hypot(x-rock.x,z-rock.z)>max(rock.rx,rock.rz)+radius)return false;
    const q=fallRockVolume(rock,groundAt);
    if(q.top<=feet+.001 || q.bottom>=feet+body)return false;
    const c=cos(q.yaw),s=sin(q.yaw),dx=x-q.x,dz=z-q.z;
    return ((dx*c-dz*s)/(q.rx+radius))**2+((dx*s+dz*c)/(q.rz+radius))**2<=1;
  });
}

export function goshoStreamSolids(put,groundAt){
  for(const rock of GOSHO_FALL_ROCKS){
    const q=fallRockVolume(rock,groundAt);
    put(q.x,q.z,q.rx,q.rz,q.yaw,q.top,'oval',true,0,q.bottom);
  }
  const width=GOSHO_STREAM_BRIDGE.width;
  for(let i=0;i<20;i++){
    const p=goshoStreamBridgePoint((i+.5)/20,0,groundAt);
    put(p.x,p.z,width/2,p.length/40+.010,p.yaw,p.y,'slab',true,0,p.y-.19);
  }
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const p=goshoStreamBridgePoint((i+.5)/8,side*width/2,groundAt);
    put(p.x,p.z,.078,p.length/16+.008,p.yaw,p.y+.70,'box',false,0,p.y+.035);
  }
}
