import assert from 'node:assert/strict';
import test from 'node:test';
import { CAST } from '../two/mochiyori-story.js';
import { ARTISANS, ARTISAN_ASSIGNMENTS, LEGACY_ARTISAN_ASSIGNMENTS } from '../two/p5-artisans.js';
import { LESSONS, NPCS, REGIONAL } from '../two/p5-catalog.js';
import { residentsFor } from '../two/p5-people.js';
import { REGIONAL_SITES } from '../two/p5-sites.js';
import { createRegionalPeople, regionalWorkerMark } from '../two/p5-people-art.js';
import { createRegionalCharacter, poseRegionalCharacter } from '../two/p5-artisan-art.js';
import { createTastingRig } from '../two/p5-tasting-rig.js';
import { createStoryCharacter, storyTool } from '../two/story-models.js';
import { regionalGeometry } from '../two/p5-build-art.js';
import { wardrobe } from '../two/story-attire.js';
import { createGame } from '../two/game.js';
import { Box3, Mesh, MeshBasicMaterial, Scene, SphereGeometry, Texture, TextureLoader, Vector3 } from '../two/vendor/three.module.min.js';

test('each apprenticeship path has one named, authored mentor separate from the story cast',()=>{
  const storyIds=new Set(CAST.map(npc=>npc.id)), storyNames=new Set(CAST.map(npc=>npc.name));
  const artisans=Object.values(ARTISANS), lessons=Object.values(LESSONS);
  assert.equal(artisans.length,51);
  assert.equal(new Set(artisans.map(npc=>npc.name)).size,51);
  assert.equal(new Set(artisans.map(npc=>npc.kana)).size,51);
  assert.equal(lessons.length,255);
  for(const npc of artisans){
    assert.ok(!storyIds.has(npc.id) && !storyNames.has(npc.name),npc.id);
    assert.match(npc.id,/^p5\.npc\./);
    assert.equal(ARTISAN_ASSIGNMENTS[npc.region][npc.track],npc.id);
    for(const key of ['introduction','teachingStyle','dailyDetail','greeting','workLine','reportLine']){
      assert.ok(npc[key]?.length>=12,npc.id+'/'+key);
    }
    assert.deepEqual(lessons.filter(lesson=>lesson.issuerNpcId===npc.id).map(lesson=>lesson.rank),[1,2,3,4,5]);
    assert.ok(Object.isFrozen(npc) && Object.isFrozen(npc.look));
  }
  for(const lesson of lessons){
    assert.equal(lesson.id,`p5.${lesson.regionId}.r${lesson.rank}.${lesson.track}`);
    assert.ok(NPCS[lesson.issuerNpcId] && !storyIds.has(lesson.issuerNpcId));
    assert.equal(LEGACY_ARTISAN_ASSIGNMENTS[lesson.regionId][lesson.track].length,5);
  }
  for(const [id,npc] of Object.entries(ARTISANS)){
    assert.deepEqual(wardrobe[npc.name],[npc.look.swatch,npc.look.cut,npc.look.carry,npc.look.dye],id);
  }
  assert.deepEqual(wardrobe['卯助'],[0,'halfcoat','coil','#415b63'],'the ferryman keeps his authored story clothing');
});

function modelRuntime(t){
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture());
  t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture());
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){},
  })})};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
}

const allPermissions=Object.freeze({discovered:true,localIntroduced:true,tradePermission:true,
  exportPermission:false,publicDisclosurePermission:false});

test('approaching Kyoto prepares each working resident before duty and collision begin',t=>{
  modelRuntime(t);
  const world=createGame().state.livingWorld, scene=new Scene();
  const prepared=new Map();
  let groupedSkin=false;
  const people=createRegionalPeople(scene,null,(resident,priority,collect)=>{
    if(prepared.has(resident.npc.id))return;
    const parts=collect();
    assert.ok(parts.length>0);
    groupedSkin ||= parts.some(part=>part.isSkinnedMesh && Array.isArray(part.material) && part.material.length>1);
    prepared.set(resident.npc.id,resident.model);
  });
  const site=REGIONAL_SITES.find(s=>s.region==='kyo');
  const player={x:site.center.x+65,y:site.y,z:site.center.z};
  world.worldMinute=23*60;
  people.update(world,player,0);
  assert.equal(prepared.size,0,'resting residents have no upcoming workyard draw');
  world.worldMinute=12*60;
  people.update(world,player,1);
  assert.equal(prepared.size,residentsFor('kyo').length);
  assert.ok(groupedSkin,'include the grouped pigments on the articulated skin');
  assert.equal(people.duty.ids.size,0);
  for(const [id,model] of prepared){
    assert.equal(people.actor(id),undefined);
    assert.equal(model.parent,null);
  }
  player.x=site.center.x;
  people.update(world,player,2);
  for(const [id,model] of prepared){
    assert.equal(people.actor(id),model);
    assert.ok(people.duty.ids.has(id));
    assert.ok(people.penetration(model.position.x,model.position.z,model.position.y+.1,1,.2)>0);
  }
});

