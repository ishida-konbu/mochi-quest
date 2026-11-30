import { ISE_BRIDGE,iseRiverHalfWidth,iseRiverX,iseShrineLocal,onIseRenewalPlot,onIseSacredGround } from './ise-landscape.js';
import { ISE_COURT } from './ise-shrine-layout.js';
import { HERB_FORMS } from './meadow-herbs.js';
import { nearRoad,seeded,shoreDistance,terrainContactHeight,WATER_Y } from './terrain.js';

const { abs,cos,max,min,sin }=Math;
const patchSize=52,spacing=2.05;
const west=ISE_BRIDGE.x+ISE_BRIDGE.length/2,east=741,north=500,south=790;
const grassFamilies=[0,0,0,1,1,4,5,9,12,12,17];
function smooth(a,b,x){
  const t=max(0,min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
}

export function iseSwardCover(x,z){
  if(x<=west || x>=east || z<=north || z>=south || !onIseSacredGround(x,z))return 0;
  const shore=shoreDistance(x,z);
  if(shore<=4 || onIseRenewalPlot(x,z,1.25))return 0;
  const [u,v]=iseShrineLocal(x,z);
  if(abs(u)<ISE_COURT.width/2+1.8 && abs(v-ISE_COURT.z)<ISE_COURT.depth/2+1.8)return 0;
  if(abs(u)<4.8 && v>ISE_COURT.z && v<25)return 0;
  const bank=z>520 && z<773 ? abs(x-iseRiverX(z))-iseRiverHalfWidth(z) : Infinity;
  if(bank<=2.7 || nearRoad(x,z,.70))return 0;
  const clearing=nearRoad(x,z,2.9) ? .48 : 1;
  const colony=.76+.14*sin(x*.12+sin(z*.16))+.10*cos(z*.18-x*.075);
  return clearing*colony*smooth(west,west+11,x)*smooth(4,13,shore)*smooth(2.7,7.5,bank);
}

export const ISE_SWARD_PATCHES=[];
for(let x=Math.floor(west/patchSize)*patchSize;x<east;x+=patchSize)
  for(let z=Math.floor(north/patchSize)*patchSize;z<south;z+=patchSize)
    ISE_SWARD_PATCHES.push({x,z,size:patchSize});

export function iseSwardDetail(quality,coarse){
  const reach=quality==='light'?350:quality==='normal'?420:480;
  const density=quality==='light'?.56:quality==='normal'?.81:1;
  return {reach:coarse?Math.max(334,reach*.90):reach,density:coarse?density*.80:density};
}

export function visitIseSwardPatch(patch,clearings,visit){
  const {x,z,size}=patch,rng=seeded((x+17)*113 ^ (z+31)*491);
  const rows=Math.ceil(size/spacing);
  for(let i=0;i<rows;i++)for(let j=0;j<rows;j++){
    const px=x+(i+.15+rng()*.70)*size/rows,pz=z+(j+.15+rng()*.70)*size/rows;
    const cover=iseSwardCover(px,pz);
    if(cover===0 || rng()>cover)continue;
    const high=.48+rng()*.35,wide=high*(1.42+rng()*.51),angle=rng()*2*Math.PI;
    if(clearings(px,pz,wide*.5+.15*high))continue;
    const y=terrainContactHeight(px,pz);
    if(y<=WATER_Y+.22)continue;
    const family=grassFamilies[Math.floor(rng()*grassFamilies.length)];
    const plate=family*HERB_FORMS+Math.floor(rng()*HERB_FORMS);
    const shade=.82+rng()*.17,hue=.018+rng()*.10;
    visit(px,y-.022,pz,wide,high,angle,plate,shade,hue,rng());
  }
}
