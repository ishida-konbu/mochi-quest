import {todaijiPose} from './todaiji-geography.js';
import {BUILD_MODULES} from './living-build-state.js';
import {touches} from './p5-build-survey.js';
import {worktopPoint} from './living-layout.js';
import {makeMarketBay,marketFrontage,placeMarketBaskets} from './p5-market-plans.js';

// When a previously owned house covers every mat, open a small ground seller
// on an adjacent surveyed pitch before using the reserved side of the work yard.
const sideLots={
  river:[-13,78,4],shrine:[-154,-58,4],market:[4,-40,8],spring:[175,-141.5,3],
  terraces:[143,94,0],coast:[-152,101,12],snow:[705,-1109,4],autumn:[314,-56,0],
  moon:[-91,301,4],dawn:[295,166,0],kyo:[259,-843,0],peach:[-776,-169,14],
  todaiji:[436,857,14],inari:[433,-404,8],tsuruga:[334,-1456,4],sakai:[-197,-610,4],
};

function ownerOccupies(bay,world) {
  // The private plot takes priority over both the stall and its customers.
  const approach={...worktopPoint(bay,0,.36),yaw:bay.yaw};
  const w=bay.width+.38,d=bay.depth+1.0;
  return world.plots?.some(p=>p.region===bay.region && touches(approach,w,d,{...p,yaw:0},2.4,2.4,.10)) ||
    world.structures?.some(s=>{
      const def=BUILD_MODULES[s.kind];
      return def && (!s.regionId || s.regionId===bay.region) &&
        touches(approach,w,d,s,s.length??def.width,def.depth,.10);
    });
}

function reliefSeller(shop,site,world) {
  const {region}=shop,first=shop.bays[0];
  const stall=[first.name,first.merchandise,'mat'];
  const near=sideLots[region];
  if(near){
    const [x,z,bearing]=near;
    const pose=region==='todaiji'?todaijiPose(x,z,bearing*Math.PI/8):[x,z,bearing*Math.PI/8];
    const bay=makeMarketBay(region,pose,stall,true,site.floorY);
    if(!ownerOccupies(bay,world))return bay;
  }
  // The eastern margin of the original 9 × 7 m work-yard reservation is
  // outside its 3.7 m cooking mat. At Inari use the historically protected
  // road verge on the town side of the first torii, beside the open plaza.
  const lot=region==='inari'?[432.5,-412.75,3.0971326894]:
    region==='todaiji' ? todaijiPose(430.75,841.05,Math.PI/2) :
    [site.center.x+2.75,site.center.z-.95,Math.PI/2];
  return makeMarketBay(region,lot,stall,true,site.floorY);
}

export function resolveOccupiedMarket(shop,site,world) {
  let bays=shop.bays.filter(bay=>!ownerOccupies(bay,world));
  if(bays.length===shop.bays.length)return shop;
  if(!bays.some(b=>!b.existing))bays.push(reliefSeller(shop,site,world));
  bays=bays.map((bay,i)=>({...bay,main:i===0}));
  const hosts=bays.filter(b=>!b.existing);
  // Keep each surviving food/material pair on its usual mat. A seller with
  // four baskets uses smaller labels across the whole front of their mat.
  const food=hosts.find(b=>b.slots.some(s=>s.index===0));
  const materials=hosts.find(b=>b.slots.some(s=>s.index===2));
  const foodBay=food??hosts.find(b=>b!==materials)??hosts[0];
  const materialsBay=materials??hosts.find(b=>b!==foodBay)??foodBay;
  for(const bay of hosts){
    const indices=[...(bay===foodBay?[0,1]:[]),...(bay===materialsBay?[2,3]:[])];
    bay.slots=placeMarketBaskets(bay,indices,site.floorY);
  }
  return {...shop,...marketFrontage(bays),
    sceneryKey:shop.id+'@'+bays.map(b=>[b.id,b.x,b.z,b.slots.length].join('/')).join(';')};
}
