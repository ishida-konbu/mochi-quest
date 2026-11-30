import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../two/game.js';
import { WATER_Y, BOUND, nearRoad, shoreDistance, terrainContactHeight, terrainMeshHeight } from '../two/terrain.js';
import { FIRE_TRAILS, fireTrailDistance, inFireMeadow } from '../two/higashiyama.js';
import { HERBS, HERB_FORMS } from '../two/meadow-herbs.js';
import { meadowExclusions, visitMeadowTile, MEADOW_TILES, MEADOW_TILE, meadowTileKey } from '../two/meadow-layout.js';
import { ISE_SWARD_PATCHES, iseSwardCover, iseSwardDetail, visitIseSwardPatch } from '../two/ise-sward-layout.js';
import { ISE_BRIDGE, ISE_RENEWAL, ISE_ROAD, iseRiverX, onIseRenewalPlot, onIseSacredGround } from '../two/ise-landscape.js';
import { iseShrinePoint } from '../two/ise-shrine-layout.js';
import { onSaimochiServingPad } from '../two/saimochi-pilgrimage.js';

test('the seeded meadows reach the density target while leaving water and the bath clear',()=>{
  const {state}=createGame(), masks=meadowExclusions(state.objects,state.npcs), forms=new Set();
  let total=0, outer=0, outlyingLand=0;
  for(let i=0;i<MEADOW_TILES;i++)for(let j=0;j<MEADOW_TILES;j++){
    const x=(i+.5)*MEADOW_TILE-BOUND,z=(j+.5)*MEADOW_TILE-BOUND;
    if(Math.max(Math.abs(x),Math.abs(z))>416 && shoreDistance(x,z)>8)outlyingLand++;
    total+=visitMeadowTile(i,j,masks,(x,y,z,w,h,a,form)=>{
      assert.ok(y>WATER_Y);
      assert.ok((x-143)**2+(z-96)**2>=25);
      assert.ok(x>=i*MEADOW_TILE-BOUND && x<(i+1)*MEADOW_TILE-BOUND);
      assert.ok(z>=j*MEADOW_TILE-BOUND && z<(j+1)*MEADOW_TILE-BOUND);
      forms.add(form);
      if(form>=(HERBS.length-1)*HERB_FORMS)assert.ok(shoreDistance(x,z)<27,'beach morning glory grows on the shore');
      if(Math.max(Math.abs(x),Math.abs(z))>416) outer++;
    });
  }
  // Only nearby tiles stream in. Check that planting also reaches the outer provinces.
  assert.ok(total-outer>500000);
  assert.ok(outer>1500000);
  assert.ok(outer/outlyingLand>685 && outer/outlyingLand<885,'root density per outlying land tile');
  assert.ok(Math.abs(MEADOW_TILES*MEADOW_TILE-2*BOUND)<1e-8);
  assert.equal(forms.size,HERBS.length*HERB_FORMS);
  const sample=()=>{
    const roots=[],i=Math.floor((45+BOUND)/MEADOW_TILE),j=Math.floor((46+BOUND)/MEADOW_TILE);
    visitMeadowTile(i,j,masks,(...plant)=>roots.push(plant));
    return roots;
  };
  const roots=sample();
  assert.ok(roots.length>100);
  for(const [x,y,z] of roots)assert.ok(Math.abs(y+.022-terrainMeshHeight(x,z))<1e-7);
  assert.deepEqual(roots,sample());
});

test('the mountain paths keep a worn tread and the firebanks stay mown',()=>{
  const masks=meadowExclusions([]);
  for(const trail of Object.values(FIRE_TRAILS)){
    const tiles=new Map();
    for(const [x,z] of trail){
      const i=Math.floor((x+BOUND)/MEADOW_TILE),j=Math.floor((z+BOUND)/MEADOW_TILE);
      tiles.set(i*MEADOW_TILES+j,[i,j]);
    }
    let bankPlants=0;
    for(const [i,j] of tiles.values())visitMeadowTile(i,j,masks,(x,y,z,width)=>{
      assert.ok(!inFireMeadow(x,z));
      const distance=fireTrailDistance(x,z);
      assert.ok(distance>=.54+width*.25);
      if(distance<2)bankPlants++;
    });
    assert.ok(bankPlants>20,'the narrow path retains planted edges');
  }
});


test('Tokowaka keeps dry grass silhouettes across the visible eastern hills in every profile',()=>{
  const cover=iseSwardCover;
  assert.equal(cover(ISE_BRIDGE.x-6,651),0);
  assert.equal(cover(ISE_RENEWAL.x,ISE_RENEWAL.z),0);
  assert.equal(cover(710,608),0);
  assert.ok(cover(638,614)>.3);
  for(const z of [550,590,635,674,708])assert.equal(cover(iseRiverX(z),z),0);
  for(const [x,z] of ISE_ROAD.knots)assert.equal(cover(x,z),0);
  for(const u of [-11,0,11])for(const v of [-12,-2,10]){
    const p=iseShrinePoint(u,v);
    assert.equal(cover(p.x,p.z),0);
  }

  const masks=meadowExclusions([]);
  const cleared=(x,z,reach)=>onSaimochiServingPad(x,z,reach) ||
    masks.get(meadowTileKey(x,z))?.some(excludes=>excludes(x,z));
  const survey=patch=>{
    const roots=[];
    visitIseSwardPatch(patch,cleared,(...root)=>roots.push(root));
    return roots;
  };
  let count=0,furthest=0;
  for (const patch of ISE_SWARD_PATCHES) {
    const roots=survey(patch);
    if(patch.x===572 && patch.z===572)assert.deepEqual(roots,survey(patch));
    for (const [x,y,z,width,height] of roots) {
      assert.ok(onIseSacredGround(x,z) && !onIseRenewalPlot(x,z,1.25));
      assert.ok(!nearRoad(x,z,.70));
      assert.ok(!onSaimochiServingPad(x,z,width*.5+.15*height));
      assert.ok(y>WATER_Y && Math.abs(y+.022-terrainContactHeight(x,z))<1e-7);
      furthest=Math.max(furthest,Math.hypot(x-ISE_BRIDGE.x,z-ISE_BRIDGE.z));
    }
    count+=roots.length;
  }
  assert.ok(count>4000 && count<6500,'the regional mesh remains sparsely instanced');
  assert.ok(furthest>185,'grass extends onto the far slopes');
  for(const coarse of [false,true]){
    const profiles=['beautiful','normal','light'].map(q=>iseSwardDetail(q,coarse));
    assert.ok(profiles[0].density>profiles[1].density && profiles[1].density>profiles[2].density);
    assert.ok(profiles.every(q=>q.reach-64>furthest),'all profiles retain silhouettes across the hills from the bridge');
  }
});
