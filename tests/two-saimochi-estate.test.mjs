import test from 'node:test';
import assert from 'node:assert/strict';
import { GOSHO_GATE, GOSHO_STAIR, GOSHO_VERANDA, goshoDeckHeight, inGoshoEstate } from '../two/gosho-layout.js';
import { goshoGateOpenness } from '../two/gosho-household-layout.js';
import { SAIMOCHI_HOME, SAIMOCHI_HOME_BINS, SAIMOCHI_HOME_ESCORT, SAIMOCHI_OX_REST } from '../two/saimochi-estate-travel.js';
import { SAIMOCHI_TIMES, saimochiItinerary, saimochiPose } from '../two/saimochi-pilgrimage.js';
import { staticVolumeAt, terrainContactHeight } from '../two/terrain.js';
import { DAY_MINUTES, SECONDS_PER_MINUTE } from '../two/world-clock.js';

const {x:gateX,z:gateZ,opening}=GOSHO_GATE;
const at=(p,q)=>[p.x===q.x,p.z===q.z].every(Boolean);
const morning=8*60,night=DAY_MINUTES+22*60;

function checkGate(start,end,out){
  const seen=new Set(),gateSide=new Map();
  for(let minute=start;minute<end;minute+=.13){
    const {cart,attendants,chests}=saimochiPose(minute);
    const group=[{...cart,id:'cart'},...attendants,...chests];
    for(const p of group){
      const side=p.x>gateX;
      const earlier=gateSide.get(p.id);
      if(earlier!==undefined && side!==earlier){
        assert.equal(side,out);
        assert.equal(goshoGateOpenness(minute),1);
        assert.ok(Math.abs(p.z-gateZ)<opening/2-.24);
        seen.add(p.id);
      }
      gateSide.set(p.id,side);
    }
  }
  assert.equal(seen.size,11);
}

test('morning and evening pilgrimages cross the Gosho gate only when both leaves are open',()=>{
  for(const arrived of [morning,night,morning+3*DAY_MINUTES,night+3*DAY_MINUTES]){
    const times=saimochiItinerary(arrived);
    checkGate(times.departureMinute,times.departureMinute+33,true);
    checkGate(times.homeMinute-39,times.homeMinute,false);
  }
});

test('Saimochi and all eight attendants settle on the veranda while the closed chests and ox are set down',()=>{
  const {homeMinute}=saimochiItinerary(morning);
  const delay=(SAIMOCHI_TIMES.homeRest-SAIMOCHI_TIMES.home)/SECONDS_PER_MINUTE;
  const q=saimochiPose(homeMinute+delay+2);
  assert.deepEqual([q.cart.x,q.cart.z,q.cart.moving,q.cart.steps],[SAIMOCHI_HOME.x,SAIMOCHI_HOME.z,false,false]);
  assert.ok(at(q.person,GOSHO_VERANDA));
  assert.ok(at(q.ox,SAIMOCHI_OX_REST));
  assert.equal(q.ox.pace,0);
  assert.equal(q.person.phase,'rest');
  assert.equal(q.person.y,goshoDeckHeight(terrainContactHeight));
  assert.equal(q.attendants.length,8);
  assert.deepEqual(q.attendants.map(p=>[p.x,p.z]),SAIMOCHI_HOME_ESCORT);
  assert.ok(q.attendants.every(p=>p.phase==='estate-rest' && p.y===q.person.y));
  assert.deepEqual(q.chests.map(p=>[p.x,p.z]),SAIMOCHI_HOME_BINS);
  assert.ok(q.chests.every(p=>!p.serving&&!p.carried));

  const stairUsers=new Set();
  for(let minute=homeMinute;minute<homeMinute+delay;minute+=.12){
    const draw=saimochiPose(minute);
    for(const p of [{...draw.person,id:'saimochi'},...draw.attendants,...draw.chests]){
      assert.ok(inGoshoEstate(p.x,p.z));
      const onStair=p.z>GOSHO_STAIR.back && p.z<GOSHO_STAIR.front && Math.abs(p.x-GOSHO_STAIR.x)<GOSHO_STAIR.width/2;
      if(onStair)stairUsers.add(p.id);
      assert.equal(staticVolumeAt(p.x,p.z,p.y+.28,.27,.60,true),false,p.id+' clears the stair and veranda');
    }
  }
  assert.equal(stairUsers.size,11);
});
