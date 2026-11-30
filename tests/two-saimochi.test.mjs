import test from 'node:test';
import assert from 'node:assert/strict';
import { ISE_BRIDGE, ISE_PRAYER, inIseSanctum, onIseBridge } from '../two/ise-landscape.js';
import { ISE_BRIDGE_TORII, iseBridgeToriiPoint } from '../two/ise-bridge-torii-layout.js';
import { ISE_SHRINE } from '../two/ise-shrine-layout.js';
import { SAIMOCHI_CARRY_SPAN, SAIMOCHI_PARK, SAIMOCHI_REST, SAIMOCHI_ROUTE, SAIMOCHI_TIMES,
  saimochiCarriagePose, saimochiItinerary, saimochiPose } from '../two/saimochi-pilgrimage.js';
import { nearRoad, staticVolumeAt, terrainContactHeight, waterSurfaceAt } from '../two/terrain.js';
import { OX_HITCH, carriagePose } from '../two/traveller-positions.js';
import { DAY_MINUTES, SECONDS_PER_MINUTE } from '../two/world-clock.js';

const t=SAIMOCHI_TIMES, morning=8*60, night=DAY_MINUTES+22*60;
const at=(phase,arrival=morning)=>arrival+(phase-t.arrive)/SECONDS_PER_MINUTE;
const xy=q=>[q.x,q.z];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('the procession alternates morning and 22:00 arrivals with complete trips back to Kyoto', ()=>{
  const start=saimochiCarriagePose(saimochiItinerary(morning).departureMinute);
  assert.ok(start.z<-750);
  assert.ok(SAIMOCHI_ROUTE.points.some(([x,z])=>Math.hypot(x-290,z-182)<.01));
  assert.ok(SAIMOCHI_ROUTE.points.slice(0,-1).every(([x,z])=>x<=140 && z===-848 || x<140 && z<-838 && z>-868 || nearRoad(x,z,1)));
  assert.ok(SAIMOCHI_ROUTE.points.every(([x,z])=>!onIseBridge(x,z)));
  assert.ok(saimochiCarriagePose(at(t.arrive-1)).pace<saimochiCarriagePose(at(t.arrive-9)).pace);
  for (const [minute,visit,index] of [[morning,'morning',0],[night,'night',1],
    [3*DAY_MINUTES+morning,'morning',3],[3*DAY_MINUTES+night,'night',4]]) {
    const arrived=saimochiPose(minute);
    assert.equal(arrived.cart.arrivalMinute,minute);
    assert.equal(arrived.cart.visit,visit);
    assert.equal(arrived.cart.visitId,index);
    assert.deepEqual(xy(arrived.cart),xy(SAIMOCHI_PARK));
    assert.equal(arrived.cart.moving,false);
    assert.equal(arrived.person.phase,'dismount');
    assert.equal(saimochiPose(minute-.1).cart.moving,true);
    assert.ok(arrived.attendants.every(a=>a.lit===(visit==='night')));
    assert.deepEqual(xy(saimochiCarriagePose(arrived.cart.homeMinute+.01)),xy(start));
  }
});

