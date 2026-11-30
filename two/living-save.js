import { createHoldings, validHoldings } from './living-resources.js';
import { craftState, validCraftState } from './living-craft.js';
import { buildState, validBuildState, MAX_STRUCTURES } from './living-build-state.js';
import { createMarketState, validMarketState } from './living-market.js';
import { DAY_MINUTES, INITIAL_WORLD_MINUTE } from './world-clock.js';

import { createRegionalLedger, validRegionalLedger } from './p5-ledger.js';

import { createLessonsState, validLessonsState } from './p5-lessons.js';
import { farmGroundClear, validFarming } from './p5-farming.js';
import { validTrade } from './p5-trade.js';
import {createMakingState,validMakingState} from './p5-build-account.js';
import {migrateRoofOrnaments} from './p55-roof-socket-migration.js';
import { REGIONS, landholdingRegionAt, nearIseApproach, relocateTodaijiPosition, staticVolumeAt, terrainContactHeight, waterSurfaceAt } from './terrain.js';
import { expandedIseShore, ISE_ROAD } from './ise-landscape.js';
import { ISE_FOREST_LANTERNS, ISE_LANTERN_MASONRY } from './ise-forest-lantern-layout.js';
import { todaijiYaw } from './todaiji-geography.js';
import { resurveyRelocatedBuilds, withBuildTerrain } from './living-build.js';
import { touches } from './p5-build-survey.js';
import { recoverGoshoBuilds } from './gosho-save.js';
export const JOURNEY_VERSION = 19;
function regionalState(){
  return {...createRegionalLedger(),...createMakingState(),timberChoice:false,...createLessonsState(),nextPlotId:1,plots:[],seeds:{},seedGifts:{}};
}

export function createLivingWorld(worldMinute = INITIAL_WORLD_MINUTE) {
  return {schemaVersion:3, ...regionalState(), revision:0, worldMinute, ...createHoldings(), ...craftState(),
    ...buildState(), ...createMarketState(worldMinute)};
}

function validProvisions(world) {
  return Number.isSafeInteger(world.revision) && world.revision >= 0 &&
    Number.isFinite(world.worldMinute) && world.worldMinute >= 0 && world.worldMinute < Number.MAX_SAFE_INTEGER / 2 &&
    (world.saimochiAzukiVisit===undefined || Number.isSafeInteger(world.saimochiAzukiVisit) &&
      world.saimochiAzukiVisit>=0 && world.saimochiAzukiVisit<=Math.floor(world.worldMinute/DAY_MINUTES)) &&
    validHoldings(world) && validCraftState(world);
}

function validLivingRecord(world) {
  return world?.schemaVersion === 3 && typeof world.timberChoice==='boolean' && Array.isArray(world.structures) && world.structures.every(s=>s && typeof s==='object') && validRegionalLedger(world) && validLessonsState(world) && validTrade(world) && validProvisions(world) && validBuildState(world) && validMakingState(world) && validMarketState(world);
}
export function validLivingWorld(world) {
  return validLivingRecord(world) && validFarming(world);
}