test('all 51 mentors occupy real workyard marks; secrets and closing hours still hide their actors',t=>{
  modelRuntime(t);
  const scene=new Scene(), people=createRegionalPeople(scene,null);
  const world=createGame().state.livingWorld;
  world.worldMinute=12*60;
  const placed=new Set();
  for(const site of REGIONAL_SITES){
    const player={x:site.center.x,y:site.y,z:site.center.z};
    if(REGIONAL[site.region].secret){
      people.update(world,player,0,null);
      for(const id of Object.values(ARTISAN_ASSIGNMENTS[site.region]))assert.ok(!people.actor(id)?.visible);
      world.contacts[site.region]={...allPermissions};
    }
    people.update(world,player,1,null);
    const residents=residentsFor(site.region);
    assert.equal(residents.length,4,site.region+' keeps three mentors and its buyer');
    for(const [index,npc] of residents.entries()){
      assert.ok(regionalWorkerMark(site,index),`${site.region}/${npc.name} has a validated clear mark`);
      const actor=people.actor(npc.id);
      assert.ok(actor?.visible && people.duty.ids.has(npc.id),npc.id+' is visible at the workyard');
      assert.equal(actor.name,npc.name);
      assert.ok(Math.abs(actor.position.y-site.floorY(actor.position.x,actor.position.z))<1e-9);
      if(ARTISANS[npc.id]){
        assert.equal(actor.userData.artisanId,npc.id);
        placed.add(npc.id);
      }
    }
    world.worldMinute=23*60;
    people.update(world,player,2,null);
    for(const npc of residents)assert.equal(people.actor(npc.id).visible,false,npc.name+' closes work at night');
    world.worldMinute=12*60;
  }
  assert.equal(placed.size,51);
});

test('every mentor model poses with finite geometry and can receive a tasting through its actual anatomy',t=>{
  modelRuntime(t);
  const uniqueGeometry=new Set(), box=new Box3(), size=new Vector3();
  const mealGeometry=new SphereGeometry(.065,12,8), mealMaterial=new MeshBasicMaterial();
  t.after(()=>{mealGeometry.dispose();mealMaterial.dispose();});
  for(const npc of Object.values(ARTISANS)){
    const actor=createRegionalCharacter(npc);
    for(const time of [0,.7,2.4]){
      poseRegionalCharacter(actor,time,true,{effort:.12,speed:0});
      actor.updateMatrixWorld(true);
      box.setFromObject(actor).getSize(size);
      assert.ok([...size].every(n=>Number.isFinite(n)&&n>.6&&n<3.5),npc.name+' has finite human-scale bounds');
      actor.traverse(part=>{
        assert.ok(part.matrixWorld.elements.every(Number.isFinite),npc.name+'/'+part.name);
        const positions=part.geometry?.attributes.position;
        if(positions&&!uniqueGeometry.has(part.geometry)){
          assert.ok([...positions.array].every(Number.isFinite),npc.name+' has finite rendered geometry');
          uniqueGeometry.add(part.geometry);
        }
      });
    }
    if(npc.id==='p5.npc.ryugu-shiohari'){
      assert.equal(actor.getObjectByName('turtle-drum').visible,false);
      assert.equal(storyTool(actor,'right').name,'汐梁の墨差し');
      assert.equal(storyTool(actor,'left').name,'汐梁の納まり図');
      const head=actor.getObjectByName('turtle-head'), points=head.geometry.attributes.position;
      let closest=Infinity;
      const tip=new Vector3(.077,.153,.700),point=new Vector3();
      for(let i=0;i<points.count;i++)closest=Math.min(closest,point.fromBufferAttribute(points,i).distanceTo(tip));
      assert.ok(closest<.0001,'the tasting point is the actual blunt bill endpoint');
    }
    if(npc.region==='ryugu') {
      const [storyId,bodyName]=({food:['character_13_02','bream-body'],
        build:['character_13_03','turtle-shell'],make:['character_13_01','octopus-mantle']})[npc.track];
      const storyActor=createStoryCharacter(CAST.find(n=>n.id===storyId));
      const ownMaterial=actor.getObjectByName(bodyName).material,storyMaterial=storyActor.getObjectByName(bodyName).material;
      assert.notEqual(ownMaterial,storyMaterial,npc.name+' has a personal pigment without recoloring the story actor');
      assert.notEqual(ownMaterial.color.getHex(),storyMaterial.color.getHex());
      if(npc.track==='food')assert.equal(actor.getObjectByName('珠緒の冷やし器').geometry,regionalGeometry('p5.ryugu.r1.work'));
      if(npc.track==='make'){
        assert.equal(actor.getObjectByName('瑠々の潮紋盆').geometry,regionalGeometry('p5.ryugu.r4.work'));
        assert.equal(actor.getObjectByName('octopus-paper').material.visible,false);
        assert.equal(actor.getObjectByName('scribe-stroke-0').visible,false);
        assert.equal(storyActor.getObjectByName('octopus-paper').material.visible,true);
      }
    }
    const initialPosition=actor.position.clone(), initialRotation=actor.rotation.clone();
    const meal=new Mesh(mealGeometry,mealMaterial), rig=createTastingRig(actor,npc.species,meal);
    assert.ok(rig,npc.name+' supports the existing gift/tasting interaction');
    for(const elapsed of [0,.6,1.5,2.21,3.4]){
      rig.apply(elapsed);
      assert.ok([...meal.position,...meal.scale].every(Number.isFinite),npc.name+' tasting is finite');
    }
    rig.release();
    assert.deepEqual(actor.position,initialPosition,npc.name+' restores position after tasting');
    assert.deepEqual(actor.rotation.toArray(),initialRotation.toArray(),npc.name+' restores its heading after tasting');
  }
});
