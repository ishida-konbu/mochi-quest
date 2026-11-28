// Keep the camera outside a small house and open only the near walls in the
// viewer's line of sight. The structure and its collision surfaces stay in place.
import {Ray,Vector3} from './vendor/three.module.min.js';

export function createHouseWalkingCamera(){
  const cache=new Map(),boxes=new WeakMap(),hidden=new Map();
  const delta=new Vector3(),ray=new Ray(),hit=new Vector3(),origin=new Vector3();
  let checkedAt=-Infinity,known=null,lastFloor=null,lastEye=new Vector3(Infinity,0,0),lastFocus=new Vector3();
  function restore(){
    for(const [part,mask] of hidden)part.layers.mask=mask;
    hidden.clear();lastFloor=null;
  }
  function floorAt(items,p){
    if(known!==items){
      known=items;cache.clear();restore();
      for(const f of items){
        if(!f.kind.endsWith('.floor'))continue;
        const key=Math.floor(f.x/4)+','+Math.floor(f.z/4);
        if(!cache.has(key))cache.set(key,[]);
        cache.get(key).push(f);
      }
    }
    let approach=null,nearest=Infinity;
    for(let i=Math.floor((p.x-8.6)/4);i<=Math.floor((p.x+8.6)/4);i++)
      for(let j=Math.floor((p.z-8.6)/4);j<=Math.floor((p.z+8.6)/4);j++){
        for(const f of cache.get(i+','+j)??[]){
          const dx=p.x-f.x,dz=p.z-f.z,c=Math.cos(f.yaw),s=Math.sin(f.yaw);
          const u=Math.abs(dx*c-dz*s)-(f.frame?.width??3.2)/2;
          const v=Math.abs(dx*s+dz*c)-(f.frame?.depth??2.8)/2;
          const dy=p.y-f.y;
          if(dy>=-.18 && dy<=1.5 && u<=.03 && v<=.03)return f;
          // On the sloped Kyoto court the stair starts below the deck. Keep
          // the camera behind the traveller while approaching the raised hall.
          if(!f.estate || dy< -1.8 || dy>1.5)continue;
          const gap=Math.hypot(Math.max(0,u),Math.max(0,v));
          if(gap<2.5 && gap<nearest){approach=f;nearest=gap;}
        }
      }
    return approach;
  }
  function reveal(floor,eye,focus,getObjects){
    const now=performance.now();
    if(now-checkedAt<400 && floor===lastFloor && lastEye.distanceToSquared(eye)<.008 && lastFocus.distanceToSquared(focus)<.008)return;
    checkedAt=now;restore();lastFloor=floor;lastEye.copy(eye);lastFocus.copy(focus);
    for(const {mesh,kind} of getObjects()){
      const upperDeck=kind.endsWith('.floor') && mesh.position.y>floor.y+1.7;
      if(!upperDeck && !/\.(?:wall|fitting|post|beam|roof|ornament)$/.test(kind) || Math.hypot(mesh.position.x-focus.x,mesh.position.z-focus.z)>9)continue;
      // A sliding leaf changes position as its groove is worked.
      let item=boxes.get(mesh);
      if(!item || item.x!==mesh.position.x || item.z!==mesh.position.z || item.y!==mesh.position.y || item.g!==mesh.geometry || item.yaw!==mesh.rotation.y){
        mesh.updateWorldMatrix(true,false);
        mesh.geometry.computeBoundingBox();
        const box=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.06);
        item={box,x:mesh.position.x,y:mesh.position.y,z:mesh.position.z,g:mesh.geometry,yaw:mesh.rotation.y};boxes.set(mesh,item);
      }
      // Two shoulders and the feet must stay readable in portrait as well.
      let blocks=false;
      for(const [l,h] of [[0,0],[-.62,0],[.62,0],[0,-.65],[0,.6]]){
        delta.subVectors(eye,focus);const span=Math.hypot(delta.x,delta.z)||1;
        origin.set(focus.x+l*delta.z/span,focus.y+h,focus.z-l*delta.x/span);
        delta.subVectors(eye,origin);const distance=delta.length();ray.set(origin,delta.normalize());
        if(ray.intersectBox(item.box,hit) && hit.distanceTo(origin)<=distance+.15){blocks=true;break;}
      }
      if(blocks)mesh.traverse(part=>{if(part.isMesh){hidden.set(part,part.layers.mask);part.layers.disable(0);}});
    }
  }
  return {floorAt,reveal,restore};
}