function relocateSurvey(world) {
  const structures=new Map(world.structures.map(s=>[s.id,s]));
  const moved=new Set();
  const roadGroups=new Set(world.structures.filter(s=>nearIseApproach(s.x,s.z,8) ||
    s.lotPose && nearIseApproach(s.lotPose.x,s.lotPose.z,20)).map(s=>s.campId??s.id));
  world.structures=world.structures.map(s=>{
    const origin=structures.get(s.campId) ?? s;
    if(![origin.x,origin.z,s.x,s.z,s.yaw].every(Number.isFinite) || Math.abs(s.yaw)>2*Math.PI)return s;
    const [x,z]=relocateTodaijiPosition(origin.x,origin.z);
    if(x===origin.x && z===origin.z){
      if(roadGroups.has(s.campId??s.id))moved.add(s.id);
      return s;
    }
    const angle=todaijiYaw(0,origin.x,origin.z),c=Math.cos(angle),k=Math.sin(angle);
    function move(p){
      if(![p.x,p.z,p.yaw].every(Number.isFinite))return p;
      const u=p.x-origin.x,v=p.z-origin.z;
      const yaw=p.yaw+angle;
      return {...p,x:x+u*c+v*k,z:z-u*k+v*c,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw))};
    }
    moved.add(s.id);
    return {...move(s),...(s.lotPose?{lotPose:move(s.lotPose)}:{}),...(s.estate?{estate:move(s.estate)}:{})};
  });
  world.plots=world.plots.map(p=>{
    if(![p.x,p.y,p.z].every(Number.isFinite))return p;
    const [x,z]=relocateTodaijiPosition(p.x,p.z);
    return x===p.x && z===p.z ? p : {...p,x,z,y:terrainContactHeight(x,z)};
  });
  for(const [i,plot] of world.plots.entries()){
    if([plot.x,plot.y,plot.z].every(Number.isFinite) && nearIseApproach(plot.x,plot.z,2))
      world.plots[i]=relocateRoadsidePlot(world,plot);
  }
  return moved;
}

function existingPlotAt(world,plot,x,z) {
  if(nearIseApproach(x,z,2) || world.plots.some(p=>p.id!==plot.id && Math.hypot(p.x-x,p.z-z)<3.45))return null;
  const y=terrainContactHeight(x,z);
  if(y-waterSurfaceAt(x,z,0,y)<.48 || staticVolumeAt(x,z,y+.04,.46,1.65))return null;
  const candidate={...plot,x,y,z};
  return validFarming({...world,plots:[candidate]}) ? candidate : null;
}
function relocateRoadsidePlot(world,plot,distances=[3,4.5,6,9,12,18],fits=()=>true) {
  for(const distance of distances){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      const x=Math.round((plot.x+distance*Math.cos(a))*2)/2;
      const z=Math.round((plot.z+distance*Math.sin(a))*2)/2;
      const candidate=existingPlotAt(world,plot,x,z);
      if(candidate && fits(candidate))return candidate;
    }
  }
  return plot;
}

function forestLanternOverlaps(plot) {
  const bed={x:plot.x,z:plot.z,yaw:0};
  const {rx,rz}=ISE_LANTERN_MASONRY;
  return ISE_FOREST_LANTERNS.some(lamp=>touches(bed,2.4,2.4,lamp,2*rx,2*rz,0));
}
function recoverForestPlots(world) {
  if(!world.plots.some(forestLanternOverlaps))return;
  withBuildTerrain(world,()=>{
    for(const [i,plot] of world.plots.entries()){
      if(!forestLanternOverlaps(plot))continue;
      const camp=world.structures.find(s=>s.id===plot.campId);
      world.plots[i]=relocateRoadsidePlot(world,plot,[1,1.5,2,2.5,3,4.5,6,9,12,18],p=>
        (!camp || Math.hypot(p.x-camp.x,p.z-camp.z)<24) && !forestLanternOverlaps(p) &&
        farmGroundClear(p.x,p.z,p.y,p.crop));
    }
  });
}

