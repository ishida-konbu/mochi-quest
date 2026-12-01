import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame } from '../two/game.js';
import { createIseBridge } from '../two/ise-bridge.js';
import { ISE_BRIDGE, ISE_BRIDGE_TIMBER, ISE_DECK, iseBridgeDeckHeight, iseBridgePostOffset, onIseBridge } from '../two/ise-landscape.js';
import { SAIMOCHI_TIMES, saimochiPose } from '../two/saimochi-pilgrimage.js';
import { bridgeAt, canDiveAt, canOccupy, constrainMove, groundHeight, overheadHeight,
  staticVolumeAt, swimSurfaceAt, terrainContactHeight } from '../two/terrain.js';
import { carriageGroundHeight } from '../two/traveller-positions.js';
import { SECONDS_PER_MINUTE } from '../two/world-clock.js';
import { Color, Raycaster, Vector3 } from '../two/vendor/three.module.min.js';

const {x,z,length}=ISE_BRIDGE;
const half=length/2;
const {thickness,rise,planks,railOffset,railHeight,postCount,capTop,bents}=ISE_BRIDGE_TIMBER;
const close=(actual,expected,delta=1e-8)=>assert.ok(Math.abs(actual-expected)<delta,`${actual} vs ${expected}`);
function paintIs(hit,hex){
  const rgb=hit.object.geometry.attributes.color, i=hit.face.a, color=new Color(hex);
  for(const [actual,expected] of [[rgb.getX(i),color.r],[rgb.getY(i),color.g],[rgb.getZ(i),color.b]])
    close(actual,expected,.000001);
}

test('the crown shares its heights with real timber, the walk surface, and carriage footing',()=>{
  const bridge=createIseBridge(terrainContactHeight);
  bridge.updateMatrixWorld(true);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  assert.equal(bridge.material.type,'MeshLambertMaterial');
  assert.equal(bridge.material.map,null);
  assert.equal(iseBridgeDeckHeight(x-half),ISE_DECK);
  assert.equal(iseBridgeDeckHeight(x+half),ISE_DECK);
  close(iseBridgeDeckHeight(x),ISE_DECK+rise);

  const oldCedar=['#97714c','#a88155','#987851','#b28d60','#92704e'];
  assert.equal(planks,52);
  for(let i=0;i<planks;i++){
    const atX=x+((i+.5)/planks-.5)*length;
    const y=iseBridgeDeckHeight(atX);
    close(y,iseBridgeDeckHeight(x-(atX-x)));
    ray.ray.origin.set(atX,y+2,z);
    const [hit]=ray.intersectObject(bridge);
    close(hit.point.y,y,.001);
    paintIs(hit,oldCedar[i%oldCedar.length]);
    assert.equal(bridgeAt(atX,z),ISE_BRIDGE);
    close(groundHeight(atX,z,ISE_DECK),y);
    close(carriageGroundHeight(atX,z),y);
    assert.ok(canOccupy(atX,z,y+.01));
  }
  ray.ray.origin.set(x,ISE_DECK+2,z);
  assert.equal(ray.intersectObject(bridge).length,0,'the middle seam is open in the rendered boards');
  close(groundHeight(x,z,ISE_DECK),ISE_DECK+rise);
  for(const sign of [-1,1]){
    // Each of the nine posts ends in the original dark square wooden cap.
    assert.equal(postCount,9);
    for(let i=0;i<postCount;i++){
      const postX=x+iseBridgePostOffset(i);
      const top=iseBridgeDeckHeight(postX)+capTop;
      ray.ray.origin.set(postX+.095,top+1,z+sign*railOffset+.095);
      const [hit]=ray.intersectObject(bridge);
      close(hit.point.y,top,.001);
      close(hit.face.normal.y,1);
      paintIs(hit,'#6d523c');
      assert.ok(staticVolumeAt(postX,z+sign*railOffset,top-.025,.01,.04));
    }
    const mid=x+iseBridgePostOffset(5)/2, height=iseBridgeDeckHeight(mid);
    ray.ray.origin.set(mid,height+2,z+sign*railOffset);
    const [handrail]=ray.intersectObject(bridge);
    close(handrail.point.y,height+railHeight,.001);
    paintIs(handrail,'#764f33');
    ray.ray.direction.set(0,0,-sign);
    for(const [offset,color] of [[.53,'#a98055'],[.80,null]]){
      ray.ray.origin.set(mid,height+offset,z+sign*(railOffset+.38));
      const [hit]=ray.intersectObject(bridge);
      if(color)paintIs(hit,color);
      else assert.equal(hit,undefined,'the two horizontal rails leave an opening');
    }
    ray.ray.direction.set(0,-1,0);
    const end=x+sign*half;
    assert.ok(Math.abs(terrainContactHeight(end+sign*.10,z)-ISE_DECK)<.035);
    const from=x+sign*(half+.10);
    const to=x-sign*(half+.10);
    close(constrainMove(from,z,to,z,0,ISE_DECK).x,to);
  }
});

test('rail, underside and bridge piles leave a clear swimming lane',()=>{
  const y=iseBridgeDeckHeight(x);
  for(const side of [-1,1]){
    const across=constrainMove(x,z,x,z+side*(railOffset+.4),0,y);
    assert.ok(Math.abs(across.z-z)<railOffset);
    const over=constrainMove(x,z,x,z+side*(railOffset+.4),2,y+2);
    close(over.z,z+side*(railOffset+.4));
  }
  const feet=swimSurfaceAt(x,z)-.57;
  assert.ok(canDiveAt(x,z,feet));
  close(groundHeight(x,z,feet),feet);
  close(overheadHeight(x,z,feet),y-thickness);
  assert.ok(canOccupy(x,z,feet));
  assert.ok(!staticVolumeAt(x,z,feet,.24,1.42));
  for(const side of [-1,1])for(const offset of bents){
    const u=x+offset,v=z+side*railOffset;
    assert.ok(staticVolumeAt(u,v,terrainContactHeight(u,v)+.04,.03,.15));
  }
  const formerU=x-2.8,formerV=z-1.87;
  assert.ok(!staticVolumeAt(formerU,formerV,swimSurfaceAt(formerU,formerV)-.57,.24,1.42));
});

test('a v19 traveller on the old flat bridge rises to the crown without moving swimmers',()=>{
  for(const [y,h,grounded,diveDepth] of [
    [ISE_DECK,0,true,0],
    [ISE_DECK+3,3,false,0],
    [swimSurfaceAt(x,z)-.57-.72,0,false,.72],
  ]){
    const save=createGame().save();
    assert.equal(save.version,19);
    Object.assign(save.player,{x,z,y,h,grounded,diveDepth});
    const game=createGame(save);
    assert.ok(game.restored);
    assert.deepEqual([game.state.player.x,game.state.player.z],[x,z]);
    close(game.state.player.y,y+(diveDepth?0:rise));
  }
});

test('Saimochi and the walking escort have their feet on the arched boards in both directions',()=>{
  const schedule=SAIMOCHI_TIMES, ids=[new Set(),new Set()];
  for(let phase=schedule.walk;phase<schedule.stepUp;phase+=.24){
    const minute=8*60+(phase-schedule.arrive)/SECONDS_PER_MINUTE;
    const {person,attendants}=saimochiPose(minute);
    for(const actor of [{...person,id:'saimochi'},...attendants]){
      if(!onIseBridge(actor.x,actor.z))continue;
      ids[Number(phase>=schedule.walkBack)].add(actor.id);
      close(actor.y,iseBridgeDeckHeight(actor.x));
    }
  }
  assert.deepEqual(ids.map(actors=>actors.size),[8,8]);
});
