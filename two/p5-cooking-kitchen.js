import * as T from './vendor/three.module.min.js';
import { dressCharcoalGrill, dressCookingRig, regionalCookwareShapes, kitchenShapes, rushMaterial } from './living-site-art.js';
import { benchPoint, BENCH_YAW, MARKET_GRILL_TOP, MARKET_GRILL_X, MARKET_GRILL_Z } from './living-layout.js';
import { cookingCell } from './p5-cooking-cell.js';
import { cookingLayout } from './cooking-stage.js';
import { cookingAtlas } from './cooking-atlases.js';

let palette;
function kitchenPalette(){
  if(palette)return palette;
  const shapes={box:new T.BoxGeometry(),round:new T.CylinderGeometry(1,1,1,24),ball:new T.SphereGeometry(1,12,8),rock:new T.IcosahedronGeometry(1,1)};
  const atlas=cookingAtlas('materials');
  function tile(index){
    const tex=atlas.clone();
    tex.repeat.set(.24,.48);tex.offset.set((index%4+.02)/4,index<4?.51:.01);
    return new T.MeshStandardMaterial({map:tex,roughness:.86});
  }
  palette={shapes,wood:tile(0),deck:tile(0),stone:tile(3),fine:tile(7),mat:rushMaterial()};
  palette.tools=kitchenShapes(palette);
  return palette;
}
// Batch the same fitted timber, woven rush and turned vessels as the public
// legacy worktables. Only the terrain-following mesh and instances are local.
export function createRegionalKitchen(site){
  const layout=cookingLayout(site);
  if(!layout)return new T.Group();
  const base=kitchenPalette(),p={...base,shapes:{...base.shapes}}, buckets=new Map(), group=new T.Group();
  const dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
  const owned=new Set();
  function fixture(bench){
    const parent=new T.Object3D();
    if(bench){parent.position.fromArray(benchPoint([0,0,0]));parent.rotation.y=BENCH_YAW;parent.updateMatrix();}
    function instance(shape,matrix,color,mat){
      const geom=p.shapes[shape];
      if(!geom)return;
      if(!buckets.has(mat))buckets.set(mat,new Map());
      const list=buckets.get(mat);
      if(!list.has(geom))list.set(geom,[]);
      list.get(geom).push({matrix:matrix.clone().premultiply(parent.matrix),color});
      if(mat.userData.cookingTools)owned.add(mat);
    }
    return {
      part(shape,x,y,z,sx,sy,sz,color,yaw=0,pitch=0,roll=0,mat=p.wood){
        dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,roll,'YXZ');dummy.scale.set(sx,sy,sz);
        dummy.updateMatrix();instance(shape,dummy.matrix,color,mat);
      },
      line(a,b,r,color,mat=p.wood){
        const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
        dummy.position.copy(start).lerp(end,.5);dummy.scale.set(r,dir.length(),r);dummy.quaternion.setFromUnitVectors(up,dir.normalize());
        dummy.updateMatrix();instance('round',dummy.matrix,color,mat);
      }
    };
  }
  const fittings=site.cookware?regionalCookwareShapes(site.cookware):{};
  Object.assign(p.shapes,fittings);
  const mat=fixture(false),bench=fixture(true);
  dressCookingRig(p,null,mat,bench,site.id,layout.groundCookware,p.mat,p.tools,site.equipment,site.cookware);
  if(layout.market)dressCharcoalGrill(bench,p);
  for(const [material,bucket] of buckets)for(const [geometry,list] of bucket){
    const mesh=new T.InstancedMesh(geometry,material,list.length);
    list.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color));});
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  const special=(site.capabilities??[]).find(cap=>['simmer','fry','dry','soak','cool','puree','shave'].includes(cap));
  const cell=cookingCell(special);
  if(cell){cell.userData.parkDuringCooking=site.id;group.add(cell);}
  group.name=site.name;group.position.set(layout.x,layout.y,layout.z);group.rotation.y=layout.yaw;
  group.userData.regionalKitchen=site.id;
  group.userData.dispose=()=>{
    for(const part of group.children)part.dispose?.();
    for(const [key,g] of Object.entries(p.shapes))if(g!==base.shapes[key])g.dispose();
    for(const mat of owned)mat.dispose();
    group.removeFromParent();
  };
  return group;
}
export const REGIONAL_CELL=[MARKET_GRILL_X,MARKET_GRILL_TOP,MARKET_GRILL_Z];
