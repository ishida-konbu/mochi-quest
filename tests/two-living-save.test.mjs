import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../two/game.js';
import { openJourneyStorage } from '../two/journey-storage.js';
import { SAVE_KEY, LEGACY_KEY, BACKUP_KEY, PREVIOUS_KEY, SETTINGS_KEY, decodeJourney, replaceJourney } from '../two/journey-transfer.js';
import { BASIC_RECIPE, craftRecipe } from '../two/living-craft.js';
import { JOURNEY_VERSION } from '../two/living-save.js';
import { surveySite, timberTree } from '../two/living-build.js';
import { goshoBuildOverlap } from '../two/living-build-land.js';
import { farmGroundClear } from '../two/p5-farming.js';
import { nearIseApproach, relocateTodaijiPosition, terrainContactHeight, waterDepth } from '../two/terrain.js';
import { todaijiYaw } from '../two/todaiji-geography.js';

function mockStore(initial) {
  const data = new Map(initial);
  return { getItem:key=>data.get(key) ?? null, setItem:(key,v)=>data.set(key,v), removeItem:key=>data.delete(key) };
}
test('v2 through v12 keep the old journey intact and introduce one set of provisions', () => {
  const sample = createGame().save();
  for (let version=2; version<=12; version++) {
    const old=structuredClone(sample);
    old.version=version;delete old.livingWorld;
    old.score=27;
    old.items.length=version===2 ? 36 : version<=4 ? 48 : version===5 ? 56 : version===6 ? 62 : old.items.length;
    old.bikes.length=version===2 ? 6 : version<=4 ? 10 : version<=6 ? 14 : old.bikes.length;
    const game=createGame(old);
    assert.ok(game.restored,'v'+version);
    const world=game.state.livingWorld;
    assert.equal(world.wallet,24);
    assert.ok(world.worldMinute<1440);
    assert.ok(craftRecipe(world,BASIC_RECIPE,{regionId:'river'}).ok);
    const copy=createGame(game.save());
    assert.ok(copy.restored);
    assert.deepEqual(copy.state.livingWorld,world);
    assert.equal(copy.state.score,27);
  }
});
test('a stale writer, quota failure, and a corrupt file preserve the last playable record', () => {
  const original=JSON.stringify(createGame().save());
  const storage=mockStore([[LEGACY_KEY,original]]);
  const first=openJourneyStorage(storage), stale=openJourneyStorage(storage);
  const snapshot=JSON.parse(original);
  snapshot.livingWorld.revision++;
  first.write(snapshot);
  assert.equal(storage.getItem(LEGACY_KEY),original);
  assert.throws(()=>stale.write(snapshot),/conflict/);
  const good=storage.getItem(SAVE_KEY);
  const set=storage.setItem;
  storage.setItem=(key,value)=>{if(key===SAVE_KEY) throw new Error('quota');set(key,value);};
  snapshot.livingWorld.revision++;
  assert.throws(()=>first.write(snapshot),/quota/);
  assert.equal(storage.getItem(SAVE_KEY),good);
  assert.equal(storage.getItem(PREVIOUS_KEY),good);
  const settings={sound:false,yaw:0,goal:null};
  for(const broken of [{...snapshot,version:100},{...snapshot,livingWorld:null},
    {...snapshot,livingWorld:{...snapshot.livingWorld,inventory:{rice:-3}}}]) {
    assert.equal(decodeJourney({format:1,journey:broken,settings},createGame),null);
  }
  assert.equal(storage.getItem(SAVE_KEY),good);
  storage.setItem=set;
  replaceJourney(storage,settings,null);
  assert.equal(openJourneyStorage(storage).original,null);
  assert.equal(storage.getItem(BACKUP_KEY),good);
  assert.equal(JSON.parse(storage.getItem(SETTINGS_KEY)).sound,false);
  const next=openJourneyStorage(storage);
  next.write(createGame().save());
  next.write(snapshot);
  assert.equal(storage.getItem(BACKUP_KEY),good);
});

