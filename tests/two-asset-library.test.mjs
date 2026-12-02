import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { catalogue,search,materialMaps } from '../tools/asset-library/catalog.mjs';
import { createSample,inspectSample,createMaterialTrial } from '../tools/asset-library/geometry.mjs';
import { selectMaps,verifyMap } from '../tools/asset-library/pilot.mjs';
import { REGIONAL_MODULES } from '../two/p5-build-catalog.js';
import { regionalGeometry } from '../two/p5-build-art.js';
import { carpentryFinishes } from '../two/kaede-hokora-mesh.js';
test('existing regional IDs and finish order are indexed without inventing game IDs',()=>{
  const rows=catalogue();
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  assert.equal(rows.filter(r=>r.kind==='regional').length,Object.keys(REGIONAL_MODULES).length);
  assert.equal(new Set(rows.filter(r=>r.kind==='regional').map(r=>r.region)).size,17);
  assert.equal(rows.filter(r=>r.kind==='finish').length,carpentryFinishes.length);
  for(const r of rows.filter(r=>r.kind==='finish'))assert.equal(carpentryFinishes[r.finishId],r.name);
  for(const r of rows)assert.ok(existsSync(new URL('../'+r.source,import.meta.url)),r.source);
  for(const m of materialMaps)for(const file of m.files)assert.ok(existsSync(new URL('../two/assets/world/'+file,import.meta.url)),file);
  assert.equal(search(rows,{category:'material',limit:3}).length,3);
  assert.throws(()=>search(rows,{limit:51}));
});
test('representative actual regional geometry and shared finish swatch are measurable',()=>{
  const row=search(catalogue(),{region:'river',part:'post',limit:1})[0];assert.ok(row);
  const actual=regionalGeometry(row.id,{},false,new Map());
  const mesh=createSample(row);
  try{
    assert.deepEqual(mesh.geometry.attributes.position.array,actual.attributes.position.array);
    assert.deepEqual(mesh.geometry.attributes.finishId.array,actual.attributes.finishId.array);
    const stats=inspectSample(mesh);assert.ok(stats.triangles>0&&stats.finishes.every(Boolean));
  }finally{mesh.geometry.dispose();actual.dispose();}
  const swatch=createSample(search(catalogue(),{id:'finish:planedWood'})[0]);
  try{assert.ok(inspectSample(swatch).finishes.includes('planedWood'));assert.ok(inspectSample(swatch).finishes.includes('cutTimber'));}finally{swatch.geometry.dispose();}
});
test('bounded 1k intake selects GL normals and validates source bytes',()=>{
  const bytes=Buffer.from([255,216,255,0,1,2]);
  const file={url:'https://dl.polyhaven.org/file/test.jpg',size:bytes.length,md5:createHash('md5').update(bytes).digest('hex')};
  const maps=selectMaps({Diffuse:{'1k':{jpg:file}},nor_gl:{'1k':{jpg:file}},Rough:{'1k':{jpg:file}}});
  assert.deepEqual(maps.map(m=>m.role),['baseColor','normal','roughness']);
  assert.equal(verifyMap(bytes,maps[0]),createHash('sha256').update(bytes).digest('hex'));
  assert.throws(()=>verifyMap(Buffer.from([1]),maps[0]));
  assert.throws(()=>selectMaps({Diffuse:{'1k':{jpg:{...file,url:'https://other.example/a.jpg'}}}}));
});

test('material pilot preserves the identical geometry and isolates the planar wood faces',()=>{
  const baseline=createSample(search(catalogue(),{id:'finish:planedWood'})[0]);
  const trialMaterial={name:'fixture'},trial=createMaterialTrial(trialMaterial);
  try{
    assert.deepEqual(trial.geometry.attributes.position.array,baseline.geometry.attributes.position.array);
    assert.deepEqual(trial.geometry.index.array,baseline.geometry.index.array);
    assert.equal(trial.material[0],baseline.material);assert.equal(trial.material[1],trialMaterial);
    const g=trial.geometry,ids=g.attributes.finishId.array,ix=g.index.array;
    assert.equal(g.groups.reduce((n,group)=>n+group.count,0),ix.length);
    assert.ok(g.groups.some(x=>x.materialIndex===0)&&g.groups.some(x=>x.materialIndex===1));
    for(const group of g.groups)for(let j=group.start;j<group.start+group.count;j++)
      assert.equal(ids[ix[j]]===carpentryFinishes.indexOf('planedWood'),group.materialIndex===1);
  }finally{baseline.geometry.dispose();trial.geometry.dispose();}
});
