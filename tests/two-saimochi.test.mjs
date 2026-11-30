import test from 'node:test';
import assert from 'node:assert/strict';
import { ISE_BRIDGE, ISE_CARRIAGE_STOP, ISE_PRAYER, onIseBridge } from '../two/ise-landscape.js';
import { ISE_BRIDGE_TORII, iseBridgeToriiPoint } from '../two/ise-bridge-torii-layout.js';
import { ISE_SHRINE } from '../two/ise-shrine-layout.js';
import { SAIMOCHI_REST, SAIMOCHI_ROUTE, SAIMOCHI_TIMES, saimochiCarriagePose, saimochiPose } from '../two/saimochi-pilgrimage.js';
import { nearRoad, staticVolumeAt, terrainContactHeight, waterDepth } from '../two/terrain.js';
import { OX_HITCH, carriagePose } from '../two/traveller-positions.js';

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

test('the carriage clears the river approach and its crossing on both legs', ()=>{
  const gate=ISE_BRIDGE_TORII;
  const post=iseBridgeToriiPoint(gate.opening/2+gate.radius);
  assert.ok(staticVolumeAt(post.x,post.z,terrainContactHeight(post.x,post.z)+.3,.15,1.6,true));
  const t=SAIMOCHI_TIMES;
  const rides=[[0,t.arrive],[t.return,t.home]];
  for(const [start,end] of rides){
    let crossed=0;
    for(let time=start;time<end;time+=.23){
      const q=saimochiCarriagePose(time);
      if(Math.abs(q.x-ISE_BRIDGE.x+8)>24 || Math.abs(q.z-ISE_BRIDGE.z)>4)continue;
      carriagePose(null,time,q);
      const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
      if(onIseBridge(q.x,q.z))crossed++;
      for(const [u,v,height] of [[-1.08,-1.65,3.14],[1.08,-1.65,3.14],
        [-1.08,.55,3.14],[1.08,.55,3.14],[-.44,OX_HITCH,2.6],[.44,OX_HITCH,2.6],[0,OX_HITCH+1.35,2.6]]){
        const x=q.x+c*u+s*v,z=q.z-s*u+c*v,y=q.y+q.grade*v+q.bank*u;
        assert.equal(staticVolumeAt(x,z,y+.35,.10,height-.35,true),false,
          `the carriage has free space at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      }
    }
    assert.ok(crossed>24);
  }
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
