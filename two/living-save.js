import { createHoldings, validHoldings } from './living-resources.js';
import { craftState, validCraftState } from './living-craft.js';
import { buildState, validBuildState } from './living-build-state.js';
import { createMarketState, validMarketState } from './living-market.js';
import { DAY_MINUTES, INITIAL_WORLD_MINUTE } from './world-clock.js';

import { createRegionalLedger, validRegionalLedger } from './p5-ledger.js';

import { createLessonsState, validLessonsState } from './p5-lessons.js';
import { validFarming } from './p5-farming.js';
import { validTrade } from './p5-trade.js';
import {createMakingState,validMakingState} from './p5-build-account.js';
import {migrateRoofOrnaments} from './p55-roof-socket-migration.js';
export const JOURNEY_VERSION = 15;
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

export function readLivingWorld(version, record) {
  if (version === 13 && record?.schemaVersion === 1 && validProvisions(record)) {
    record={...structuredClone(record), schemaVersion:2, ...buildState(), ...createMarketState(record.worldMinute)};
    version=14;
  }
  if(version===14 && record?.schemaVersion===2){
    record={...regionalState(),...structuredClone(record),schemaVersion:3};
    version=JOURNEY_VERSION;
  }
  if(version!==JOURNEY_VERSION)return null;
  record=migrateRoofOrnaments(record);
  if(!validLivingWorld(record))return null;
  const world=structuredClone(record);
  world.treeReadyAt??={};
  // Old journeys kept only the stump ID. Give each one a full day, and
  // persist its due time so subsequent loads do not restart the grace period.
  for(const id of world.felledTrees)world.treeReadyAt[id]??=Math.ceil(world.worldMinute)+DAY_MINUTES;
  return world;
}
