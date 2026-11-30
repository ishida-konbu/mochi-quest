import assert from 'node:assert/strict';
import test from 'node:test';
import { atlasDestinations } from '../two/atlas-destinations.js';
import { createGame } from '../two/game.js';
import { fellTree } from '../two/living-build.js';
import { surveySite } from '../two/living-build-land.js';
import { timberId } from '../two/living-build-trees.js';
import { ISE_BRIDGE, ISE_RENEWAL, ISE_RIVER, onIseRenewalPlot, iseRiverLevel, iseRiverX, inIseSanctum, onIseSacredGround } from '../two/ise-landscape.js';
import { ISE_FOREST_LANTERNS, ISE_LANTERN_ENTRANCE, ISE_LANTERN_FINIAL, ISE_LANTERN_MASONRY,
  iseLanternFoundation, iseLanternPoint } from '../two/ise-forest-lantern-layout.js';
import { forestGeometry } from '../two/forest-mesh.js';
import { ISE_BRIDGE_TORII, iseBridgeToriiPoint } from '../two/ise-bridge-torii-layout.js';
import { ISE_COURT, ISE_SHRINE, iseShrinePoint } from '../two/ise-shrine-layout.js';
import { DAIBUTSU, daibutsuPoint } from '../two/pilgrimage-layout.js';
import { canDiveAt, canOccupy, constrainMove, groundHeight, nearRoad, regionAt, REGIONS, ROADS, TREES, overheadHeight, staticVolumeAt, terrainContactHeight, terrainHeight, waterSurfaceAt } from '../two/terrain.js';
import { originalTodaijiPoint, todaijiPoint } from '../two/todaiji-geography.js';

test('the original cape and the Great Buddha hall share the rotated survey',()=>{
  const temple=REGIONS.find(r=>r.id==='todaiji');
  assert.deepEqual([temple.x,temple.z],[128,970]);
  assert.ok(terrainHeight(temple.x,temple.z)>3);
  assert.ok(terrainHeight(430,850)<0);
  assert.equal(DAIBUTSU.yaw,-Math.PI/12);
  for(const p of [[-55,290],[140,384],[230,544],[369,779],[430,850],[480,922]]){
    const q=originalTodaijiPoint(...todaijiPoint(...p));
    assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-6);
  }
  // Ground survey measured on ef631f7 before moving the cape.
  for(const [u,v,y] of [[375,815,7.312855],[441,820,5.8],[480,920,25.855595],[394,950,8.837153]])
    assert.ok(Math.abs(terrainHeight(...todaijiPoint(u,v))-y)<1e-5);
  const [x,z]=daibutsuPoint(0,25),floor=groundHeight(x,z);
  assert.ok(canOccupy(x,z,floor+.04));
});