function coastCandidates(origin,region) {
  const candidates=[];
  for(const [x,z] of ISE_ROAD.knots){
    if(REGIONS[landholdingRegionAt(x,z)].id!==region)continue;
    const distance=Math.hypot(x-origin.x,z-origin.z),steps=Math.max(1,Math.ceil(distance/8));
    for(let i=1;i<=steps;i++){
      const u=origin.x+(x-origin.x)*i/steps,v=origin.z+(z-origin.z)*i/steps;
      const y=terrainContactHeight(u,v);
      if(y-waterSurfaceAt(u,v,0,y)<.9 || REGIONS[landholdingRegionAt(u,v)].id!==region)continue;
      candidates.push({x:u,z:v,distance:distance*i/steps});
      // The first two inland sites supplement the older road's verges.
      if(i<steps)candidates.push({x:u+(x-origin.x)/steps,z:v+(z-origin.z)/steps,distance:distance*(i+1)/steps});
      break;
    }
    candidates.push({x,z,distance});
  }
  return candidates.sort((a,b)=>a.distance-b.distance);
}
function recoverExpandedCoast(world,state) {
  const affected=point=>point && expandedIseShore(point.x,point.z)>-19;
  const originals=new Map(world.structures.map(s=>[s.id,s])),groups=new Map();
  for(const s of world.structures){
    const key=s.campId??s.id;
    if(!groups.has(key))groups.set(key,{ids:new Set(),changed:false});
    const group=groups.get(key);
    group.ids.add(s.id);
    group.changed||=affected(s)||affected(s.lotPose);
  }
  for(const [key,{ids,changed}] of groups){
    if(!changed)continue;
    if(resurveyRelocatedBuilds(world,ids,state))continue;
    const origin=originals.get(key);
    let restored=false;
    for(const at of coastCandidates(origin,origin.regionId)){
      const dx=at.x-origin.x,dz=at.z-origin.z,move=p=>({...p,x:p.x+dx,z:p.z+dz});
      const structures=world.structures.map(s=>ids.has(s.id) ? {
        ...move(s),...(s.lotPose?{lotPose:move(s.lotPose)}:{}),...(s.estate?{estate:move(s.estate)}:{}),
      } : s);
      const trial={...world,structures};
      if(!resurveyRelocatedBuilds(trial,ids,state))continue;
      world.structures=trial.structures;
      restored=true;
      break;
    }
    if(!restored)return false;
  }
  const placed=new Map(world.structures.map(s=>[s.id,s]));
  for(const [i,plot] of world.plots.entries()){
    if(![plot.x,plot.y,plot.z].every(Number.isFinite))return false;
    const oldCamp=originals.get(plot.campId),camp=placed.get(plot.campId);
    const dx=camp&&oldCamp?camp.x-oldCamp.x:0,dz=camp&&oldCamp?camp.z-oldCamp.z:0;
    if(!affected(plot) && dx===0 && dz===0)continue;
    const preferred={...plot,x:plot.x+dx,z:plot.z+dz};
    let crop=existingPlotAt(world,plot,preferred.x,preferred.z)??relocateRoadsidePlot(world,preferred);
    if(crop===preferred){
      for(const at of coastCandidates(preferred,plot.region)){
        const spot={...plot,x:at.x,z:at.z};
        const candidate=relocateRoadsidePlot(world,spot);
        if(candidate!==spot){crop=candidate;break;}
      }
    }
    world.plots[i]=crop;
  }
  return true;
}

export function readLivingWorld(version, record, state) {
  const previousSurvey=version<16;
  if (version === 13 && record?.schemaVersion === 1 && validProvisions(record)) {
    record={...structuredClone(record), schemaVersion:2, ...buildState(), ...createMarketState(record.worldMinute)};
    version=14;
  }
  if(version===14 && record?.schemaVersion===2){
    record={...regionalState(),...structuredClone(record),schemaVersion:3};
    version=15;
  }
  if(version<15 || version>JOURNEY_VERSION)return null;
  record=migrateRoofOrnaments(record);
  if(!Array.isArray(record?.structures) || record.structures.length>MAX_STRUCTURES || !record.structures.every(s=>s && typeof s==='object') ||
     !Array.isArray(record?.plots) || record.plots.length>48 || !record.plots.every(p=>p && typeof p==='object'))return null;
  const world=structuredClone(record);
  const relocated=previousSurvey ? relocateSurvey(world) : new Set();
  if(!validLivingRecord(world) || version===17 && !recoverExpandedCoast(world,state) || !validFarming(world))return null;
  if(relocated.size && !resurveyRelocatedBuilds(world,relocated,state))return null;
  if(version<19 && !recoverGoshoBuilds(world,state))return null;
  recoverForestPlots(world);
  world.treeReadyAt??={};
  // Old journeys kept only the stump ID. Give each one a full day, and
  // persist its due time so subsequent loads do not restart the grace period.
  for(const id of world.felledTrees)world.treeReadyAt[id]??=Math.ceil(world.worldMinute)+DAY_MINUTES;
  return world;
}
