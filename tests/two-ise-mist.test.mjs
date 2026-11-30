import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../two/vendor/three.module.min.js';
import { iseAtmosphereUniforms, iseForestShade, iseMistDensity, updateIseAtmosphere } from '../two/ise-mist.js';
import { BOUND } from '../two/terrain.js';

const camera=new THREE.PerspectiveCamera(57,1.4,.1,1800);
function lookAt(x,y,z) {
  camera.position.set(x,y,z);
  camera.lookAt(x+20,y-3,z);
  camera.updateMatrixWorld(true);
}

test('Tokowaka haze varies and clears on a deterministic, slowly moving air clock',()=>{
  const density=[];
  for(let t=0;t<420;t++)density.push(iseMistDensity(t));
  assert.ok(Math.min(...density)<.08);
  assert.ok(Math.max(...density)>.92);
  assert.ok(density.every((d,t)=>d>=0&&d<=1&&Math.abs(d-(density[t-1]??d))<.13));
  assert.deepEqual(density.slice(31,38),density.slice(31,38).map((_,i)=>iseMistDensity(i+31)));
  assert.ok(iseForestShade(447,657,8)>.85);
  assert.equal(iseForestShade(0,62,8),0);
  assert.equal(iseForestShade(447,657,58),0);
});

test('canopy light follows world space, excludes submerged and far-off cameras, and has distinct openings',()=>{
  const uniforms=iseAtmosphereUniforms();
  lookAt(0,8,62);
  updateIseAtmosphere(uniforms,camera,0,false);
  assert.equal(uniforms.iseAir.value.x,0);
  assert.equal(uniforms.iseCanopy.value,null);

  lookAt(421,9,657);
  updateIseAtmosphere(uniforms,camera,12,false);
  assert.equal(uniforms.iseAir.value.x,1);
  assert.deepEqual(uniforms.iseEye.value.toArray(),[421,9,657]);
  const {data,width,height}=uniforms.iseCanopy.value.image;
  let shadow=0,opening=0;
  for(let i=0;i<data.length;i+=4){
    if(data[i]<64)shadow++;
    if(data[i]>148)opening++;
  }
  assert.ok(shadow>width*height*.7);
  assert.ok(opening>24);
  assert.ok(uniforms.iseSun.value.y>.5 && Math.abs(uniforms.iseSun.value.z)>.3);
  const volume=uniforms.iseAir.value.clone(),map=uniforms.iseCanopy.value;
  lookAt(421+2*BOUND,9,657);
  updateIseAtmosphere(uniforms,camera,12,false);
  assert.equal(uniforms.iseCanopy.value,map);
  assert.deepEqual(uniforms.iseEye.value.toArray(),[421,9,657]);
  assert.deepEqual(uniforms.iseAir.value.toArray(),volume.toArray());
  updateIseAtmosphere(uniforms,camera,12,true);
  assert.equal(uniforms.iseAir.value.x,0);
  lookAt(421,116,657);
  updateIseAtmosphere(uniforms,camera,12,false);
  assert.equal(uniforms.iseAir.value.x,0);
});
