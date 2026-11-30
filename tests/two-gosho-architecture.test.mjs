import test from 'node:test';
import assert from 'node:assert/strict';
import {GOSHO_BOUNDS,GOSHO_GATE,GOSHO_GALLERY,GOSHO_HALL,GOSHO_VERANDA,GOSHO_WALL,
  goshoDeckHeight,goshoGatePoint,goshoStairs,goshoWalls} from '../two/gosho-layout.js';
import {canOccupy,constrainMove,groundHeight,overheadHeight,staticVolumeAt,terrainContactHeight} from '../two/terrain.js';

test('the Kyoto avenue leads through the timber gate and up to a walkable veranda',()=>{
  const gate=GOSHO_GATE, deck=goshoDeckHeight(terrainContactHeight);
  const floor=groundHeight(gate.x,gate.z);
  assert.equal(gate.opening,7.4);
  assert.ok(overheadHeight(gate.x,gate.z,floor)-floor>=5.4);
  assert.ok(!staticVolumeAt(gate.x,gate.z,floor+.03,1.5,3.35));
  const post=goshoGatePoint(gate.pillarU,gate.pillarV);
  assert.ok(staticVolumeAt(post.x,post.z,terrainContactHeight(post.x,post.z)+.05));

  let x=137,z=-848,y=groundHeight(x,z);
  const points=[[123,-848],[110,-852],[94,-852],[81,-852],[81,-864],[GOSHO_VERANDA.x,GOSHO_VERANDA.z]];
  for(const [nextX,nextZ] of points){
    const originX=x,originZ=z,count=Math.ceil(Math.hypot(nextX-x,nextZ-z)/.12);
    for(let i=1;i<=count;i++){
      const stepX=originX+(nextX-originX)*i/count,stepZ=originZ+(nextZ-originZ)*i/count;
      const step=constrainMove(x,z,stepX,stepZ,0,y);
      assert.ok(Math.hypot(step.x-stepX,step.z-stepZ)<.025,`blocked at ${stepX}, ${stepZ}`);
      x=step.x;z=step.z;y=groundHeight(x,z,y+.3);
    }
  }
  assert.equal(y,deck);
  assert.ok(canOccupy(x,z,deck+.02));
  const stairs=goshoStairs(terrainContactHeight,deck);
  for(let i=1;i<stairs.length;i++)
    assert.ok(stairs[i].top>stairs[i-1].top && stairs[i].top-stairs[i-1].top<.28);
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
