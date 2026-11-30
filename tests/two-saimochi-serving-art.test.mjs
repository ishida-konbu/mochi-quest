import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Texture, TextureLoader, Vector3 } from '../two/vendor/three.module.min.js';
import { saimochiChest } from '../two/saimochi-retinue-art.js';
import { onSaimochiServingPad, saimochiPose, saimochiServingFloor } from '../two/saimochi-pilgrimage.js';

function serving(t) {
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture());
  const chest=saimochiChest('refreshments',{value:0});
  chest.unpack(1,true);
  chest.root.updateMatrixWorld(true);
  return chest;
}

const bounds=object=>new Box3().setFromObject(object,true);
function horizontalGap(a,b) {
  const x=Math.max(0,a.min.x-b.max.x,b.min.x-a.max.x);
  const z=Math.max(0,a.min.z-b.max.z,b.min.z-a.max.z);
  return Math.hypot(x,z);
}

test('the hot tea equipment leaves an open gap from the serving table and all chest wood',t=>{
  const {root,lid}=serving(t), find=name=>root.getObjectByName(name);
  const hot=[
    find('霰文の鋳肌と鉉'),find('炭を熾した素焼きの焜炉'),find('据え石'),
  ];
  const wood=[
    find('五十鈴餅の給仕台'),find('透かし金具と柄を渡した六脚の朱塗唐櫃'),
    find('取り外して置く担ぎ棒'),lid,
  ];
  // A horizontal gap between the actual rendered meshes also covers the
  // spout above the tabletop and the open underside between the table legs.
  for(const fixture of hot)for(const part of wood){
    const gap=horizontalGap(bounds(fixture),bounds(part));
    assert.ok(gap>.20,`${fixture.name} and ${part.name} leave only ${gap.toFixed(3)} m`);
  }
  const [iron,brazier,stone]=hot;
  const kettleSeat=bounds(iron).min.y-bounds(brazier).max.y;
  assert.ok(kettleSeat>=-.04 && kettleSeat<=.005,'iron kettle settles into the brazier supports');
  assert.ok(Math.abs(bounds(brazier).min.y-bounds(stone).max.y)<.005,'brazier sits on the stone');
  assert.ok(iron.material.metalness>brazier.material.metalness,'cast iron has a distinct surface');
});

test('all four stand feet and the stone perimeter meet the surveyed slope',t=>{
  const {root}=serving(t), floor=saimochiServingFloor('refreshments');
  const table=root.getObjectByName('柾目の白木台と折敷紙');
  const slab=root.getObjectByName('据え石');
  const point=new Vector3();
  for(const mesh of [table,slab]){
    const box=bounds(mesh), center=box.getCenter(new Vector3()),contacts=new Set();
    const position=mesh.geometry.getAttribute('position');
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      const gap=point.y-floor(point.x,point.z);
      assert.ok(gap>=-.015,`${mesh.name} sinks ${(-gap).toFixed(3)} m into the ground`);
      if(Math.abs(gap)<.012){
        contacts.add(`${point.x>center.x},${point.z>center.z}`);
      }
    }
    assert.equal(contacts.size,4,`${mesh.name} has solid contacts around its footprint`);
  }
});

test('when the chest is open, steam rises from the turned spout and the carrying pole is put aside',t=>{
  const chest=serving(t), {root,lid,display}=chest;
  const iron=root.getObjectByName('霰文の鋳肌と鉉'), shaft=root.getObjectByName('取り外して置く担ぎ棒');
  const steam=iron.parent.getObjectByName('立ちのぼる湯気');
  const origins=steam.geometry.getAttribute('origin');
  const tip=new Vector3(),vertex=new Vector3();
  const cast=iron.geometry.getAttribute('position');
  assert.ok(lid.rotation.x< -1 && display.visible && origins.count>0);
  for(let i=0;i<origins.count;i++){
    tip.fromBufferAttribute(origins,i).applyMatrix4(steam.matrixWorld);
    let distanceSquared=Infinity;
    for(let j=0;j<cast.count;j++){
      vertex.fromBufferAttribute(cast,j).applyMatrix4(iron.matrixWorld);
      distanceSquared=Math.min(distanceSquared,tip.distanceToSquared(vertex));
    }
    assert.ok(distanceSquared<.045**2,'steam enters the visible scene through the spout opening');
  }
  const parkedShaft=bounds(shaft);
  assert.ok(parkedShaft.max.z<-.65,'the stowed pole stays behind the opened chest');
  chest.unpack(0,false);
  root.updateMatrixWorld(true);
  assert.equal(display.visible,false);
  assert.ok(Math.abs(lid.rotation.x)<1e-8);
  assert.ok(bounds(shaft).max.z>1,'the closed chest carries its shaft again');
});

test('roadside vegetation leaves the occupied serving area clear to the ends of its leaves',()=>{
  const stations=saimochiPose(9*60).chests;
  for(const pad of stations){
    assert.ok(pad.serving);
    assert.ok(onSaimochiServingPad(pad.x+1.65,pad.z+.85));
    assert.ok(onSaimochiServingPad(pad.x+2.22,pad.z,.4));
    assert.equal(onSaimochiServingPad(pad.x+2.7,pad.z,.4),false);
  }
});
