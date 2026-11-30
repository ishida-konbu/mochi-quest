import { onIseSacredGround } from './ise-landscape.js';
import { GOSHO_GATE, inGoshoEstate } from './gosho-layout.js';
import {frameBounds} from './p55-free-frame.js';
import {REGIONAL_MODULES} from './p5-build-catalog.js';
import {measureRegional,bathApronAt} from './p5-build-survey.js';
import {packageDistance} from './p5-package-fit.js';
import {localVisible} from './p5-lessons.js';
import {regionalSiteOverlap,ryuguWorkShore} from './p5-sites.js';
import { BOUND, REGIONS, TIMBER_TREES, timberWood, BUILDINGS, nearRoad, terrainContactHeight, waterSurfaceAt, staticVolumeAt, terrainMeshHeight, treeGround, landholdingRegionAt, wrapDelta } from './terrain.js';
import { BUILD_MODULES, CAMP_REGIONS, MARKET_REGIONS, CAMP_RADIUS, ATTACHMENTS, HEIGHT_STEP, MAX_HEIGHT_STEPS, MAX_FLOOR_LIFT, bedOnFloor, chestOnFloor } from './living-build-state.js';
import { LIVING_SITES } from './living-sites.js';
import { STORY_SITES, storyLandParcels } from './story-sites.js';
import { WAYSIDE_SITES } from './wayside-hut-layout.js';
import { portReserved } from './seaport-layout.js';
import { reservedScenery } from './retreat-layout.js';
import { animalRadius } from './village-paths.js';
import { buildContacts, frameTouchesPlayer } from './living-build-contacts.js';
import { entryFlight,entryFlights,outsideTreads,regionalFloorFlight } from './homestead-foundation.js';
import { foundationPiers, foundationWood } from './living-foundation.js';
import { timberId } from './living-build-trees.js';
import {campMattress} from './camp-bedding.js';
import { timberCut } from './homestead-timber-section.js';

const failure = reason => ({ok:false,reason});
export const buildDistance = (a,b)=>Math.hypot(wrapDelta(a.x-b.x),wrapDelta(a.z-b.z));
export function localPoint(p,u,v) {
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  return {x:p.x+u*c+v*s,z:p.z-u*s+v*c};
}
const treeMap=new Map(), woods=new Map(), cellSize=12;
const cell=(x,z)=>Math.floor(x/cellSize)+','+Math.floor(z/cellSize);
for(const tree of TIMBER_TREES) {
  const key=cell(tree.x,tree.z);
  if(!woods.has(key))woods.set(key,[]);
  woods.get(key).push(tree);
  treeMap.set(timberId(tree),tree);
}
function nearbyTrees(p,r) {
  const result=[];
  for(let x=Math.floor((p.x-r)/cellSize);x<=Math.floor((p.x+r)/cellSize);x++)
    for(let z=Math.floor((p.z-r)/cellSize);z<=Math.floor((p.z+r)/cellSize);z++)
      result.push(...(woods.get(x+','+z)||[]));
  return result;
}
const standingRecords=new WeakMap();
export function timberTree(id) {
  const source=treeMap.get(id);
  if(!source)return null;
  if(!standingRecords.has(source)){
    const {x,z,h,kind,seed,form}=source;
    const ground=timberWood(source)?.base ?? (kind==='lake-willow'?terrainMeshHeight(x,z):treeGround(source));
    standingRecords.set(source,{id,x,z,h,kind,seed,form,ground,source});
  }
  return standingRecords.get(source);
}
export function closestTimberTrees(world,p,count=8,range=Infinity,offset=0) {
  const removed=new Set(world.felledTrees), choices=[];
  for(const [id,tree] of treeMap) {
    if(removed.has(id))continue;
    const distance=buildDistance(p,tree);
    if(distance<=range)choices.push({id,distance});
  }
  choices.sort((a,b)=>a.distance-b.distance);
  return choices.slice(offset,offset+count).map(({id,distance})=>({...timberTree(id),distance}));
}
export const nearestTimberTree=(world,p,range=Infinity)=>closestTimberTrees(world,p,1,range)[0]??null;
// Measure to the particular bole facing the traveller, including an individual
// culm on the edge of a wide bamboo stand. The 12 m bins avoid scanning the island.
export function reachableTimberTree(world,p,collisions){
  if(onIseSacredGround(p.x,p.z))return null;
  if(p.activity)return null;
  const palm=p.y+.64+(p.mount?.48:0);
  let best=null;
  for(const source of nearbyTrees(p,6)){
    const id=timberId(source);
    if(world.felledTrees.includes(id) || onIseSacredGround(source.x,source.z))continue;
    const t=timberTree(id),cut=timberCut(t);
    for(const stem of cut.culms??[cut]){
      const dx=p.x-stem.x,dz=p.z-stem.z,r=Math.hypot(dx,dz);
      const distance=Math.max(0,r-stem.radius);
      if(distance>2.28 || distance>=(best?.distance??Infinity) || Math.abs(cut.y-palm)>1.5)continue;
      // Stop the reach test just outside the bark: the tree itself is a solid.
      const count=Math.ceil(Math.max(0,distance-.22)/.14);
      let blocked=false;
      for(let i=1;i<=count;i++){
        const k=i/(count+1)*(distance-.22)/Math.max(.001,r);
        const x=p.x-dx*k,z=p.z-dz*k,y=palm+(cut.y+.09-palm)*k;
        if(staticVolumeAt(x,z,y,.045,.10) || collisions?.penetration(x,z,y,.10,.045)>0){blocked=true;break;}
      }
      if(!blocked)best={...t,stem,distance};
    }
  }
  return best;
}

