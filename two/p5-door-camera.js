import {Raycaster,Vector3} from './vendor/three.module.min.js';

// The working mitt is on the far edge of the sliding leaf. Look along that
// edge from the working shoulder and follow the handle through its stroke.
export function doorCameraView(grip,aspect,objects,blocked){
  const {start,end,from,to}=grip.path,base=grip.doorHeading+Math.PI;
  const near=objects.filter(({mesh})=>Math.hypot(mesh.position.x-grip.x,mesh.position.z-grip.z)<5);
  for(const {mesh} of near)mesh.updateWorldMatrix(true,true);
  const ray=new Raycaster(),origin=new Vector3(),target=new Vector3(),direction=new Vector3();
  const preferred=aspect<.82?4.15:3.40;
  let best=null;
  for(const turn of [-1.32,-1.48,-1.16,-1.62])for(const distance of [preferred,preferred+.26,preferred+.57]){
    const a=base+turn,offset={x:distance*Math.sin(a),z:distance*Math.cos(a),y:1.0};
    const cutaway=new Set();let obstructed=0;
    for(const t of [0,.25,.5,.75,1]){
      const x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t;
      const px=start.x+(end.x-start.x)*t,pz=start.z+(end.z-start.z)*t;
      origin.set(x+offset.x,grip.y+offset.y,z+offset.z);
      if(blocked(origin.x,origin.y,origin.z))obstructed++;
      // Test the iron, cheek and the left/right edges of their image. Keep
      // the sliding leaf and the character in every shot. In a cramped room
      // only an intervening fixed architectural member may be cut away.
      for(const [ax,ay,az] of [[x,grip.y,z],[px,grip.y+.32,pz],[x,grip.y+.19,z+.18],[x,grip.y+.19,z-.18]]){
        target.set(ax,ay,az);direction.subVectors(target,origin);ray.far=direction.length()-.09;
        ray.set(origin,direction.normalize());
        for(const item of near){
          if(item.kind.endsWith('.fitting'))continue;
          if(!ray.intersectObject(item.mesh,true).length)continue;
          if(/\.(?:wall|post|beam|roof)$/.test(item.kind))cutaway.add(item.mesh);
          else obstructed++;
        }
      }
    }
    const score=obstructed*10+cutaway.size*.10+Math.abs(turn+1.32)*3+Math.abs(distance-preferred)*.35;
    if(!best||score<best.score)best={offset,score,cutaway};
  }
  const layers=[];
  for(const mesh of best.cutaway)mesh.traverse(part=>{
    if(part.isMesh){layers.push([part,part.layers.mask]);part.layers.disable(0);}
  });
  return {offset:best.offset,restore(){for(const [part,mask] of layers)part.layers.mask=mask;}};
}