test('the eighteenth atlas entry leads to a dry shrine and a bridge over a swimmable channel',()=>{
  const game=createGame();
  const place=atlasDestinations(game.state).find(r=>r.id==='ise');
  assert.equal(place.name,'常若の餅宮');
  assert.equal(place.glyph,'十八');
  assert.equal(REGIONS[regionAt(place.x,place.z)].id,'ise');
  const roads=ROADS.filter(road=>road.id==='ise-approach');
  assert.equal(roads.length,1);
  const [{points:approach,origin}]=roads;
  assert.equal(origin,'初日の出の浦');
  const [startX,startZ]=approach[0];
  assert.equal(REGIONS[regionAt(startX,startZ)].id,'dawn');
  assert.ok(ROADS.some(road=>road!==roads[0] && road.points.some(([x,z])=>x===startX && z===startZ)));
  const templeRoad=ROADS.find(road=>road.id==='temple-road');
  assert.ok(approach.every(([x,z])=>templeRoad.points.every(([u,v])=>Math.hypot(x-u,z-v)>60)));
  const regions=approach.map(([x,z])=>REGIONS[regionAt(x,z)].id);
  assert.deepEqual([...new Set(regions)],['dawn','ise']);
  assert.ok(approach.every(([x,z])=>REGIONS[regionAt(x+4,z)].id!=='todaiji'));
  const [endX,endZ]=approach.at(-1);
  assert.deepEqual([endX,endZ],[place.x,place.z]);
  let xOnRoad=startX,zOnRoad=startZ,feet=groundHeight(startX,startZ);
  for(let i=1;i<approach.length;i++){
    const [u,v]=approach[i-1],[x,z]=approach[i];
    const steps=Math.ceil(Math.hypot(x-u,z-v)/.16);
    for(let j=1;j<=steps;j++){
      const nx=u+(x-u)*j/steps,nz=v+(z-v)*j/steps;
      const step=constrainMove(xOnRoad,zOnRoad,nx,nz,0,feet);
      assert.ok(Math.hypot(step.x-nx,step.z-nz)<.02,'blocked approach at '+[nx,nz]);
      xOnRoad=step.x;zOnRoad=step.z;
      feet=groundHeight(step.x,step.z,feet+.3);
      assert.ok(feet>waterSurfaceAt(step.x,step.z,0,feet),'wet approach at '+[nx,nz]);
    }
  }
  const giants=TREES.filter(tree=>tree.kind==='cedar' && tree.h>=50 && REGIONS[regionAt(tree.x,tree.z)].id==='ise');
  assert.ok(giants.length>=100 && giants.every(tree=>tree.h<=60));
  for(const form of new Set(giants.map(tree=>tree.form))){
    let branch=0,minimum=Infinity;
    forestGeometry(form,false,false,(points,radii)=>{
      if(branch++)points.forEach((point,i)=>{minimum=Math.min(minimum,point.y-radii[i]);});
    });
    const shortest=Math.min(...giants.filter(tree=>tree.form===form).map(tree=>tree.h));
    assert.ok(minimum*shortest>=2.9);
  }
  const {x,z,length}=ISE_BRIDGE;
  for(let u=x-length/2+.4;u<x+length/2;u+=.5){
    const deck=groundHeight(u,z);
    assert.ok(deck>waterSurfaceAt(u,z));
    assert.ok(canOccupy(u,z,deck+.04));
  }
  for(let v=ISE_RIVER.head+20;v<ISE_RIVER.mouth-18;v+=8){
    const u=iseRiverX(v);
    assert.ok(iseRiverLevel(v)-terrainHeight(u,v)>1.2);
    assert.equal(waterSurfaceAt(u,v),iseRiverLevel(v));
    assert.ok(canDiveAt(u,v,iseRiverLevel(v)-.4));
  }
  const {x:entryX,z:entryZ}=iseShrinePoint(0,11.05);
  const forecourt=groundHeight(entryX,entryZ,13);
  assert.ok(forecourt>terrainHeight(ISE_SHRINE.x,ISE_SHRINE.z)+.7);
  Object.assign(game.state.player,{x:place.x,z:place.z,y:groundHeight(place.x,place.z),h:0,grounded:true});
  game.step(1/60);
  assert.ok(game.state.visited.includes('ise'));
});

test('the board fence protects the precinct at any altitude in every mochi form',()=>{
  const gate=iseShrinePoint(0,15.3), inner=iseShrinePoint(0,1);
  const dx=inner.x-gate.x,dz=inner.z-gate.z,span=Math.hypot(dx,dz);
  const direction={x:dx/span,z:dz/span};
  for(const [mode,height] of [['normal',0],['kusa',0],['kagami',70]]) {
    const game=createGame(),p=game.state.player;
    game.state.kagamiUnlocked=true;
    Object.assign(p,{...gate,y:groundHeight(gate.x,gate.z,13)+height,h:height,grounded:height===0,mode,mp:100});
    if(mode==='kagami')assert.equal(game.teleport(inner.x,inner.z),false);
    for(let i=0;i<180;i++)game.step(1/60,{...direction,jump:mode==='kagami'});
    assert.equal(inIseSanctum(p.x,p.z),false,mode);
    assert.ok(Math.hypot(p.x-inner.x,p.z-inner.z)>9,mode);
  }
  assert.equal(canOccupy(inner.x,inner.z,terrainHeight(inner.x,inner.z)+100),false);
});

test('the far bank limits transformations, timber harvesting and building',()=>{
  const game=createGame(),p=game.state.player,here=iseShrinePoint(0,26);
  Object.assign(p,{...here,y:groundHeight(here.x,here.z),mp:99,grounded:true});
  for(const mode of ['habutae','kinako','dango']){
    assert.equal(game.act(mode),false);
    assert.equal(p.mp,99);
  }
  assert.equal(game.act('kusa'),true);
  p.mode='habutae';
  game.step(1/60);
  assert.equal(p.mode,'normal');
  const cedar=TREES.find(t=>t.h>50 && onIseSacredGround(t.x,t.z));
  assert.equal(fellTree(game.state.livingWorld,timberId(cedar)).ok,false);
  assert.equal(surveySite(game.state.livingWorld,'camp',{...here,yaw:0}).ok,false);
});

test('a version 17 save from the expanded shrine resumes at the restored public entrance',()=>{
  const game=createGame(),save=game.save();
  save.version=17;
  Object.assign(save.player,{x:833,z:837,y:12,mode:'dango'});
  const reopened=createGame(save);
  assert.equal(reopened.restored,true);
  const p=reopened.state.player;
  assert.equal(inIseSanctum(p.x,p.z),false);
  assert.equal(onIseSacredGround(p.x,p.z),true);
  assert.equal(p.mode,'normal');
  assert.deepEqual([p.x,p.z],[511.34936490538905,649.5]);
});

