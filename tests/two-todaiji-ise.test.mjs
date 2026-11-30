import assert from 'node:assert/strict';
import test from 'node:test';
import { atlasDestinations } from '../two/atlas-destinations.js';
import { createGame } from '../two/game.js';
import { ISE_BRIDGE, ISE_RIVER, iseRiverLevel, iseRiverX } from '../two/ise-landscape.js';
import { ISE_SHRINE, iseShrinePoint } from '../two/ise-shrine-layout.js';
import { DAIBUTSU, daibutsuPoint } from '../two/pilgrimage-layout.js';
import { canDiveAt, canOccupy, constrainMove, groundHeight, regionAt, REGIONS, ROADS, TREES, terrainHeight, waterSurfaceAt } from '../two/terrain.js';
import { originalTodaijiPoint, todaijiPoint } from '../two/todaiji-geography.js';

test('the original cape and the Great Buddha hall share the rotated survey',()=>{
  const temple=REGIONS.find(r=>r.id==='todaiji');
  assert.deepEqual([temple.x,temple.z],[128,970]);
  assert.ok(terrainHeight(temple.x,temple.z)>3);
  assert.ok(terrainHeight(430,850)<0);
  assert.equal(DAIBUTSU.yaw,-Math.PI/12);
  for(const p of [[-55,290],[140,384],[230,544],[369,779],[430,850],[480,922]]){
    const q=originalTodaijiPoint(...todaijiPoint(...p));
    assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-6);
  }
  // Ground survey measured on ef631f7 before moving the cape.
  for(const [u,v,y] of [[375,815,7.312855],[441,820,5.8],[480,920,25.855595],[394,950,8.837153]])
    assert.ok(Math.abs(terrainHeight(...todaijiPoint(u,v))-y)<1e-5);
  const [x,z]=daibutsuPoint(0,25),floor=groundHeight(x,z);
  assert.ok(canOccupy(x,z,floor+.04));
});

test('the eighteenth atlas entry leads to a dry shrine and a bridge over a swimmable channel',()=>{
  const game=createGame();
  const place=atlasDestinations(game.state).find(r=>r.id==='ise');
  assert.equal(place.name,'伊勢神宮');
  assert.equal(place.glyph,'十八');
  assert.equal(REGIONS[regionAt(place.x,place.z)].id,'ise');
  const roads=ROADS.filter(road=>road.id==='ise-approach');
  assert.equal(roads.length,1);
  const [{points:approach,origin}]=roads;
  assert.equal(origin,'初日の出の浦');
  const [startX,startZ]=approach[0];
  assert.equal(REGIONS[regionAt(startX,startZ)].id,'dawn');
  assert.ok(ROADS.some(road=>road!==roads[0] && road.points.some(([x,z])=>x===startX && z===startZ)));
  const templeRoad=ROADS.find(road=>road.id==='temple-road');
  assert.ok(approach.every(([x,z])=>templeRoad.points.every(([u,v])=>Math.hypot(x-u,z-v)>60)));
  const [endX,endZ]=approach.at(-1);
  assert.deepEqual([endX,endZ],[place.x,place.z]);
  let xOnRoad=startX,zOnRoad=startZ,feet=groundHeight(startX,startZ);
  for(let i=1;i<approach.length;i++){
    const [u,v]=approach[i-1],[x,z]=approach[i];
    const steps=Math.ceil(Math.hypot(x-u,z-v)/.16);
    for(let j=1;j<=steps;j++){
      const nx=u+(x-u)*j/steps,nz=v+(z-v)*j/steps;
      const step=constrainMove(xOnRoad,zOnRoad,nx,nz,0,feet);
      assert.ok(Math.hypot(step.x-nx,step.z-nz)<.02,'blocked approach at '+[nx,nz]);
      xOnRoad=step.x;zOnRoad=step.z;
      feet=groundHeight(step.x,step.z,feet+.3);
      assert.ok(feet>waterSurfaceAt(step.x,step.z,0,feet),'wet approach at '+[nx,nz]);
    }
  }
  const giants=TREES.filter(tree=>tree.kind==='cedar' && tree.h>=50 && REGIONS[regionAt(tree.x,tree.z)].id==='ise');
  assert.ok(giants.length>=100 && giants.every(tree=>tree.h<=60));
  const {x,z,length}=ISE_BRIDGE;
  for(let u=x-length/2+.4;u<x+length/2;u+=.5){
    const deck=groundHeight(u,z);
    assert.ok(deck>waterSurfaceAt(u,z));
    assert.ok(canOccupy(u,z,deck+.04));
  }
  for(let v=ISE_RIVER.head+20;v<ISE_RIVER.mouth-18;v+=8){
    const u=iseRiverX(v);
    assert.ok(iseRiverLevel(v)-terrainHeight(u,v)>1.2);
    assert.equal(waterSurfaceAt(u,v),iseRiverLevel(v));
    assert.ok(canDiveAt(u,v,iseRiverLevel(v)-.4));
  }
  const {x:entryX,z:entryZ}=iseShrinePoint(0,8);
  const forecourt=groundHeight(entryX,entryZ,13);
  assert.ok(forecourt>terrainHeight(ISE_SHRINE.x,ISE_SHRINE.z)+.7);
  Object.assign(game.state.player,{x:place.x,z:place.z,y:groundHeight(place.x,place.z),h:0,grounded:true});
  game.step(1/60);
  assert.ok(game.state.visited.includes('ise'));
});
