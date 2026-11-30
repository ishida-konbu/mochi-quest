import test from 'node:test';
import assert from 'node:assert/strict';
import { ISE_CARRIAGE_STOP, ISE_PRAYER, onIseBridge } from '../two/ise-landscape.js';
import { ISE_SHRINE } from '../two/ise-shrine-layout.js';
import { SAIMOCHI_REST, SAIMOCHI_ROUTE, SAIMOCHI_TIMES, saimochiCarriagePose, saimochiPose } from '../two/saimochi-pilgrimage.js';
import { nearRoad, staticVolumeAt, waterDepth } from '../two/terrain.js';

test('Saimochi rides the existing Kyoto roads and reaches the shrine only from the dawn approach', ()=>{
  const start=saimochiCarriagePose(0),far=SAIMOCHI_TIMES.arrive;
  assert.ok(start.z<-750);
  assert.ok(SAIMOCHI_ROUTE.points.some(([x,z])=>Math.hypot(x-290,z-182)<.01));
  assert.ok(SAIMOCHI_ROUTE.points.some(([x,z])=>onIseBridge(x,z)));
  assert.ok(SAIMOCHI_ROUTE.points.every(([x,z])=>nearRoad(x,z,1)));
  assert.ok(saimochiCarriagePose(far-1).pace<saimochiCarriagePose(far-9).pace);
  assert.deepEqual([saimochiCarriagePose(far).x,saimochiCarriagePose(far).z],[ISE_CARRIAGE_STOP.x,ISE_CARRIAGE_STOP.z]);
  assert.equal(saimochiCarriagePose(far).moving,false);
  const returnHome=saimochiCarriagePose(SAIMOCHI_TIMES.home);
  assert.deepEqual([returnHome.x,returnHome.z],[start.x,start.z]);
  const a=saimochiCarriagePose(83),b=saimochiCarriagePose(SAIMOCHI_TIMES.period+83);
  assert.deepEqual([a.x,a.z,a.yaw],[b.x,b.z,b.yaw]);
});

test('Saimochi dismounts, prays at the public gate, rests and boards before the return', ()=>{
  const t=SAIMOCHI_TIMES;
  assert.equal(saimochiPose(t.arrive+2).person.phase,'dismount');
  assert.equal(saimochiPose(t.walk+1).person.phase,'approach');
  const prayer=saimochiPose(t.prayer+1.2).person;
  assert.equal(prayer.phase,'pray');
  assert.ok(prayer.dip>.35);
  assert.deepEqual([prayer.x,prayer.z],[ISE_PRAYER.x,ISE_PRAYER.z]);
  assert.equal(prayer.yaw,ISE_SHRINE.yaw+Math.PI);
  assert.ok(saimochiPose(t.prayer+5).person.hands>.8);
  const rest=saimochiPose(t.rest+1).person;
  assert.equal(rest.phase,'rest');
  assert.deepEqual([rest.x,rest.z],[SAIMOCHI_REST.x,SAIMOCHI_REST.z]);
  const c=Math.cos(ISE_SHRINE.yaw),s=Math.sin(ISE_SHRINE.yaw);
  for(let now=t.walk;now<t.stepUp;now+=.31){
    const person=saimochiPose(now).person,{x,z,y}=person;
    const v=(x-ISE_SHRINE.x)*s+(z-ISE_SHRINE.z)*c;
    assert.ok(v>=13.09,'the visitor stays on the public side of the fence');
    assert.equal(staticVolumeAt(x,z,y+.28,.35,1.56,true),false);
    assert.ok(waterDepth(x,z)<.08);
  }
  assert.equal(saimochiPose(t.stepUp+2).person.phase,'board');
  assert.equal(saimochiPose(t.return+2).person.phase,'seated');
  assert.equal(saimochiCarriagePose(t.return+2).moving,true);
});
