import { createHoldings, validHoldings } from './living-resources.js';
import { craftState, validCraftState } from './living-craft.js';
import { buildState, validBuildState, MAX_STRUCTURES } from './living-build-state.js';
import { createMarketState, validMarketState } from './living-market.js';
import { DAY_MINUTES, INITIAL_WORLD_MINUTE } from './world-clock.js';

import { createRegionalLedger, validRegionalLedger } from './p5-ledger.js';

import { createLessonsState, validLessonsState } from './p5-lessons.js';
import { validFarming } from './p5-farming.js';
import { validTrade } from './p5-trade.js';
import {createMakingState,validMakingState} from './p5-build-account.js';
import {migrateRoofOrnaments} from './p55-roof-socket-migration.js';
import { relocateTodaijiPosition, terrainContactHeight } from './terrain.js';
import { todaijiYaw } from './todaiji-geography.js';
import { resurveyRelocatedBuilds } from './living-build.js';
export const JOURNEY_VERSION = 16;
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
    validHoldings(world) && validCraftState(world);
}

export function validLivingWorld(world) {
  return world?.schemaVersion === 3 && typeof world.timberChoice==='boolean' && Array.isArray(world.structures) && world.structures.every(s=>s && typeof s==='object') && validRegionalLedger(world) && validLessonsState(world) && validFarming(world) && validTrade(world) && validProvisions(world) && validBuildState(world) && validMakingState(world) && validMarketState(world);
}

function relocateSurvey(world) {
  const structures=new Map(world.structures.map(s=>[s.id,s]));
  const moved=new Set();
  world.structures=world.structures.map(s=>{
    const origin=structures.get(s.campId) ?? s;
    if(![origin.x,origin.z,s.x,s.z,s.yaw].every(Number.isFinite) || Math.abs(s.yaw)>2*Math.PI)return s;
    const [x,z]=relocateTodaijiPosition(origin.x,origin.z);
    if(x===origin.x && z===origin.z)return s;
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
  return moved;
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
  if(version!==15 && version!==JOURNEY_VERSION)return null;
  record=migrateRoofOrnaments(record);
  if(!Array.isArray(record?.structures) || record.structures.length>MAX_STRUCTURES || !record.structures.every(s=>s && typeof s==='object') ||
     !Array.isArray(record?.plots) || record.plots.length>48 || !record.plots.every(p=>p && typeof p==='object'))return null;
  const world=structuredClone(record);
  const relocated=previousSurvey ? relocateSurvey(world) : new Set();
  if(!validLivingWorld(world))return null;
  if(relocated.size && !resurveyRelocatedBuilds(world,relocated,state))return null;
  world.treeReadyAt??={};
  // Old journeys kept only the stump ID. Give each one a full day, and
  // persist its due time so subsequent loads do not restart the grace period.
  for(const id of world.felledTrees)world.treeReadyAt[id]??=Math.ceil(world.worldMinute)+DAY_MINUTES;
  return world;
}