test('the adjacent renewal site matches the court dimensions and has a reachable atlas mark',()=>{
  const game=createGame();
  const site=atlasDestinations(game.state).find(p=>p.id==='landmark-ise-renewal');
  assert.ok(site);
  assert.equal(site.name,'式年遷宮の跡');
  assert.equal(site.region,'ise');
  assert.deepEqual({x:site.x,z:site.z},ISE_RENEWAL);
  assert.deepEqual(ISE_RENEWAL,iseShrinePoint(-47,ISE_COURT.z));
  const level=terrainContactHeight(ISE_SHRINE.x,ISE_SHRINE.z);
  for(let i=0;i<=14;i++)for(let j=0;j<=12;j++){
    const u=ISE_COURT.width*(i/14-.5),v=ISE_COURT.depth*(j/12-.5);
    const p=iseShrinePoint(-47+u,ISE_COURT.z+v);
    const y=groundHeight(p.x,p.z);
    assert.ok(Math.abs(y-level)<1e-8,'the whole stone plot is level');
    assert.ok(y>waterSurfaceAt(p.x,p.z));
    assert.equal(canOccupy(p.x,p.z,y+.03),true);
  }
  assert.ok(TREES.every(t=>!onIseRenewalPlot(t.x,t.z,4)));
});

test('the tall cedars clear visible soil under their lower branches on the slopes',()=>{
  const giants=TREES.filter(t=>t.kind==='cedar' && t.h>=50 && REGIONS[regionAt(t.x,t.z)].id==='ise');
  const forms=new Map([...new Set(giants.map(t=>t.form))].map(form=>[form,forestGeometry(form).getAttribute('position')]));
  for(const t of giants){
    const turn=t.seed*2.39996323+(t.yawOffset??0), c=Math.cos(turn)*t.h, s=Math.sin(turn)*t.h;
    const vertices=forms.get(t.form);
    for(let i=0;i<vertices.count;i++){
      const u=vertices.getX(i), y=vertices.getY(i), v=vertices.getZ(i);
      if(y>.61 || Math.hypot(u,v)<.061)continue;
      const ground=terrainContactHeight(t.x+u*c+v*s,t.z-u*s+v*c);
      assert.ok(t.ground+y*t.h-ground>=2.95,'low branch of cedar '+t.seed);
    }
  }
});

test('monumental stone lanterns flank the last turn into the cedar grove and preserve passage',()=>{
  assert.equal(ISE_FOREST_LANTERNS.length,2);
  const {x,z}=ISE_LANTERN_ENTRANCE,{rx,rz}=ISE_LANTERN_MASONRY;
  assert.ok(ROADS.find(r=>r.id==='ise-approach').points.some(p=>Math.hypot(x-p[0],z-p[1])<.05));
  assert.equal(REGIONS[regionAt(x,z)].id,'ise');
  assert.ok(TREES.some(t=>t.kind==='cedar' && t.h>=50 && Math.hypot(t.x-x,t.z-z)<19));
  for(const u of [-.8,0,.8])for(const v of [-6,-2,0,2,6]){
    const [x,z]=iseLanternPoint(ISE_LANTERN_ENTRANCE,u,v);
    assert.equal(canOccupy(x,z,groundHeight(x,z)+.04,1.5,3.4),true);
  }
  assert.ok(ISE_LANTERN_FINIAL.top>=7.5);
  for(const q of ISE_FOREST_LANTERNS){
    const {grade,foot}=iseLanternFoundation(q,terrainContactHeight);
    assert.ok(staticVolumeAt(q.x,q.z,grade+ISE_LANTERN_FINIAL.top-.08,.08,.1));
    for(const u of [-rx+.1,rx-.1])for(const v of [-rz+.1,rz-.1]){
      const [uWorld,vWorld]=iseLanternPoint(q,u,v), y=terrainContactHeight(uWorld,vWorld);
      assert.ok(y>foot);
      assert.ok(staticVolumeAt(uWorld,vWorld,y+.05,.08));
    }
    for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
      const p=iseLanternPoint(q,rx*(i/4-1),rz*(j/4-1));
      assert.ok(nearRoad(...p,3.5),'the entire foundation fits the old building setback');
    }
  }
});

test('the landward torii leaves the bridge approach open to the walking procession',()=>{
  const gate=ISE_BRIDGE_TORII;
  const floor=groundHeight(gate.x,gate.z);
  assert.ok(gate.x<ISE_BRIDGE.x-ISE_BRIDGE.length/2 && gate.z===ISE_BRIDGE.z);
  assert.ok(gate.opening>6 && overheadHeight(gate.x,gate.z,floor)-floor>5.5);
  assert.equal(staticVolumeAt(gate.x,gate.z,floor+.03,1.4,4),false);
  const post=iseBridgeToriiPoint(gate.opening/2+gate.radius);
  assert.equal(staticVolumeAt(post.x,post.z,groundHeight(post.x,post.z)+.08),true);
});
