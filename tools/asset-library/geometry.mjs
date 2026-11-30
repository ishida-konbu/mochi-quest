import * as T from '../../two/vendor/three.module.min.js';
import { regionalGeometry } from '../../two/p5-build-art.js';
import { homesteadGeometry } from '../../two/homestead-carpentry.js';
import { hokoraCarpentry, carpentryFinishes } from '../../two/kaede-hokora-mesh.js';
import { homesteadFinish } from '../../two/homestead-pigment.js';
import { baseModules } from './catalog.mjs';
import { REGIONAL_MODULES } from '../../two/p5-build-catalog.js';

// No shared cache is disposed or modified by the lab: pass a private map.
export function createSample(row,{distant=false}={}){
  let geometry;
  if(row.kind==='regional' && REGIONAL_MODULES[row.id]?.part!=='package' && REGIONAL_MODULES[row.id]){
    geometry=regionalGeometry(row.id,{},distant,new Map());
  }else if(row.kind==='homestead' && baseModules.includes(row.name)){
    geometry=homesteadGeometry(row.name);
  }else if(row.kind==='finish' && carpentryFinishes[row.finishId]===row.name){
    const writer=hokoraCarpentry();
    writer.box(row.name,'#c4ab8a',[0,.08,0],[1.05,.16,.65],{grain:'x',bevel:.018});
    geometry=writer.finish();
  }else throw Error('No isolated geometry for '+row.id);
  return new T.Mesh(geometry,homesteadFinish());
}
export function inspectSample(mesh){
  const g=mesh.geometry;g.computeBoundingBox();
  const box=g.boundingBox;
  const finishIds=Array.from(new Set(g.attributes.finishId.array)).sort((a,b)=>a-b);
  return {triangles:(g.index?.count??g.attributes.position.count)/3,vertices:g.attributes.position.count,
    boundsM:[box.min.toArray(),box.max.toArray()],finishIds,finishes:finishIds.map(i=>carpentryFinishes[i]??null)};
}

// Use the identical carpentry sample, replacing only its planar wood faces.
// Keep end grain and the shared shader intact, even in the trial.
export function createMaterialTrial(material){
  const row={id:'finish:planedWood',name:'planedWood',kind:'finish',finishId:carpentryFinishes.indexOf('planedWood')};
  const mesh=createSample(row),g=mesh.geometry;
  const index=g.index.array,finish=g.attributes.finishId.array;
  g.clearGroups();
  let start=0,slot=finish[index[0]]===row.finishId?1:0;
  for(let i=3;i<index.length;i+=3){
    const next=finish[index[i]]===row.finishId?1:0;
    if(next!==slot){g.addGroup(start,i-start,slot);start=i;slot=next;}
  }
  g.addGroup(start,index.length-start,slot);
  mesh.material=[mesh.material,material];
  return mesh;
}