test('v13 migrates the existing purse, work, off-screen clock and notebook once', () => {
  const old=createGame().save();
  old.version=13;
  const w=old.livingWorld;
  for(const key of ['structures','felledTrees','wood','nextStructureId','market'])delete w[key];
  w.schemaVersion=1;w.wallet=395;w.worldMinute=49367;w.revision=75;
  craftRecipe(w,BASIC_RECIPE,{regionId:'river'});
  const restored=createGame(old);
  assert.ok(restored.restored);
  const current=restored.save();
  assert.equal(current.version,JOURNEY_VERSION);
  assert.equal(current.livingWorld.schemaVersion,3);
  for(const key of ['wallet','worldMinute','revision','recipes','batches','costs','inventory'])
    assert.deepEqual(current.livingWorld[key],w[key],key);
  assert.equal(current.livingWorld.market.lastBucket,Math.floor(w.worldMinute/15));
  assert.deepEqual(current.notebook,old.notebook);
  assert.deepEqual(createGame(current).state.livingWorld,current.livingWorld);
  assert.equal(createGame({...current,livingWorld:w}).restored,false);
});

test('v15 travellers, homesteads and stumps move with the Todaiji peninsula once', () => {
  const old=createGame().save();
  old.version=15;
  const camp={id:'build-1',kind:'camp',x:286,y:3.4301625293913207,z:785,yaw:.4,
    terrain:'plain',regionId:'todaiji',foundationWood:0};
  const floor={id:'build-2',kind:'floor',x:269,y:3.7255039069749336,z:781,yaw:.25,
    terrain:'slope',regionId:'todaiji',foundationWood:1,campId:camp.id};
  const {foundationWood,...support}=floor;
  const walls=['posts','wall','roof'].map((kind,i)=>({...support,id:'build-'+(i+3),kind,parentId:floor.id}));
  const stump='cedar:902028:28135:78732';
  Object.assign(old.livingWorld,{structures:[camp,floor,...walls],nextStructureId:6,
    felledTrees:[stump],treeReadyAt:{[stump]:1600}});
  Object.assign(old.player,{x:floor.x,y:floor.y+.18,z:floor.z,heading:.8,vx:1.1,vz:2.4});
  Object.assign(old.turtle,{x:300,z:900,homeX:303,homeZ:902});
  old.visited.push('todaiji');
  const before=structuredClone(old);
  const game=createGame(old);
  assert.ok(game.restored);
  assert.deepEqual(old,before);
  const next=game.save(), p=next.player, close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7, a+' differs from '+b);
  const [x,z]=relocateTodaijiPosition(floor.x,floor.z);
  close(p.x,x);close(p.z,z);close(p.heading,todaijiYaw(.8,floor.x,floor.z));
  close(Math.hypot(p.vx,p.vz),Math.hypot(1.1,2.4));
  assert.deepEqual([next.turtle.x,next.turtle.z],relocateTodaijiPosition(old.turtle.x,old.turtle.z));
  assert.deepEqual([next.turtle.homeX,next.turtle.homeZ],relocateTodaijiPosition(old.turtle.homeX,old.turtle.homeZ));
  const newFloor=next.livingWorld.structures[1];
  close(newFloor.x,x);close(newFloor.z,z);close(p.y,newFloor.y+.18);
  for(const part of next.livingWorld.structures.slice(2)){
    assert.equal(part.parentId,newFloor.id);
    for(const key of ['x','y','z','yaw'])close(part[key],newFloor[key]);
  }
  assert.ok(timberTree(stump));
  assert.deepEqual(next.livingWorld.treeReadyAt,{[stump]:1600});
  assert.deepEqual(next.visited,old.visited);
  const loaded=createGame(next);
  assert.ok(loaded.restored);
  assert.deepEqual(loaded.save(),next);
});

test('a dawn campsite and its yuzu plot reopen beside the new Ise road', () => {
  const old=createGame().save();
  old.version=15;
  const former={id:'build-1',kind:'camp',x:292,y:4.212563012384065,z:215,yaw:0,
    terrain:'plain',regionId:'dawn',foundationWood:0};
  const yuzu={id:'p5.plot.1',crop:'yuzu',x:285,y:4.105367878834251,z:218,region:'dawn',campId:former.id,
    irrigated:false,planted:480,lastMinute:480,waterUntil:1920,growth:0,harvests:0};
  Object.assign(old.livingWorld,{structures:[former],nextStructureId:2,plots:[yuzu],nextPlotId:2});
  assert.ok(nearIseApproach(yuzu.x,yuzu.z,2));
  const game=createGame(old);
  assert.ok(game.restored);
  const {structures:[camp],plots:[plot]}=game.state.livingWorld;
  assert.equal(camp.id,former.id);
  assert.equal(camp.regionId,former.regionId);
  assert.ok(Math.hypot(camp.x-former.x,camp.z-former.z)<18);
  assert.ok(Math.hypot(plot.x-yuzu.x,plot.z-yuzu.z)<18);
  assert.equal(nearIseApproach(plot.x,plot.z,2),false);
  assert.deepEqual({...plot,x:yuzu.x,y:yuzu.y,z:yuzu.z},yuzu);
  assert.ok(createGame(game.save()).restored);
});

