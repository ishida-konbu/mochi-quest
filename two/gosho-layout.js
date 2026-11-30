const {abs,ceil,cos,max,min,sin}=Math;

// East-west metres in the Kyoto survey. The enclosed western hillside keeps
// its natural surface, including the steep rise along the north wall.
export const GOSHO_BOUNDS={west:33,east:128,north:-884,south:-812};
export const GOSHO_GATE={x:128,z:-848,yaw:Math.PI/2,opening:7.4,
  pillarU:4.36,pillarV:2.35,radius:.48,head:5.42,eave:6.62,roofWidth:13.50,roofDepth:9.40,
  gableWidth:9.68,gableV:4.17,gableBase:6.34};
export const GOSHO_VERANDA={x:86.8,z:-864.0,yaw:0};
export const GOSHO_HALL={x:81,z:-870.4,width:24.6,depth:15.2,
  roofWidth:31.4,roofDepth:21.3,wallHeight:4.38,rise:5.45};
export const GOSHO_WING={x:105.05,z:-874.2,width:12.6,depth:10.1,
  roofWidth:16.3,roofDepth:13.6,wallHeight:3.46,rise:3.37};
export const GOSHO_GALLERY={x:96.03,z:-874.12,width:5.46,depth:3.76,
  roofWidth:7.14,roofDepth:5.35,wallHeight:3.02,rise:1.2};
export const GOSHO_STAIR={x:81,front:-854.3,back:-862.8,width:6.6};
export const GOSHO_HALL_ENTRY={x:GOSHO_STAIR.x,z:GOSHO_STAIR.back-1.15};
export const GOSHO_WALL={base:1.08,core:.78,cap:1.42,stone:.73,eave:3.25,rise:.48};
export const GOSHO_BED={x:72.5,z:-873.8,yaw:0,width:2.04,depth:2.76,top:.24,pillowZ:-874.86};
export const GOSHO_BEDSIDE={x:72.5,z:-871.75};
export const GOSHO_BED_LAMP={x:75.33,z:-874.91};
export const GOSHO_SCREEN_DEPTH=.147;

export function inGoshoEstate(x,z,pad=0){
  const b=GOSHO_BOUNDS;
  return x>b.west-pad && x<b.east+pad && z>b.north-pad && z<b.south+pad;
}

export function goshoGatePoint(u,v){
  const {x,z,yaw}=GOSHO_GATE,c=cos(yaw),s=sin(yaw);
  return {x:x+u*c+v*s,z:z-u*s+v*c};
}
export const goshoGateHeight=groundAt=>groundAt(GOSHO_GATE.x,GOSHO_GATE.z);

export function goshoDeckHeight(groundAt){
  const h=GOSHO_HALL;
  let high=-Infinity;
  for(const x of [h.x-h.width/2,h.x,h.x+h.width/2])
    for(const z of [h.z-h.depth/2,h.z,h.z+h.depth/2])
      high=max(high,groundAt(x,z));
  return high+.62;
}

export function goshoStairs(groundAt,deck=goshoDeckHeight(groundAt)){
  const q=GOSHO_STAIR,low=groundAt(q.x,q.front),run=q.front-q.back;
  const count=max(4,ceil((deck-low)/.268)),depth=run/count;
  return Array.from({length:count},(_,i)=>{
    const z=q.front-(i+.5)*depth,top=low+(deck-low)*(i+1)/count;
    return {x:q.x,z,width:q.width,depth,top,bottom:top-.22};
  });
}

export function goshoStairPosts(stairs,groundAt){
  return stairs.filter((_,i)=>i%5===3).flatMap(q=>[-.38,0,.38].map(u=>{
    const x=q.x+q.width*u;
    return {x,z:q.z,bottom:groundAt(x,q.z)-.18,top:q.bottom,radius:.155};
  }).filter(q=>q.top-q.bottom>.26));
}

export function goshoStructureAt(x,z,pad=0){
  if([GOSHO_HALL,GOSHO_WING,GOSHO_GALLERY].some(q=>
    abs(x-q.x)<q.roofWidth/2+pad && abs(z-q.z)<q.roofDepth/2+pad))return true;
  const q=GOSHO_STAIR,g=GOSHO_GATE;
  return abs(x-q.x)<q.width/2+pad && z>q.back-pad && z<q.front+pad ||
    abs(x-g.x)<g.roofDepth/2+pad && abs(z-g.z)<g.roofWidth/2+pad;
}

