import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame } from '../two/game.js';
import { inIseSanctum,iseApproachDistrictAt,iseDistrictAt,iseSceneDistrictAt,onIseSacredGround } from '../two/ise-landscape.js';
import { iseSwardCover } from '../two/ise-sward-layout.js';
import { journeyMusicCue } from '../two/journey-music.js';
import { upcomingMusicCue } from '../two/soundscape.js';
import { BOUND,REGIONS,WATER_Y,groundHeight,landholdingRegionAt,regionAt,sceneRegionAt,shoreDistance } from '../two/terrain.js';
import { mapPoint,restoreMapGoal,savedMapGoal } from '../two/wayfinding.js';

const scene=(x,z)=>REGIONS[sceneRegionAt(x,z)].id;
const oldScene=(x,z)=>iseDistrictAt(x,z) || iseApproachDistrictAt(x,z);

function edge(testAt,point,inside,outside){
  assert.ok(testAt(...point(inside)));
  assert.ok(!testAt(...point(outside)));
  for(let i=0;i<16;i++){
    const mid=(inside+outside)/2;
    if(testAt(...point(mid)))inside=mid;else outside=mid;
  }
  return (inside+outside)/2;
}

test('Tokowaka grows from the old winding boundary by about 100 metres in every direction',()=>{
  for(const [point,inside,oldOutside,newOutside] of [
    [z=>[290,z],525,500,400], [z=>[545,z],530,490,398],
    [x=>[x,650],360,330,235], [x=>[x,620],640,690,785], [z=>[500,z],720,770,861],
  ]){
    const before=edge(oldScene,point,inside,oldOutside);
    const after=edge(iseSceneDistrictAt,point,inside,newOutside);
    assert.ok(Math.abs(Math.abs(after-before)-100)<1.5,[point(before),point(after)]);
  }
  for(const [x,z,expected] of [[302,175,'dawn'],[-55,290,'moon'],[128,970,'todaiji'],
    [290,415,'dawn'],[290,420,'ise'],[246,650,'ise'],[242,650,'todaiji'],
    [545,406,'ise'],[545,402,'dawn'],[768,620,'ise'],[775,620,'todaiji'],
    [500,842,'ise'],[500,848,'todaiji'],[773,547,'todaiji']]){
    assert.equal(scene(x,z),expected);
    assert.equal(scene(x+2*BOUND,z),expected);
  }
});

test('offshore scene names, music and map pins agree while the land and sanctum keep their limits',()=>{
  const game=createGame(),{state}=game,p=state.player;
  for(const [x,z,oldId] of [[290,420,'dawn'],[246,650,'todaiji'],[723,620,'todaiji'],[500,780,'todaiji']]){
    assert.equal(REGIONS[regionAt(x,z)].id,oldId);
    assert.equal(REGIONS[landholdingRegionAt(x,z)].id,oldId);
    assert.equal(onIseSacredGround(x,z),false);
    assert.equal(inIseSanctum(x,z),false);
    assert.equal(iseSwardCover(x,z),0);
    const sea=shoreDistance(x,z)<0;
    const level=groundHeight(x,z);
    Object.assign(p,{x,z,y:sea?WATER_Y:level,h:0,mode:'normal',grounded:!sea});
    game.step(1/60);
    assert.equal(state.region,'常若の餅宮');
    assert.equal(state.regionId,'ise');
    assert.equal(state.holdingsRegion,oldId);
    assert.equal(journeyMusicCue(state,false),'ise');
    assert.equal(mapPoint(x,z).region,'ise');
    assert.equal(restoreMapGoal(savedMapGoal(mapPoint(x,z)),[]).region,'ise');
  }
  assert.ok(shoreDistance(723,620)<0 && shoreDistance(500,780)<0);
  assert.ok(!state.visited.includes('ise'),'an outer scene label alone does not grant the shrine stamp');
  assert.equal(journeyMusicCue({regionId:'ise',player:{...p,skiff:{}}},false),'boat');
  assert.equal(journeyMusicCue({regionId:'ise',player:{...p,mount:'bike'}},false),'bike');
  assert.equal(upcomingMusicCue({regionId:'todaiji',player:{x:775,z:620,y:10,vx:-3,vz:0}},'todaiji',[]),'ise');
  assert.equal(upcomingMusicCue({regionId:'ise',player:{x:768,z:620,y:10,vx:3,vz:0}},'ise',[]),'todaiji');
});
