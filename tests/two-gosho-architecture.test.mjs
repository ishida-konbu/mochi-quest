import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../two/game.js';
import {dressGoshoBed} from '../two/gosho-bedroom.js';
import {GOSHO_GARDEN_TREES} from '../two/gosho-planting-layout.js';
import {GOSHO_FALL_ROCKS} from '../two/gosho-stream-layout.js';
import {GOSHO_BED,GOSHO_BEDSIDE,GOSHO_BOUNDS,GOSHO_GATE,GOSHO_GALLERY,GOSHO_HALL,GOSHO_HALL_ENTRY,GOSHO_VERANDA,
  GOSHO_WALL,goshoDeckHeight,goshoGatePoint,goshoHallScreens,goshoStairs,goshoWalls} from '../two/gosho-layout.js';
import {canOccupy,constrainMove,groundHeight,overheadHeight,staticVolumeAt,terrainContactHeight,waterSurfaceAt} from '../two/terrain.js';

function walk(points,startY){
  let [[x,z],...steps]=points,y=startY??groundHeight(x,z);
  for(const [nextX,nextZ] of steps){
    const originX=x,originZ=z,count=Math.ceil(Math.hypot(nextX-x,nextZ-z)/.12);
    for(let i=1;i<=count;i++){
      const stepX=originX+(nextX-originX)*i/count,stepZ=originZ+(nextZ-originZ)*i/count;
      const step=constrainMove(x,z,stepX,stepZ,0,y);
      assert.ok(Math.hypot(step.x-stepX,step.z-stepZ)<.025,`blocked at ${stepX}, ${stepZ}`);
      x=step.x;z=step.z;y=groundHeight(x,z,y+.3);
    }
  }
  return {x,y,z};
}

test('the Kyoto avenue leads through the timber gate and up to a walkable veranda',()=>{
  const gate=GOSHO_GATE, deck=goshoDeckHeight(terrainContactHeight);
  const floor=groundHeight(gate.x,gate.z);
  assert.equal(gate.opening,7.4);
  assert.ok(overheadHeight(gate.x,gate.z,floor)-floor>=5.4);
  assert.ok(!staticVolumeAt(gate.x,gate.z,floor+.03,1.5,3.35));
  const post=goshoGatePoint(gate.pillarU,gate.pillarV);
  assert.ok(staticVolumeAt(post.x,post.z,terrainContactHeight(post.x,post.z)+.05));

  const {x,y,z}=walk([[137,-848],[123,-848],[110,-852],[94,-852],[81,-852],[81,-864],
    [GOSHO_VERANDA.x,GOSHO_VERANDA.z]]);
  assert.equal(y,deck);
  assert.ok(canOccupy(x,z,deck+.02));
  const stairs=goshoStairs(terrainContactHeight,deck);
  for(let i=1;i<stairs.length;i++)
    assert.ok(stairs[i].top>stairs[i-1].top && stairs[i].top-stairs[i-1].top<.28);
});

test('exterior shoji screen the sleeping bay and its entrance opens onto the bed',()=>{
  const h=goshoDeckHeight(terrainContactHeight),b=GOSHO_BED,end=GOSHO_BEDSIDE;
  const route=[[GOSHO_VERANDA.x,GOSHO_VERANDA.z],[81,-864.9],[81,-866.5],[78.4,-868.7],
    [76.05,-869.65],[75.3,-870.88],[75.3,-871.05],[72.5,-871.05],[end.x,end.z]];
  assert.deepEqual(walk(route,h),{...end,y:h});
  const west=goshoHallScreens(GOSHO_HALL).find(q=>q.yaw===Math.PI/2 && q.x<80);
  assert.ok(staticVolumeAt(west.x,west.z,h+.03,.12,1.41));
  const rear=goshoHallScreens(GOSHO_HALL)[7];
  assert.ok(staticVolumeAt(rear.x,rear.z,h+.03,.12,1.41));
  for(let i=0;i<=20;i++){
    const t=i/20,y=h+1.22-.64*t,z=end.z+(b.z-end.z)*t;
    assert.ok(!staticVolumeAt(end.x,z,y,.04,.09),'a clear eye line to the sleeper');
  }
});