test('an enlarged-coast campsite and its yuzu plot survive the return to the original shore', () => {
  const old=createGame().save();
  old.version=17;
  const camp={id:'build-1',kind:'camp',x:455,y:5.150732533451522,z:301,yaw:.37,terrain:'slope',
    regionId:'dawn',foundationWood:4};
  const plot={id:'p5.plot.1',crop:'yuzu',x:447,y:5.053054800617326,z:301,region:'dawn',campId:camp.id,
    irrigated:false,planted:480,lastMinute:480,waterUntil:1920,growth:0,harvests:0};
  Object.assign(old.livingWorld,{structures:[camp],nextStructureId:2,plots:[plot],nextPlotId:2});
  assert.ok(waterDepth(camp.x,camp.z)>1);
  const game=createGame(old);
  assert.ok(game.restored);
  const next=game.save();
  const {structures:[newCamp],plots:[newPlot]}=next.livingWorld;
  assert.equal(newCamp.id,camp.id);
  assert.equal(newCamp.regionId,camp.regionId);
  assert.equal(newCamp.yaw,camp.yaw);
  assert.equal(waterDepth(newCamp.x,newCamp.z),0);
  assert.equal(newPlot.y,terrainContactHeight(newPlot.x,newPlot.z));
  assert.equal(waterDepth(newPlot.x,newPlot.z),0);
  assert.deepEqual({...newPlot,x:plot.x,y:plot.y,z:plot.z},plot);
  assert.deepEqual(createGame(next).save(),next);
});

test('resting at a built camp settles a distant staffed region once and preserves placement on a floor', async () => {
  const {placeStructure,syncBuildTerrain,withBuildTerrain}=await import('../two/living-build.js');
  const {listMochi,suggestedPrice,collectSales}=await import('../two/living-market.js');
  const game=createGame(), state=game.state, world=state.livingWorld, p=state.player;
  world.market.seed=1717;
  const install=(kind,x,z)=>{const r=placeStructure(world,kind,{x,z,yaw:0},{state});assert.ok(r.ok,r.reason);return r.structure;};
  syncBuildTerrain(world);
  try {
    const camp=install('camp',20,87), floor=install('floor',28,96), shelf=install('stand',31,-54);
    const batch=craftRecipe(world,BASIC_RECIPE,{regionId:'river'}).batch;
    const price=suggestedPrice(batch);
    assert.ok(listMochi(world,shelf.id,batch.id,4,price).ok);
    Object.assign(p,{x:camp.x+.7,y:camp.y,z:camp.z+.9,h:0,grounded:true});
    assert.equal(game.restSite(),'野営地の寝床');
    assert.ok(game.waitUntil(18).ok);
    assert.equal(world.market.stands[shelf.id].cashbox,4*price);
    Object.assign(p,{x:floor.x,y:floor.y+.18,z:floor.z,h:0});
    const copy=game.save();
    const loaded=withBuildTerrain(null,()=>createGame(copy));
    assert.ok(loaded.restored);
    assert.ok(Math.abs(loaded.state.player.y-p.y)<.025,'standing on own floor after reload');
    assert.deepEqual(loaded.state.livingWorld,world);
    const purse=world.wallet;
    assert.ok(collectSales(world,shelf.id).ok);
    assert.equal(world.wallet,purse+4*price);
    assert.equal(collectSales(world,shelf.id).ok,false);
  } finally {syncBuildTerrain(null);}
});


