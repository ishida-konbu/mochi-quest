import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../two/game.js';
import {GOSHO_GATE} from '../two/gosho-layout.js';
import {GOSHO_POND,goshoBasin,goshoShorePoint,gardenBridgePoint} from '../two/gosho-garden-layout.js';
import {terrainContactHeight as ground,groundHeight,swimSurfaceAt,waterSurfaceAt,canOccupy} from '../two/terrain.js';
import {atlasDestinations} from '../two/atlas-destinations.js';

test('the pond has a dry island and a walkable arched bridge, without changing the western mountain grade',()=>{
  const {level}=GOSHO_POND;
  assert.equal(goshoBasin(36,-875,28.75),28.75);
  for(const a of [0,.7,1.7,3,-1.4]){
    const wet=goshoShorePoint(a,.72),dry=goshoShorePoint(a,1.08);
    assert.equal(waterSurfaceAt(wet.x,wet.z),level);
    assert.equal(swimSurfaceAt(wet.x,wet.z),level);
    assert.ok(ground(dry.x,dry.z)>level);
  }
  assert.ok(ground(74.8,-829.8)>level+.65);
  for(let i=0;i<=60;i++){
    const q=gardenBridgePoint(i/60,0,ground),floor=groundHeight(q.x,q.z,q.y+.2);
    assert.ok(floor>ground(q.x,q.z)+.015);
    assert.ok(Math.abs(floor-q.y)<.06);
    assert.ok(canOccupy(q.x,q.z,floor,.26,1.66));
  }
});

test('the street reaches the open gate by day; it stops walkers at night and leaves the air above the wall open',()=>{
  const go=(minute,flying)=>{
    const game=createGame(),p=game.state.player,x=136,z=flying?-835:GOSHO_GATE.z;
    Object.assign(p,{x,z,y:ground(x,z),h:0,mode:flying?'habutae':'normal',grounded:true});
    game.state.livingWorld.worldMinute=minute;
    if(flying)for(let i=0;i<23;i++)game.step(.08,{jump:true,pauseClock:true});
    for(let i=0;i<55;i++)game.step(.08,{x:-1,jump:flying && i<25,pauseClock:true});
    return p.x;
  };
  assert.ok(go(600,false)<GOSHO_GATE.x-5);
  const closed=go(1350,false);
  assert.ok(closed>GOSHO_GATE.x && closed<GOSHO_GATE.x+.6);
  assert.ok(go(1350,true)<GOSHO_GATE.x-10);
});

test('the palace landmark arrives outside and a traveller saved inside the former wall can resume on the street',()=>{
  const game=createGame(),dest=atlasDestinations(game.state).find(d=>d.id==='landmark-gosho');
  assert.equal(dest.region,'kyo');assert.equal(dest.name,'御所');assert.ok(dest.x>GOSHO_GATE.x);
  const journal=game.save(),x=128,z=-831;
  journal.version=18;
  Object.assign(journal.player,{x,z,y:ground(x,z),h:0,mount:null,mode:'normal'});
  const resumed=createGame(journal);
  assert.ok(resumed.restored);
  assert.deepEqual([resumed.state.player.x,resumed.state.player.z],[dest.x,dest.z]);
});
