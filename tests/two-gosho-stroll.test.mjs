import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3,CatmullRomCurve3 } from '../two/vendor/three.module.min.js';
import { GOSHO_GARDEN_TREES,GOSHO_FALLS_WALK } from '../two/gosho-planting-layout.js';
import { GOSHO_WALKS,distanceToWalk,pondRadius } from '../two/gosho-garden-layout.js';
import { nearGoshoStream,goshoStreamBridgePoint,GOSHO_STREAM_BRIDGE } from '../two/gosho-stream-layout.js';
import { inGoshoEstate,goshoStructureAt } from '../two/gosho-layout.js';
import { GOSHO_LAWN } from '../two/gosho-household-layout.js';
import { canOccupy,groundHeight,terrainContactHeight,waterSurfaceAt } from '../two/terrain.js';

test('the planted circuit, waterfall lookout and stone crossing can be walked without hitting branches or entering the water',()=>{
  const bridge=GOSHO_STREAM_BRIDGE,ax=bridge.from[0],az=bridge.from[1];
  const dx=bridge.to[0]-ax,dz=bridge.to[1]-az,distance=dx*dx+dz*dz;
  let crossed=false;
  for(const walk of GOSHO_WALKS){
    const curve=new CatmullRomCurve3(walk.points.map(([x,z])=>new Vector3(x,0,z)));
    let previous;
    const steps=Math.ceil(curve.getLength()/.085);
    for(let i=0;i<=steps;i++){
      const {x,z}=curve.getPointAt(i/steps),soil=terrainContactHeight(x,z);
      const along=((x-ax)*dx+(z-az)*dz)/distance;
      const onBridge=along>=0 && along<=1 && Math.abs((x-ax)*dz-(z-az)*dx)<Math.sqrt(distance)*bridge.width*.5;
      const hint=onBridge ? goshoStreamBridgePoint(along,0,terrainContactHeight).y : soil;
      const feet=groundHeight(x,z,hint+.22);
      assert.ok(canOccupy(x,z,feet,.26,1.66),`obstructed path at ${x}, ${z}`);
      assert.ok(feet>=waterSurfaceAt(x,z,0,feet)-.001,`wet path at ${x}, ${z}`);
      if(previous!==undefined)assert.ok(Math.abs(feet-previous)<.33,`ledge at ${x}, ${z}`);
      if(onBridge && nearGoshoStream(x,z))crossed=true;
      previous=feet;
    }
  }
  assert.ok(crossed);
  assert.ok(GOSHO_WALKS.includes(GOSHO_FALLS_WALK));
});

test('specimen trees fill distinct bays around the pond and leave dry roots, eaves, gates, playing field and paths clear',()=>{
  assert.ok(new Set(GOSHO_GARDEN_TREES.map(q=>q.kind)).size>=5);
  for(const q of GOSHO_GARDEN_TREES){
    assert.ok(inGoshoEstate(q.x,q.z));
    assert.ok(!goshoStructureAt(q.x,q.z,.5));
    assert.ok(pondRadius(q.x,q.z)>1 && !nearGoshoStream(q.x,q.z,.45));
    assert.ok(GOSHO_WALKS.every(w=>distanceToWalk(q.x,q.z,w)>w.w/2+.52));
    assert.ok(Math.hypot((q.x-GOSHO_LAWN.x)/GOSHO_LAWN.width,(q.z-GOSHO_LAWN.z)/GOSHO_LAWN.depth)>1.35);
  }
});
