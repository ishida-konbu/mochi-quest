import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../two/game.js';
import { ISE_LANTERN_ENTRANCE, ISE_FOREST_LANTERNS, iseLanternPoint } from '../two/ise-forest-lantern-layout.js';
import { saimochiPose, SAIMOCHI_TIMES } from '../two/saimochi-pilgrimage.js';
import { canOccupy, groundHeight } from '../two/terrain.js';
import { DAY_MINUTES, SECONDS_PER_MINUTE } from '../two/world-clock.js';

const serviceDelay=(SAIMOCHI_TIMES.rest+12-SAIMOCHI_TIMES.arrive)/SECONDS_PER_MINUTE;
const morning=8*60+serviceDelay;
const evening=DAY_MINUTES+22*60+serviceDelay;
const openNear=(snapshot,minute,role)=>{
  snapshot.livingWorld.worldMinute=minute;
  const attendant=saimochiPose(minute).attendants.find(p=>p.role===role);
  Object.assign(snapshot.player,{x:attendant.x+.52,y:attendant.y,z:attendant.z});
  const opened=createGame(snapshot);
  assert.ok(opened.restored);
  return opened;
};

test('the prepared refreshments can be eaten and savable tea service restores both vitals',()=>{
  const snapshot=createGame().save();
  Object.assign(snapshot.player,{hp:48,mp:51});
  const game=openNear(snapshot,morning,'refreshments');
  assert.match(game.nearest().label,/五十鈴餅とほうじ茶/);
  assert.ok(game.act('interact'));
  assert.equal(game.state.player.activity,'isuzu');
  const reopened=createGame(game.save());
  assert.ok(reopened.restored);
  for(let i=0;i<47;i++)reopened.step(.1);
  assert.equal(reopened.state.player.activity,null);
  assert.ok(reopened.state.player.hp>=68 && reopened.state.player.mp>=75);

  const away=openNear(snapshot,12*60,'refreshments');
  assert.notEqual(away.nearest()?.target.saimochiService,'refreshments');
});

test('a full bag leaves the small red bean gift available, and a received gift persists for one visit',()=>{
  const snapshot=createGame().save();
  snapshot.livingWorld.inventory.azuki=19980;
  const full=openNear(snapshot,morning,'beans');
  assert.equal(full.act('interact'),false);
  assert.equal(full.state.livingWorld.saimochiAzukiVisit,undefined);
  snapshot.livingWorld.inventory.azuki=0;
  const game=openNear(snapshot,morning,'beans');
  assert.match(game.nearest().label,/小豆/);
  assert.ok(game.act('interact'));
  assert.equal(game.state.livingWorld.inventory.azuki,40);
  const reopen=createGame(game.save());
  assert.ok(reopen.restored);
  assert.equal(reopen.act('interact'),false);
  assert.equal(reopen.state.livingWorld.inventory.azuki,40);

  const next=openNear(reopen.save(),evening,'beans');
  assert.ok(next.act('interact'));
  assert.equal(next.state.livingWorld.inventory.azuki,80);
});

test('old travellers under the new plinths reopen on the road and former lamp sites stay clear',()=>{
  const snapshot=createGame().save();
  for(const q of ISE_FOREST_LANTERNS){
    for(const [u,v] of [[0,0],[1.3,1.36],[-1.3,-1.36]]){
      const [x,z]=iseLanternPoint(q,u,v);
      Object.assign(snapshot.player,{x,z,y:groundHeight(x,z)});
      const game=createGame(snapshot),p=game.state.player;
      assert.ok(game.restored && p.grounded);
      assert.deepEqual([p.x,p.z],[ISE_LANTERN_ENTRANCE.x,ISE_LANTERN_ENTRANCE.z]);
      assert.ok(canOccupy(p.x,p.z,p.y+.02,.48,1.65));
    }
  }
  for(const side of [-1,1]){
    const x=299.921875+side*4.20*Math.cos(.356),z=508.7578125-side*4.20*Math.sin(.356);
    Object.assign(snapshot.player,{x,z,y:groundHeight(x,z)});
    const game=createGame(snapshot);
    assert.ok(game.restored);
    assert.deepEqual([game.state.player.x,game.state.player.z],[x,z]);
  }
});
