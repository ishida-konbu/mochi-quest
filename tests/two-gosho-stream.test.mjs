import test from 'node:test';
import assert from 'node:assert/strict';
import {GOSHO_HALL,goshoDeckHeight,goshoHallPosts} from '../two/gosho-layout.js';
import {GOSHO_POND} from '../two/gosho-garden-layout.js';
import {GOSHO_FALLS_WALK} from '../two/gosho-planting-layout.js';
import {GOSHO_SPRING_BAMBOO,GOSHO_STREAM,GOSHO_STREAM_BRIDGE,goshoStreamBridgePoint,nearGoshoStream} from '../two/gosho-stream-layout.js';
import {TIMBER_TREES,constrainMove,groundHeight,terrainContactHeight as ground,waterSurfaceAt} from '../two/terrain.js';

const mix=(a,b,t)=>a+(b-a)*t;
function samples(a,b){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.13);
  return Array.from({length:n+1},(_,i)=>[mix(a[0],b[0],i/n),mix(a[1],b[1],i/n)]);
}

test('water falls through air and follows a continuous open bed to the pond',()=>{
  const {stations,lipIndex,fall:{lip,toe}}=GOSHO_STREAM;
  assert.ok(lip.y-toe.y>3 && lip.y-toe.y<3.5);
  const air=waterSurfaceAt(mix(lip.x,toe.x,.26),mix(lip.z,toe.z,.26));
  assert.ok(air<toe.y,'the falling sheet has no horizontal swimming surface');
  assert.equal(waterSurfaceAt(lip.x,lip.z),lip.y);
  assert.equal(waterSurfaceAt(toe.x,toe.z),toe.y);
  for(let i=1;i<stations.length-1;i++){
    if(i===lipIndex)continue;
    const a=stations[i],b=stations[i+1];
    assert.ok(a.y>=b.y);
    for(const [x,z] of samples([a.x,a.z],[b.x,b.z])){
      assert.ok(waterSurfaceAt(x,z)-ground(x,z)>.23,'no dry sill in the creek');
    }
  }
  const mouth=stations.at(-1);
  assert.equal(waterSurfaceAt(mouth.x,mouth.z),GOSHO_POND.level);
  assert.equal(waterSurfaceAt(77,-837.8),GOSHO_POND.level);
});

test('the creek flows below the existing raised hall and clear of its footings',()=>{
  const deck=goshoDeckHeight(ground),hall=GOSHO_HALL;
  const underneath=GOSHO_STREAM.stations.filter(p=>
    Math.abs(p.x-hall.x)<hall.width*.5 && Math.abs(p.z-hall.z)<hall.depth*.5);
  assert.ok(underneath.length>=6);
  for(const p of underneath){
    const water=waterSurfaceAt(p.x,p.z);
    assert.ok(deck-water>3);
    assert.ok(nearGoshoStream(p.x,p.z));
  }
  for(const [x,z,r] of goshoHallPosts(hall))assert.ok(!nearGoshoStream(x,z,r+.16));
});

test('the approach to the falls and both directions of the garden footbridge stay dry',()=>{
  for(let i=1;i<GOSHO_FALLS_WALK.points.length;i++){
    for(const [x,z] of samples(GOSHO_FALLS_WALK.points[i-1],GOSHO_FALLS_WALK.points[i]))
      assert.ok(waterSurfaceAt(x,z)<ground(x,z));
  }
  const {from,to}=GOSHO_STREAM_BRIDGE,crest=goshoStreamBridgePoint(.5,0,ground);
  assert.ok(crest.y-waterSurfaceAt(crest.x,crest.z)>.8);
  for(const [start,end] of [[from,to],[to,from]]){
    let [x,z]=start,y=groundHeight(x,z);
    for(const [xx,zz] of samples(start,end).slice(1)){
      const next=constrainMove(x,z,xx,zz,0,y);
      assert.ok(Math.hypot(next.x-xx,next.z-zz)<.025);
      ({x,z}=next);
      y=groundHeight(x,z,y+.3);
      assert.ok(y>waterSurfaceAt(x,z));
    }
  }
});

test('moving the bamboo off the spring preserves its forestry identity',()=>{
  const {from,to}=GOSHO_SPRING_BAMBOO,q=TIMBER_TREES.find(p=>p.x===to[0] && p.z===to[1]);
  assert.ok(q);
  assert.ok(Math.hypot(q.timberX-from[0],q.timberZ-from[1])<.001);
  assert.ok(!nearGoshoStream(q.x,q.z,1.7));
});