const nearest=(list,p,limit)=>list.reduce((best,s)=>{
  const d=buildDistance(p,s);
  return d<=limit && (!best || d<buildDistance(p,best))?s:best;
},null);
// One maintained aisle follows the three existing paddies, racks and scarecrows.
const paddies={x:165.2,z:89.2,w:40,d:22};
function inRectangle(p,q,w,d,pad=0) {
  const dx=p.x-q.x,dz=p.z-q.z,c=Math.cos(q.yaw||0),s=Math.sin(q.yaw||0);
  return Math.abs(dx*c-dz*s)<w/2+pad && Math.abs(dx*s+dz*c)<d/2+pad;
}
export function stumpCovered(world,tree) {
  return world.structures.some(s=>{
    if(s.parentId || buildDistance(tree,s)>(s.frame||s.heightSteps||s.floorLift||s.floorEntryBay!==undefined?18:4))return false;
    const bounds=frameBounds(BUILD_MODULES[s.kind],s);
    if(inRectangle(tree,s,bounds.width,bounds.depth,.08))return true;
    return outsideTreads(s,regionalFloorFlight(s)??entryFlight(s.kind,s)).some(r=>inRectangle(tree,r,r.w,r.d,.08));
  });
}
function footprint(s,kind) {
  const def=BUILD_MODULES[kind==='floor'?'hut':kind];
  const bounds=frameBounds(def,s);return {...s,w:bounds.width,d:bounds.depth};
}
function overlap(a,b) {
  const dx=a.x-b.x,dz=a.z-b.z,ang=a.yaw-b.yaw,co=Math.abs(Math.cos(ang)),sn=Math.abs(Math.sin(ang));
  function overlaps(p,w,d,otherW,otherD) {
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    return Math.abs(dx*c-dz*s)<(w+co*otherW+sn*otherD)*.5+.12 &&
      Math.abs(dx*s+dz*c)<(d+sn*otherW+co*otherD)*.5+.12;
  }
  return overlaps(a,a.w,a.d,b.w,b.d) && overlaps(b,b.w,b.d,a.w,a.d);
}
export function routeBlocked(state,p,r,contains=(q,range)=>buildDistance(q,p)<range) {
  if(state?.objects?.some(o=>contains(o,r+(o.type==='onsen'?5:2.5))))return true;
  for(const n of state?.npcs??[]) {
    if(['dragon','kirin','bird','hawk'].includes(n.type))continue;
    const pad=r+animalRadius(n)+.6;
    if(!state.restoringBuild && contains(n,pad))return true;
    if(!Number.isFinite(n.homeX) || !Number.isFinite(n.homeZ))continue;
    const reach=(n.trail?1.24:2.06)*(n.radius||0)+pad;
    if(contains({x:n.homeX,z:n.homeZ},reach))return true;
  }
  return false;
}
export function goshoHoldingConflict(x,z,r=0){
  return inGoshoEstate(x,z,r+.15) || x+r>GOSHO_GATE.x && x-r<141 && Math.abs(z-GOSHO_GATE.z)<r+4.2;
}
export function goshoBuildBounds(record){
  const def=BUILD_MODULES[record.kind==='floor'?'hut':record.kind];
  const {width,depth}=frameBounds(def,record);
  const lot=record.lotPose && REGIONAL_MODULES[record.lotKind];
  const bounds=[{x:record.x,z:record.z,radius:Math.hypot(width,depth)/2}];
  if(lot)bounds.push({x:record.lotPose.x,z:record.lotPose.z,radius:Math.hypot(lot.width,lot.depth)/2});
  return bounds;
}
export function goshoBuildOverlap(record){
  return goshoBuildBounds(record).some(p=>goshoHoldingConflict(p.x,p.z,p.radius));
}
function protectedPlot(p,r,region,restoring){
  return goshoHoldingConflict(p.x,p.z,r) || onIseSacredGround(p.x,p.z,r) || storyLandParcels.some(s=>buildDistance(p,s)<10+r) ||
    (!restoring && STORY_SITES.some(s=>buildDistance(p,s)<5+r)) || WAYSIDE_SITES.some(s=>buildDistance(p,s)<8+r) ||
    LIVING_SITES.some(s=>buildDistance(p,s)<4+r) || buildDistance(region,p)<12+r ||
    (region.id==='shrine' && buildDistance(region,p)<35+r) ||
    (region.id==='autumn' && inRectangle(p,{x:279,z:-123},32,15,r)) ||
    BUILDINGS.some(b=>inRectangle(p,b,b.w,b.d,2+r)) || inRectangle(p,paddies,paddies.w,paddies.d,r);
}
export function clearRaisedTread(world,site,t,state){
  const p=localPoint(site,t.x,t.z),r=Math.hypot(t.w,t.d)/2,region=REGIONS[landholdingRegionAt(p.x,p.z)];
  if(Math.abs(p.x)+r>=BOUND || Math.abs(p.z)+r>=BOUND || nearRoad(p.x,p.z,r+3.5) ||
     !CAMP_REGIONS.includes(region.id) || protectedPlot(p,r,region,state?.restoringBuild) || portReserved(p.x,p.z) ||
     reservedScenery(p.x,p.z) || routeBlocked(state,p,r))return false;
  const y=terrainContactHeight(p.x,p.z);
  return y-waterSurfaceAt(p.x,p.z)>=.30 && !staticVolumeAt(p.x,p.z,y+.03,r,site.y+t.top-y+1.7,true) &&
    !nearbyTrees(p,r+2).some(t=>buildDistance(p,t)<=r+Math.min(2,t.h*.19) && !world.felledTrees.includes(timberId(t)));
}
function packageGroundSurvey(world,p,state,shape){
  const region=REGIONS[landholdingRegionAt(p.x,p.z)],r=shape.radius;
  if(onIseSacredGround(p.x,p.z,r))return failure('神域では建てられません。');
  if(['peach','ryugu'].includes(region.id) && !localVisible(world,region.id,region.id))
    return failure('この土地ではまだ普請の許しを得ていません。');
  if(!CAMP_REGIONS.includes(region.id))
    return failure('この土地では野営や出店の許しがありません。桜川・棚田・蔵町の郊外などで探してください。');
  const margin=.16;
  const within=(q,n)=>buildDistance(p,q)<r+n && packageDistance(shape.contacts,q)<n;
  if(routeBlocked(state,p,0,within))return failure('住人や動物が使う場所です。歩く道を空けてください。');
  for(const tree of nearbyTrees(p,r+3)){
    const id=timberId(tree);
    if(!world.felledTrees.includes(id)&&within(tree,Math.min(2,tree.h*.19)))
      return {ok:false,treeId:id,reason:'敷地に木が生えています。一本伐ると土地を見直せます。'};
  }
  const checks=radius=>({
    road:nearRoad(p.x,p.z,radius+3.5+margin),
    plot:protectedPlot(p,radius+margin,region,state?.restoringBuild),
    workshop:!state?.restoringBuild && regionalSiteOverlap(p.x,p.z,radius+margin,world)
  });
  const siteChecks=checks(r);
  if(!state?.restoringBuild && world.plots?.some(plot=>within(plot,1.7)))
    return failure('市の店先や畑、職人の仕事場を空けてください。');
  let lo=Infinity,hi=-Infinity,bank=false;
  const checkLand=(q,{road,plot,workshop})=>{
    if(Math.abs(q.x)>=BOUND||Math.abs(q.z)>=BOUND)return failure('ここは海図の境です。島の内側を選んでください。');
    if(region.id==='ryugu'&&!ryuguWorkShore(q.x,q.z))
      return failure('普請は許しを受けた浜の乾いた土地で行います。');
    if(road&&nearRoad(q.x,q.z,3.5+margin))
      return failure('ここは街道と荷車の通り道です。道端からもう少し離れてください。');
    if(plot&&protectedPlot(q,margin,region,state?.restoringBuild))
      return failure('ここは村の仕事場や旅人の立ち寄る場所です。外の空き地を探してください。');
    if(workshop&&regionalSiteOverlap(q.x,q.z,margin,world))
      return failure('市の店先や畑、職人の仕事場を空けてください。');
    if(portReserved(q.x,q.z)||reservedScenery(q.x,q.z))
      return failure('船着き場と湯場の敷地を空けてください。');
    const ground=terrainContactHeight(q.x,q.z),freeboard=ground-waterSurfaceAt(q.x,q.z);
    if(freeboard<.30)return failure('水が近すぎて足元が安定しません。岸の高い場所へ移してください。');
    return {ok:true,ground,freeboard};
  };
  const samples=[];
  for(const q of shape.probes){
    const land=checkLand(q,siteChecks);
    if(!land.ok)return land;
    samples.push({...q,ground:land.ground});
    lo=Math.min(lo,land.ground);hi=Math.max(hi,land.ground);bank ||= land.freeboard<1.4;
  }
  const relief=hi-lo,y=hi+(bank?.09:.015);
  if(samples.some(q=>{
    const bottom=Math.max(q.ground+.05,y+q.bottom+.03);
    return y+q.top>bottom&&staticVolumeAt(q.x,q.z,bottom,.075,y+q.top-bottom,true);
  }))return failure('岩や建物、木の枝がかかっています。何もない地面を探してください。');
  const access=shape.access(y);
  const accessRadius=access.reduce((max,t)=>Math.max(max,buildDistance(t,p)+Math.hypot(t.w,t.d)/2),0);
  const accessChecks=checks(accessRadius);
  const atAccess=(q,n)=>buildDistance(q,p)<accessRadius+n && packageDistance(access,q)<n;
  if(routeBlocked(state,p,0,atAccess))return failure('住人や動物が使う場所です。歩く道を空けてください。');
  if(!state?.restoringBuild && world.plots?.some(plot=>atAccess(plot,1.7)))
    return failure('市の店先や畑、職人の仕事場を空けてください。');
  for(const tread of access){
    const points=[tread,...[-1,1].flatMap(u=>[-1,1].map(v=>localPoint(tread,u*tread.w/2,v*tread.d/2)))];
    for(const q of points){
      const land=checkLand(q,accessChecks);
      if(!land.ok)return land;
      const bottom=Math.max(land.ground+.05,tread.bottom+.015);
      if(tread.top>bottom && staticVolumeAt(q.x,q.z,bottom,.075,tread.top-bottom,true))
        return failure('踏み段や足場が岩や木と重なります。');
    }
  }
  const terrain=region.id==='snow'?'snow':bank?'bank':relief>.18?'slope':'plain';
  return {ok:true,...p,y,regionId:region.id,terrain,relief,
    foundationWood:Math.ceil(Math.max(0,relief-.12)*shape.floors*4/2.4)};
}
export function groundSurvey(world,kind,p,state,legacyFoundation,packageShape) {
  if(packageShape)return packageGroundSurvey(world,p,state,packageShape);
  const def=frameBounds(BUILD_MODULES[kind==='floor'?'hut':kind],p), r=.5*Math.hypot(def.width,def.depth);
  const region=REGIONS[landholdingRegionAt(p.x,p.z)];
  if(!state?.restoringBuild && (regionalSiteOverlap(p.x,p.z,r,world) || world.plots?.some(plot=>buildDistance(plot,p)<r+1.7)))return failure('市の店先や畑、職人の仕事場を空けてください。');
  if(['peach','ryugu'].includes(region.id) && !localVisible(world,region.id,region.id))return failure('この土地ではまだ普請の許しを得ていません。');
  if(region.id==='ryugu'&&!ryuguWorkShore(p.x,p.z,r))return failure('普請は許しを受けた浜の乾いた土地で行います。');
  if(!CAMP_REGIONS.includes(region.id))return failure('この土地では野営や出店の許しがありません。桜川・棚田・蔵町の郊外などで探してください。');
  if(kind==='stand' && !MARKET_REGIONS.includes(region.id))return failure('餅の売り棚は交易を行う十五景の郊外に立てられます。');
  if(Math.abs(p.x)+r>=BOUND || Math.abs(p.z)+r>=BOUND)return failure('ここは海図の境です。島の内側を選んでください。');
  if(nearRoad(p.x,p.z,r+3.5))return failure('ここは街道と荷車の通り道です。道端からもう少し離れてください。');
  if(protectedPlot(p,r,region,state?.restoringBuild))
    return failure('ここは村の仕事場や旅人の立ち寄る場所です。外の空き地を探してください。');
  if(routeBlocked(state,p,r))return failure('住人や動物が使う場所です。歩く道を空けてください。');
  for(const tree of nearbyTrees(p,r+3)) {
    const id=timberId(tree);
    if(world.felledTrees.includes(id) || buildDistance(p,tree)>r+Math.min(2.0,tree.h*.19))continue;
    return {ok:false,treeId:id,reason:'敷地に木が生えています。一本伐ると土地を見直せます。'};
  }
  let lo=Infinity,hi=-Infinity,bank=false;
  const samples=[];
  // Sample the entire foundation including eaves and a handspan of clearance.
  const nx=Math.ceil(def.width/.52), nz=Math.ceil(def.depth/.52);
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const q=localPoint(p,(i/nx-.5)*def.width,(j/nz-.5)*def.depth);
    if(portReserved(q.x,q.z) || reservedScenery(q.x,q.z))return failure('船着き場と湯場の敷地を空けてください。');
    const y=terrainContactHeight(q.x,q.z), freeboard=y-waterSurfaceAt(q.x,q.z);
    if(freeboard<.30)return failure('水が近すぎて足元が安定しません。岸の高い場所へ移してください。');
    lo=Math.min(y,lo);hi=Math.max(y,hi);bank ||= freeboard<1.4;
    samples.push({...q,y});
  }
  // Include the actual post centres as well as the full envelope. High ground
  // sets one horizontal datum for every sill, even on a rotated footprint.
  // A saved plot from before individually fitted piers keeps its original
  // measurements when restored or selected again at precisely the same pose.
  for(const pier of legacyFoundation?[]:foundationPiers(kind,p)) {
    lo=Math.min(lo,pier.groundY);hi=Math.max(hi,pier.groundY);
  }
  const relief=hi-lo, lift=(p.heightSteps??0)*HEIGHT_STEP+(p.floorLift??0), y=hi+(bank?.09:.015)+lift;
  if(samples.some(q=>staticVolumeAt(q.x,q.z,q.y+.05,.38,(p.frame?p.frame.height+p.frame.rise+.26:3.7)+lift+(legacyFoundation?0:hi-q.y),true)))
    return failure('岩や建物、木の枝がかかっています。何もない地面を探してください。');
  const terrain=region.id==='snow'?'snow':bank?'bank':relief>.18?'slope':'plain';
  return {ok:true,...p,y,regionId:region.id,terrain,relief,
    foundationWood:legacyFoundation?0:foundationWood(kind,relief,p.floorLift!==undefined?p.floorLift/HEIGHT_STEP:p.heightSteps),
    ...(legacyFoundation?{legacyFoundation:true}:{})};
}
export function surveySite(world,kind,pose,{excludeId,state,sourceRecord,snapChest=true,reservedRoots=[],carriedCamp}={}) {
  if(onIseSacredGround(pose?.x,pose?.z))return failure('神域では建てられません。');
  if(goshoHoldingConflict(pose?.x,pose?.z))return failure('御所と門前では建てられません。');
  if(!Object.hasOwn(BUILD_MODULES,kind) || !pose || ![pose.x,pose.z,pose.yaw??0].every(Number.isFinite))return failure('地面を選んでください。');
  if(REGIONAL_MODULES[kind])return measureRegional(world,REGIONAL_MODULES[kind],pose,{state,clearRaisedTread},groundSurvey,BUILD_MODULES);
  const source=sourceRecord ?? (excludeId && world.structures.find(s=>s.id===excludeId));
  const heightSteps=pose.heightSteps??source?.heightSteps??0;
  if(!Number.isSafeInteger(heightSteps) || heightSteps<0 || heightSteps>MAX_HEIGHT_STEPS)return failure('基礎の高さは地面から0〜2.4 mで調整できます。');
  const floorLift=pose.floorLift===undefined?(source?.floorLift??0):pose.floorLift;
  if(!Number.isFinite(floorLift) || floorLift<0 || floorLift>MAX_FLOOR_LIFT || floorLift && (kind!=='floor' || heightSteps))
    return failure('床の持ち上げは0〜2.4 mで入力してください。');
  const raised=heightSteps>0 || floorLift>0;
  const p={...(heightSteps?{heightSteps}:{}),...(floorLift?{floorLift}:{}),x:pose.x,z:pose.z,yaw:Math.atan2(Math.sin(pose.yaw||0),Math.cos(pose.yaw||0))};
  const existing=world.structures.filter(s=>s.id!==excludeId && (!excludeId || s.parentId!==excludeId));
  const quote=site=>({...site,foundationWoodDelta:site.foundationWood-(source?.foundationWood??0)});
  const legacyFoundation=source && !source.parentId && source.foundationWood===undefined && !raised &&
    buildDistance(source,p)<1e-7 && Math.abs(Math.sin((source.yaw-p.yaw)*.5))<1e-9;
  if(kind==='camp' && snapChest){
    const floor=nearest(existing.filter(s=>s.kind==='floor'),p,1.7);
    if(floor){
      if(existing.some(s=>s.parentId===floor.id && s.kind==='camp'))return failure('この板床にはすでに寝床があります。');
      const anchor=bedOnFloor(floor);
      const m=campMattress(true),centre={...anchor,...localPoint(anchor,m.x,(m.head+m.foot)/2)};
      if(state?.player && inRectangle(state.player,centre,m.width,m.foot-m.head,.32) && Math.abs(state.player.y-anchor.y)<1.8)
        return failure('寝床を敷く側から少し離れてください。');
      return quote({ok:true,...anchor,relief:0,foundationWood:0});
    }
  }
  if(kind==='chest' && snapChest) {
    const floor=nearest(existing.filter(s=>s.kind==='floor'),p,1.7);
    if(floor) {
      if(existing.some(s=>s.parentId===floor.id && s.kind==='chest'))return failure('この板床にはすでに道具櫃があります。');
      const anchor=chestOnFloor(floor);
      if(state?.player && inRectangle(state.player,anchor,1.12,.70,.43))return failure('道具櫃を置く隅から少し離れてください。');
      return quote({ok:true,...anchor,relief:0,foundationWood:0});
    }
  }
  if(ATTACHMENTS.includes(kind)) {
    const floor=nearest(existing.filter(s=>s.kind==='floor'),p,2.65);
    if(!floor)return failure('板床のそばを選ぶと、部材が床の継ぎ手に合います。');
    const family=existing.filter(s=>s.parentId===floor.id);
    if(kind!=='posts' && !family.some(s=>s.kind==='posts'))return failure('板床に四本柱を立ててから取り付けてください。');
    if(family.some(s=>s.kind===kind))return failure('この板床には、すでに同じ部材があります。');
    if (state?.player && buildContacts([{...floor,kind}]).some(part=>frameTouchesPlayer(part,state.player)))
      return failure('部材が体にかかります。板床の空いているところへ移ってください。');
    return quote({ok:true,x:floor.x,z:floor.z,y:floor.y,yaw:floor.yaw,regionId:floor.regionId,terrain:floor.terrain,parentId:floor.id,campId:floor.campId,relief:0,foundationWood:0});
  }
  const site=groundSurvey(world,kind,p,state,legacyFoundation);
  if(!site.ok)return site;
  const ownBed=carriedCamp ?? (source?.kind==='floor' && world.structures.find(s=>s.kind==='camp' && s.parentId===source.id));
  const camps=existing.filter(s=>s.kind==='camp');
  // A deck may carry the very bed that claims this lot; that bed is
  // temporarily absent from the candidate world while the deck is surveyed.
  if(ownBed)camps.push(ownBed);
  const previous=camps.find(s=>s.id===source?.campId && buildDistance(s,p)<=CAMP_RADIUS);
  const camp=previous??nearest(camps,p,CAMP_RADIUS);
  if(kind!=='camp' && kind!=='stand' && !camp)return failure('近くに野営地がありません。先に野営地を設け、その周り24 m以内を選んでください。');
  const root=footprint(site,kind), neighbours=reservedRoots.map(s=>footprint(s,s.kind));
  for(const s of existing){
    if(s.parentId || buildDistance(s,site)>22)continue;
    const other=footprint(s,s.kind);
    const flight=regionalFloorFlight(s)??entryFlight(s.kind,s);
    neighbours.push(other,...outsideTreads(s,flight));
    const apron=bathApronAt(REGIONAL_MODULES[s.kind],s);if(apron)neighbours.push(apron);
  }
  if(neighbours.some(rect=>overlap(root,rect)))return failure('別の設備と重なります。少し離して置いてください。');
  const flights=entryFlights(kind,site);
  if(raised && kind!=='fence' && !flights.length)return failure('踏み段が地面に届きません。高さを調整するか、場所を少し動かしてください。');
  const same=source && buildDistance(source,site)<1e-7 && Math.abs(Math.sin((source.yaw-site.yaw)*.5))<1e-9;
  const wanted=source?(same && (source.heightSteps??0)===heightSteps && (source.floorLift??0)===floorLift?source.entryBay:undefined):pose.entryBay;
  if(flights.length || wanted!==undefined){
    let obstructsPlayer=false;
    const flight=flights.find(f=>{
      if(wanted!==undefined && wanted!==f.bay)return false;
      const treads=outsideTreads(site,f);
      if(treads.some(t=>neighbours.some(other=>overlap(t,other))))return false;
      if(state?.player && treads.some(t=>inRectangle(state.player,t,t.w,t.d,.26))){
        obstructsPlayer=true;return false;
      }
      return !raised || f.treads.every(t=>clearRaisedTread(world,site,t,state));
    });
    if(!flight)return failure(obstructsPlayer?'踏み段を掛けるところから少し離れてください。':'踏み段を掛ける場所が空いていません。少し離すか、向きを変えてください。');
    if(raised || flight!==flights[0] || wanted!==undefined)site.entryBay=flight.bay;
  }
  if(state?.player && inRectangle(state.player,p,BUILD_MODULES[kind].width,BUILD_MODULES[kind].depth,.43))
    return failure('自分の足元にかかります。少し先を選んでください。');
  if(kind!=='camp' && kind!=='stand')site.campId=camp.id;
  return quote(site);
}