test('the restored silk pad and pillow fit the actual platform and sleeping height',()=>{
  const shapes={}, placements=new Map();
  dressGoshoBed({shapes,part:(name,x,y,z)=>placements.set(name,{x,y,z})},0);
  const liner=shapes.goshoBedLinen,pillow=shapes.goshoBedPillow;
  liner.computeBoundingBox();pillow.computeBoundingBox();
  assert.ok(Math.abs(liner.boundingBox.max.y-GOSHO_BED.top)<1e-6);
  assert.ok(liner.boundingBox.max.x-liner.boundingBox.min.x<GOSHO_BED.width);
  assert.ok(pillow.boundingBox.max.y>GOSHO_BED.top);
  assert.equal(placements.get('goshoBedPillow').z,GOSHO_BED.pillowZ);
  assert.ok(GOSHO_BED.pillowZ<GOSHO_BED.z);
});

test('version 19 reopens a traveller from a new shoji and leaves open views and flight in place',()=>{
  const save=createGame().save(),h=goshoDeckHeight(terrainContactHeight);
  assert.equal(save.version,19);
  const edge=goshoHallScreens(GOSHO_HALL)[7];
  const p=save.player;
  Object.assign(p,{x:edge.x,y:h,z:edge.z,h:0,grounded:true});
  const reopened=createGame(save),a=reopened.state.player;
  assert.ok(reopened.restored && a.grounded);
  assert.deepEqual([a.x,a.y,a.z],[GOSHO_HALL_ENTRY.x,h,GOSHO_HALL_ENTRY.z]);
  for(const q of [{...GOSHO_BEDSIDE,y:h}, {...edge,y:h+16}]){
    Object.assign(p,{x:q.x,y:q.y,z:q.z,h:q.y-h,grounded:q.y===h});
    const r=createGame(save);
    assert.ok(r.restored);
    assert.deepEqual([r.state.player.x,r.state.player.z],[q.x,q.z]);
  }
});

test('version 19 moves only a grounded garden visitor caught in a new tree or dry rock',()=>{
  const save=createGame().save();
  for(const {x,z} of [GOSHO_GARDEN_TREES[0],GOSHO_FALL_ROCKS[0]]){
    const y=terrainContactHeight(x,z);
    assert.ok(staticVolumeAt(x,z,y+.025,.26,1.66,true));
    Object.assign(save.player,{x,y,z,h:0,grounded:true,diveDepth:0});
    const opened=createGame(save),p=opened.state.player;
    assert.ok(opened.restored && p.grounded);
    assert.ok(Math.hypot(p.x-x,p.z-z)>0 && Math.hypot(p.x-x,p.z-z)<4);
    assert.ok(p.y>waterSurfaceAt(p.x,p.z,0,p.y));
    assert.ok(!staticVolumeAt(p.x,p.z,p.y+.025,.26,1.66,true));
  }
  const clear={x:37,z:-875};
  Object.assign(save.player,{...clear,y:terrainContactHeight(clear.x,clear.z)});
  const slope=createGame(save).state.player;
  assert.deepEqual([slope.x,slope.z],[clear.x,clear.z]);
  const pool={x:77,z:-833};
  Object.assign(save.player,{...pool,y:waterSurfaceAt(pool.x,pool.z)-.95,grounded:false,diveDepth:.38});
  const swimmer=createGame(save).state.player;
  assert.deepEqual([swimmer.x,swimmer.z],[pool.x,pool.z]);
  assert.ok(swimmer.inWater && swimmer.diveDepth>.2);
});

test('the clay perimeter fits the western slope and the building roofs allow flight above them',()=>{
  const walls=goshoWalls(terrainContactHeight),b=GOSHO_BOUNDS;
  const high=Math.max(...walls.map(w=>w.start.grade)),low=Math.min(...walls.map(w=>w.start.grade));
  assert.ok(high-low>25,'the enclosure follows the existing hillside');
  for(const z of [b.north+9,-853,b.south-9]){
    const earth=terrainContactHeight(b.west,z);
    assert.ok(staticVolumeAt(b.west,z,earth+.045,.12,1.42));
    assert.ok(!staticVolumeAt(b.west,z,earth+GOSHO_WALL.eave+GOSHO_WALL.rise+.65,.12,1.42));
  }
  const h=GOSHO_HALL, deck=goshoDeckHeight(terrainContactHeight);
  assert.ok(overheadHeight(h.x,h.z,deck)>deck+4);
  assert.ok(!staticVolumeAt(h.x,h.z,deck+h.wallHeight+h.rise+.45,.16,1.42));
  for(let x=82;x<105;x+=.2){
    const {z}=GOSHO_GALLERY;
    assert.equal(groundHeight(x,z,deck),deck);
    assert.ok(canOccupy(x,z,deck+.025));
  }
});
