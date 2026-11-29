import { entryFlight,outsideTreads,regionalFloorFlight } from './homestead-foundation.js';
import { BUILD_MODULES } from './living-build-state.js';
import { frameBounds } from './p55-free-frame.js';

// A stand or floor clears its own patch of brush. Retain every plant's base
// height so moving a module restores exactly the original planting pattern.
export function plantedFootprints(structures) {
  return structures.filter(s=>!s.parentId).flatMap(s=>{
    const d=frameBounds(BUILD_MODULES[s.kind],s);
    const axes={c:Math.cos(s.yaw),s:Math.sin(s.yaw)};
    return [{x:s.x,z:s.z,w:d.width*.5,d:d.depth*.5,...axes},
      ...outsideTreads(s,regionalFloorFlight(s)??entryFlight(s.kind,s)).map(t=>({x:t.x,z:t.z,w:t.w*.5,d:t.d*.5,...axes}))];
  });
}
export function prunePlantBatch(attr,offset,x0,z0,previous,plots,pad) {
  const a=attr.array,stride=attr.itemSize;
  for(const [index,height] of previous)a[index]=height;
  let dirty=previous.size>0;
  previous.clear();
  if(plots.length){
    for(let i=offset;i<a.length;i+=stride) {
      const x=a[i]+x0,z=a[i+2]+z0;
      for(const plot of plots) {
        const dx=x-plot.x,dz=z-plot.z;
        const reach=plot.w+plot.d+pad;
        if(Math.abs(dx)>reach || Math.abs(dz)>reach)continue;
        if(Math.abs(dx*plot.c-dz*plot.s)>plot.w+pad || Math.abs(dx*plot.s+dz*plot.c)>plot.d+pad)continue;
        previous.set(i+1,a[i+1]);a[i+1]=-1000;dirty=true;
        break;
      }
    }
  }
  if(dirty)attr.needsUpdate=true;
}