test('the cattle and covered wagon park outside the torii and leave space for travellers', ()=>{
  const gate=ISE_BRIDGE_TORII;
  const post=iseBridgeToriiPoint(gate.opening/2+gate.radius);
  assert.ok(staticVolumeAt(post.x,post.z,terrainContactHeight(post.x,post.z)+.3,.15,1.6,true));
  assert.ok(SAIMOCHI_PARK.x+OX_HITCH+1.35<gate.x-3);
  assert.ok(Math.abs(SAIMOCHI_PARK.z-ISE_BRIDGE.z)>3.5);
  const rides=[[t.arrive-40,t.arrive+1],[t.turnCart,t.return+40]];
  for(const [start,end] of rides){
    for(let phase=start;phase<end;phase+=.23){
      const minute=at(phase),q=saimochiCarriagePose(minute);
      if(q.x<400)continue;
      carriagePose(null,0,q);
      const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
      for(const [u,v,height] of [[-1.08,-1.65,3.14],[1.08,-1.65,3.14],
        [-1.08,.55,3.14],[1.08,.55,3.14],[-.44,OX_HITCH,2.6],[.44,OX_HITCH,2.6],[0,OX_HITCH+1.35,2.6]]){
        const x=q.x+c*u+s*v,z=q.z-s*u+c*v,y=q.y+q.grade*v+q.bank*u;
        assert.ok(x<gate.x);
        assert.equal(staticVolumeAt(x,z,y+.35,.10,height-.35,true),false,
          `the carriage has free space at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      }
    }
  }
});

test('eight lantern carriers and both two-person chests keep formation on the road', ()=>{
  const q=saimochiPose(at(t.arrive-3)),{cart,attendants,chests}=q;
  assert.equal(attendants.length,8);
  assert.equal(new Set(attendants.map(a=>a.id)).size,8);
  const along=a=>(a.x-cart.x)*Math.sin(cart.yaw)+(a.z-cart.z)*Math.cos(cart.yaw);
  const ahead=a=>along(a)>0;
  assert.equal(attendants.filter(ahead).length,4);
  assert.ok(ahead(chests[0]));
  assert.ok(!ahead(chests[1]));
  const order=attendants.slice().sort((a,b)=>along(b)-along(a));
  assert.ok(order.slice(0,2).every(a=>a.carrying==='refreshments'));
  assert.ok(order.slice(-2).every(a=>a.carrying==='beans'));
  for(const chest of chests){
    assert.ok(chest.carried);
    assert.equal(chest.serving,false);
    const pair=attendants.filter(a=>a.carrying===chest.id);
    assert.equal(pair.length,2);
    assert.ok(Math.abs(distance(...pair)-Math.hypot(SAIMOCHI_CARRY_SPAN,.54))<1e-8);
  }
  assert.ok(attendants.every(a=>!a.lit));
  assert.ok(saimochiPose(at(t.arrive-3,night)).attendants.every(a=>a.lit));
});

test('Saimochi and seven attendants cross on foot, use the public apron, and rejoin their guard', ()=>{
  const arrival=saimochiPose(at(t.arrive+2));
  assert.equal(arrival.person.phase,'dismount');
  assert.equal(saimochiPose(at(t.walk+1)).person.phase,'approach');
  const a=saimochiPose(at(t.prayer+1.2)),prayer=a.person;
  assert.equal(prayer.phase,'pray');
  assert.ok(prayer.dip>.35);
  assert.deepEqual(xy(prayer),xy(ISE_PRAYER));
  assert.equal(prayer.yaw,ISE_SHRINE.yaw+Math.PI);
  assert.ok(saimochiPose(at(t.prayer+5)).person.hands>.8);
  const rest=saimochiPose(at(t.rest+1)).person;
  assert.equal(rest.phase,'rest');
  assert.deepEqual(xy(rest),xy(SAIMOCHI_REST));
  assert.equal(a.attendants.filter(p=>p.phase==='escort').length,5);
  const guard=a.attendants.find(p=>p.role==='guard');
  assert.ok(guard.x<ISE_BRIDGE_TORII.x && distance(guard,a.cart)<5);
  for(const chest of a.chests){
    const staff=a.attendants.find(p=>p.role===chest.id);
    assert.ok(chest.serving && !chest.carried && staff.serviceReady);
    assert.ok(distance(chest,staff)<2.1);
    assert.ok(chest.x>ISE_BRIDGE.x+ISE_BRIDGE.length/2);
  }
  assert.ok(saimochiPose(at(t.load+1)).chests.every(c=>!c.serving));
  const crossed={approach:new Set(),returning:new Set()};
  for(let phase=t.walk;phase<t.stepUp;phase+=.29){
    const {cart,person,attendants,chests}=saimochiPose(at(phase));
    assert.deepEqual(xy(cart),xy(SAIMOCHI_PARK));
    const group=[{...person,id:'saimochi'},...attendants,...chests];
    for(const {id,x,z,y} of group){
      if(onIseBridge(x,z))crossed[phase<t.walkBack?'approach':'returning'].add(id);
      assert.equal(inIseSanctum(x,z),false,`${id} stays outside the inner fence`);
      assert.equal(staticVolumeAt(x,z,y+.27,.32,1.53,true),false,`${id} clears fixed obstacles`);
      assert.ok(y>=waterSurfaceAt(x,z)-.08,`${id} stays above the water`);
    }
  }
  for(const side of Object.values(crossed)){
    assert.equal(side.size,10);
    assert.equal(side.has(guard.id),false);
  }
  assert.equal(saimochiPose(at(t.stepUp+2)).person.phase,'board');
  assert.equal(saimochiPose(at(t.return+2)).person.phase,'seated');
  assert.equal(saimochiCarriagePose(at(t.return+2)).moving,true);
});