test('an older yuzu plot keeps its original place after the forest lanterns move into the grove', () => {
  const snapshot=createGame().save();
  snapshot.version=18;
  // The campsite and field were placed through the 433f965 build and farm surveys.
  const camp={id:'build-1',kind:'camp',x:311.33962722695975,y:6.784854694845019,z:509.11478720302284,
    yaw:0,terrain:'slope',regionId:'dawn',foundationWood:1};
  const former={id:'p5.plot.1',crop:'yuzu',x:304,y:5.07572770723388,z:507.5,region:'dawn',campId:camp.id,
    irrigated:false,planted:480,lastMinute:480,waterUntil:1920,growth:0,harvests:0};
  Object.assign(snapshot.livingWorld,{structures:[camp],nextStructureId:2,plots:[former],nextPlotId:2});
  const game=createGame(snapshot);
  assert.ok(game.restored);
  const {structures,plots:[restored]}=game.state.livingWorld;
  assert.deepEqual(structures,[camp]);
  assert.deepEqual(restored,former);
  assert.ok(farmGroundClear(restored.x,restored.z,restored.y,restored.crop));
  const roundTrip=createGame(game.save());
  assert.ok(roundTrip.restored);
  assert.deepEqual(roundTrip.state.livingWorld.plots,[former]);
});


test('a legacy Kyoto camp and its furnished hut move together out of the new Gosho grounds',()=>{
  const old=createGame().save(),world=old.livingWorld;
  old.version=18;
  const slope={yaw:0,terrain:'slope',regionId:'kyo'},campId='build-1',parentId='build-2';
  const floor={...slope,x:101,y:6.701952972418404,z:-860,campId};
  // Built by the normal construction entry point at f74391c.
  world.structures=[
    {...slope,id:campId,kind:'camp',x:105,z:-860,y:6.526961427985829,foundationWood:1},
    {...floor,id:parentId,kind:'floor',foundationWood:1},
    ...['posts','wall','roof'].map((kind,i)=>({...floor,id:'build-'+(3+i),kind,parentId})),
    {...floor,id:'build-6',kind:'chest',x:101.69,y:6.881952972418404,z:-860.57,parentId,
      inventory:{rice:200},costs:{rice:4},batches:[]},
  ];
  world.nextStructureId=7;
  assert.ok(world.structures.every(goshoBuildOverlap));
  assert.equal(surveySite(world,'camp',{x:105,z:-860,yaw:0}).ok,false);
  const game=createGame(old);
  assert.ok(game.restored);
  const current=game.save(),structures=current.livingWorld.structures;
  assert.equal(current.version,19);
  assert.equal(structures.length,world.structures.length);
  assert.ok(structures.every(s=>!goshoBuildOverlap(s)&&s.regionId==='kyo'));
  const dx=structures[0].x-world.structures[0].x,dz=structures[0].z-world.structures[0].z;
  for(const [i,s] of structures.entries()){
    const previous=world.structures[i];
    assert.equal(s.id,previous.id);
    assert.equal(s.parentId,previous.parentId);
    assert.equal(s.campId,previous.campId);
    assert.ok(Math.hypot(s.x-previous.x-dx,s.z-previous.z-dz)<1e-9);
  }
  assert.deepEqual(structures.at(-1).inventory,{rice:200});
  assert.deepEqual(structures.at(-1).costs,{rice:4});
  const reopened=createGame(current);
  assert.ok(reopened.restored);
  assert.deepEqual(reopened.state.livingWorld.structures,structures);
});

test('legacy rural holdings beyond the estate are rechecked after it transplants trees',()=>{
  const old=createGame().save(),world=old.livingWorld;
  old.version=18;
  // The former footing was surveyed and built at f74391c, outside the estate.
  const camp={id:'build-1',kind:'camp',x:67.5,z:-775,y:1.8408413151037115,
    yaw:0,terrain:'bank',regionId:'kyo',foundationWood:0};
  world.structures=[camp];
  world.nextStructureId=2;
  assert.equal(goshoBuildOverlap(camp),false);
  assert.equal(surveySite(world,'camp',camp,{excludeId:camp.id}).ok,false);
  const reopened=createGame(old);
  assert.ok(reopened.restored);
  const [moved]=reopened.state.livingWorld.structures;
  assert.equal(moved.id,camp.id);
  assert.equal(moved.regionId,camp.regionId);
  const displacement=Math.hypot(moved.x-camp.x,moved.z-camp.z);
  assert.ok(displacement>0 && displacement<24);
  assert.ok(createGame(reopened.save()).restored);

  // A prior pruning record still identifies the same cedar after transplanting.
  const id='cedar:335547:10104:-80999';
  world.felledTrees=[id];
  world.treeReadyAt={[id]:1920};
  const leftInPlace=createGame(old);
  assert.ok(leftInPlace.restored);
  assert.deepEqual(leftInPlace.state.livingWorld.structures,[camp]);
  assert.deepEqual(leftInPlace.state.livingWorld.felledTrees,[id]);
});