const smooth=(a,b,x)=>{
  const t=max(0,min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};

export function goshoGateRoof(u,v){
  const g=GOSHO_GATE,t=min(1,abs(u)/(g.roofWidth/2)),depth=min(1,abs(v)/(g.roofDepth/2));
  // The central swell slopes outward toward the shoulder and lifts again
  // at the tips. Both east and west eaves expose the karahafu curve.
  return g.eave+2.16*(1-smooth(.04,.83,t))**1.17+.43*smooth(.76,1,t)+
    (.30+.22*(1-t))*(1-depth)**1.6;
}

export function goshoWalls(groundAt){
  const {west,east,north,south}=GOSHO_BOUNDS,{z,opening}=GOSHO_GATE;
  const runs=[[west,north,east,north],[west,south,east,south],[west,south,west,north],
    [east,z-opening/2,east,north],[east,south,east,z+opening/2]];
  return runs.flatMap(([x,z,X,Z],run)=>{
    const span=Math.hypot(X-x,Z-z),count=ceil(span/2.15),length=span/count;
    const yaw=x===X?Math.PI/2:0,c=cos(yaw),s=sin(yaw);
    const survey=(a,b)=>{
      const heights=[groundAt(a,b),groundAt(a+s*.46,b+c*.46),groundAt(a-s*.46,b-c*.46)];
      return {grade:max(...heights),bottom:min(...heights)-.25};
    };
    const points=Array.from({length:count+1},(_,i)=>{
      const u=x+c*i*length,v=z-s*i*length;
      return {x:u,z:v,...survey(u,v)};
    });
    return points.slice(1).map((end,i)=>{
      const start=points[i];
      return {x:(start.x+end.x)/2,z:(start.z+end.z)/2,yaw,length,start,end,run,index:i};
    });
  });
}

export function goshoHallPosts(q){
  if(q===GOSHO_GALLERY) return [-2.15,2.15].flatMap(u=>[-1.54,1.54].map(v=>[q.x+u,q.z+v,.135]));
  const [xs,zs,r]=q===GOSHO_HALL?
    [[-10.9,-6.9,-3.45,3.45,6.9,10.9],[-5.95,-1.20,3.90],.24]:
    [[-5,-1.65,1.65,5],[-3.63,3.57],.20];
  return xs.flatMap(u=>zs.map(v=>[q.x+u,q.z+v,r]));
}

export function goshoDeckRails(){
  const h=GOSHO_HALL,a=GOSHO_WING,l=GOSHO_GALLERY,step=GOSHO_STAIR;
  const result=[];
  const run=(x,z,X,Z)=>result.push({x:(x+X)/2,z:(z+Z)/2,length:Math.hypot(X-x,Z-z),
    yaw:x===X?Math.PI/2:0});
  function hall(q,openAt,frontOpening){
    const left=q.x-q.width/2,right=q.x+q.width/2,front=q.z+q.depth/2,back=q.z-q.depth/2;
    run(left,back,right,back);
    if(frontOpening){
      run(left,front,q.x-step.width/2,front);
      run(q.x+step.width/2,front,right,front);
    }else run(left,front,right,front);
    for(const [side,x] of [[-1,left],[1,right]]) {
      if(side===openAt){
        run(x,back,x,l.z-l.depth/2);
        run(x,l.z+l.depth/2,x,front);
      }else run(x,back,x,front);
    }
  }
  hall(h,1,true);
  hall(a,-1,false);
  for(const side of [-1,1]){
    const z=l.z+side*l.depth/2;
    run(l.x-l.width/2,z,l.x+l.width/2,z);
  }
  return result;
}

export const GOSHO_ROOF_SHOULDER=.44;
export const GOSHO_ROOF_HIP=.35;
export const GOSHO_ROOF_GABLE=.42+.58*GOSHO_ROOF_SHOULDER;

export function goshoRoofProfile(u,v,gabled=true){
  u=min(1,abs(u));v=min(1,abs(v));
  const slope=max(v,(u-.42)/.58);
  const hip=(1-slope)*GOSHO_ROOF_HIP/(1-GOSHO_ROOF_SHOULDER)+.074*(u*v)**5;
  return gabled && u<=GOSHO_ROOF_GABLE && v<=GOSHO_ROOF_SHOULDER ?
    GOSHO_ROOF_HIP+(1-GOSHO_ROOF_HIP)*(1-v/GOSHO_ROOF_SHOULDER)**1.15 : hip;
}

function shoji(x,z,X,Z,height){
  const span=Math.hypot(X-x,Z-z),count=ceil(span/1.48);
  return Array.from({length:count},(_,i)=>{
    const t=(i+.5)/count;
    return {x:x+(X-x)*t,z:z+(Z-z)*t,width:span/count,height,yaw:x===X?Math.PI/2:0};
  });
}

const mainScreens=[
  ...shoji(70.1,-876.35,91.9,-876.35,3.03),   // rear and west exterior
  ...shoji(70.1,-876.35,70.1,-866.50,3.03),
  ...shoji(91.9,-872.24,91.9,-866.50,3.03),  // east, past the gallery opening
  ...shoji(70.1,-866.50,77.55,-866.50,3.03), // wide central garden portal
  ...shoji(84.45,-866.50,91.9,-866.50,3.03),
];
const wingScreens=[
  ...shoji(100.05,-877.83,110.05,-877.83,2.66),
  ...shoji(110.05,-877.83,110.05,-870.63,2.66),
  ...shoji(100.05,-872.24,100.05,-870.63,2.66),
  ...shoji(100.05,-870.63,103.4,-870.63,2.66),
  ...shoji(106.7,-870.63,110.05,-870.63,2.66),
];
// A smaller room inside the western bay. The two leaves at the foot are
// drawn aside, leaving a doorway and a direct view from the inner aisle.
export const GOSHO_SLEEP_SCREENS=[
  ...shoji(70.1,-875.68,76.46,-875.68,2.57),
  ...shoji(76.46,-875.68,76.46,-872.53,2.57),
  ...shoji(70.1,-870.58,71.52,-870.58,2.57),
];

export function goshoHallScreens(q){
  if(q===GOSHO_HALL)return mainScreens;
  if(q===GOSHO_WING)return wingScreens;
  return [];
}

const allScreens=[...mainScreens,...wingScreens,...GOSHO_SLEEP_SCREENS];

export function goshoSleepRoomObstacle(x,z,feet,deck,radius,body){
  if(feet+body<=deck || feet>=deck+3.03)return false;
  function touches(q,w,d,h){
    if(feet>=deck+h)return false;
    const dx=abs(x-q.x),dz=abs(z-q.z);
    const u=q.yaw?dz:dx,v=q.yaw?dx:dz;
    return max(0,u-w/2)**2+max(0,v-d/2)**2<radius*radius;
  }
  const b=GOSHO_BED;
  return allScreens.some(q=>touches(q,q.width,GOSHO_SCREEN_DEPTH,q.height)) ||
    touches(b,b.width,b.depth,b.top) || touches(GOSHO_BED_LAMP,.46,.46,.74);
}

export function goshoGatePosts(){
  const g=GOSHO_GATE;
  return [-1,1].flatMap(side=>[
    ...[-g.pillarV,g.pillarV].map(v=>({...goshoGatePoint(side*g.pillarU,v),
      u:side*g.pillarU,v,radius:g.radius,height:g.eave-.28,kind:'oval'})),
    {...goshoGatePoint(side*3.92,0),u:side*3.92,v:0,radius:.22,height:g.head+.31,kind:'wall'},
  ]);
}

export function goshoArchitectureSolids(put,groundAt){
  const deck=goshoDeckHeight(groundAt),base=goshoGateHeight(groundAt),g=GOSHO_GATE;
  const box=(x,z,width,depth,yaw,bottom,top,kind='wall',support=false)=>
    put(x,z,width/2,depth/2,yaw,top,kind,support,0,bottom);
  function roof(x,z,width,depth,yaw,height,thickness,low){
    const q=box(x,z,width,depth,yaw,low,low+thickness,'roof',true);
    q.roofSurface=height;
    q.roofUnderside=(u,v)=>height(u,v)-thickness;
  }
  for(const q of [GOSHO_HALL,GOSHO_WING,GOSHO_GALLERY]){
    box(q.x,q.z,q.width,q.depth,0,deck-.32,deck,'slab',true);
    const y=deck+q.wallHeight, gabled=q!==GOSHO_GALLERY;
    roof(q.x,q.z,q.roofWidth,q.roofDepth,0,
      (u,v)=>y+goshoRoofProfile(u/(q.roofWidth/2),v/(q.roofDepth/2),gabled)*q.rise,
      .25,y-.25);
    for(const [x,z,r] of goshoHallPosts(q))
      box(x,z,r*2,r*2,0,groundAt(x,z)-.22,y,'oval');
    for(const leaf of goshoHallScreens(q))
      box(leaf.x,leaf.z,leaf.width,GOSHO_SCREEN_DEPTH,leaf.yaw,deck,deck+leaf.height);
  }
  for(const leaf of GOSHO_SLEEP_SCREENS)
    box(leaf.x,leaf.z,leaf.width,GOSHO_SCREEN_DEPTH,leaf.yaw,deck,deck+leaf.height);
  const bed=GOSHO_BED,lamp=GOSHO_BED_LAMP;
  box(bed.x,bed.z,bed.width,bed.depth,bed.yaw,deck,deck+bed.top,'floor',true);
  box(lamp.x,lamp.z,.46,.46,0,deck,deck+.74);
  for(const r of goshoDeckRails())
    box(r.x,r.z,r.length,.17,r.yaw,deck+.10,deck+.89);
  const steps=goshoStairs(groundAt,deck);
  for(const q of steps){
    box(q.x,q.z,q.width,q.depth,0,q.bottom,q.top,'floor',true);
    for(const side of [-1,1]) box(q.x+side*(q.width/2-.07),q.z,.15,q.depth,0,q.top-.04,q.top+.73);
  }
  for(const q of goshoStairPosts(steps,groundAt))
    box(q.x,q.z,2*q.radius,2*q.radius,0,q.bottom,q.top,'oval');

  for(const q of goshoGatePosts()){
    const y=groundAt(q.x,q.z),r=q.radius;
    box(q.x,q.z,2*r,2*r,g.yaw,y-.32,base+q.height,q.kind);
    if(q.kind==='oval')box(q.x,q.z,2*r+.26,2*r+.26,g.yaw,y-.36,y+.26);
  }
  box(g.x,g.z,9.31,.54,g.yaw,base+g.head,base+g.head+.33);
  for(const v of [-g.pillarV,g.pillarV]){
    const {x,z}=goshoGatePoint(0,v);
    box(x,z,10.17,.62,g.yaw,base+g.head+.21,base+g.head+.84);
  }
  roof(g.x,g.z,g.roofWidth,g.roofDepth,g.yaw,
    (u,v)=>base+goshoGateRoof(u,v),.38,base+g.eave-.41);
  for(const side of [-1,1]){
    const {x,z}=goshoGatePoint(0,g.gableV*side);
    const q=box(x,z,g.gableWidth,.20,g.yaw,base+g.gableBase,base+g.eave+2.16);
    q.roofSurface=u=>base+goshoGateRoof(u,g.gableV)-.31;
  }
  for(const q of goshoWalls(groundAt)){
    const wall=GOSHO_WALL,len=q.length;
    const along=u=>q.start.grade+(q.end.grade-q.start.grade)*max(0,min(1,.5+u/len));
    const bottom=min(q.start.bottom,q.end.bottom);
    const body=box(q.x,q.z,len+.02,wall.base,q.yaw,bottom,max(q.start.grade,q.end.grade)+wall.eave);
    body.roofSurface=u=>along(u)+wall.eave;
    roof(q.x,q.z,len+.025,wall.cap,q.yaw,
      (u,v)=>along(u)+wall.eave+wall.rise*(1-min(1,abs(v)*2/wall.cap))**1.28,
      .23,min(q.start.grade,q.end.grade)+wall.eave-.23);
  }
}
