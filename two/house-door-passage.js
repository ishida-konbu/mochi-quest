// Find the clear half of an open sliding bay in the traveller's own house.
// The moving leaf, collision panel and installed rail share these coordinates.
import {wrapDelta} from './terrain.js';
import {fittingFraction} from './p5-installation.js';

const entrances=new WeakMap();
const walkingBays=new WeakMap();
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function smooth(x){const t=clamp(x,0,1);return t*t*(3-2*t);}

export function houseDoorPassage(world,p){
  const rows=world?.structures;
  if(!rows?.length || p.mount || p.skiff || p.activity || p.fittingHandPose || p.bathPose || p.diveDepth>0 || p.mode==='kusa'){
    walkingBays.delete(p);return null;
  }
  let doors=entrances.get(rows);
  if(!doors){doors=rows.filter(s=>s.kind.endsWith('.fitting'));entrances.set(rows,doors);}
  const previous=walkingBays.get(p);
  let best=null,held=null,nearest=Infinity;
  const nearby=[];
  for(const d of doors){
    const dx=wrapDelta(p.x-d.x),dz=wrapDelta(p.z-d.z);
    const reachAcross=Math.max(4,(d.length??3.2)/2+2);
    if(Math.abs(dx)>reachAcross || Math.abs(dz)>reachAcross || Math.abs(p.y-d.y)>.67)continue;
    const fraction=fittingFraction(d);
    if(fraction<.84)continue;
    const L=d.length??3.2,c=Math.cos(d.yaw),s=Math.sin(d.yaw);
    const u=dx*c-dz*s,z=dx*s+dz*c;
    const left=Math.max(-.014,L*(.5-.5*fraction)-.062),right=L*.5-.13;
    const mid=(left+right)/2,half=(right-left)/2;
    const edge=Math.abs(u-mid)-half;
    if(half<.38 || edge>1.35)continue;
    const reach=p.mode==='kagami'?2.65:1.64,near=p.mode==='kagami'?1.56:.90;
    const weight=smooth((reach-Math.abs(z))/(reach-near))*smooth((.62-edge)/.52);
    const distance=Math.abs(z)+Math.abs(u-mid)*.63;
    const bay={door:d,yaw:d.yaw,c,s,mid,u,z,half,weight};
    nearby.push(bay);
    if(!weight)continue;
    if(previous===d)held=bay;
    if(edge>.10 || distance>=nearest)continue;
    nearest=distance;best=bay;
  }
  // A perpendicular leaf can become the nearest one while the trailing
  // bundle is still passing the first jamb. Stay with the current rail on
  // a straight walk or at rest. A deliberate turn can choose the next bay
  // once the centre and shoulders have cleared the first opening.
  if(held && best?.door!==held.door){
    const vx=p.vx??0,vz=p.vz??0;
    const along=Math.abs(vx*held.s+vz*held.c),across=Math.abs(vx*held.c-vz*held.s);
    if(!best || Math.abs(held.z)<.75 || across<.45 || across<along*1.3)
      best=held;
  }
  if(best){
    walkingBays.set(p,best.door);
    for(const other of nearby){
      if(Math.abs(best.c*other.c+best.s*other.s)>.02)continue;
      // Only adjoining perpendicular door frames share a corner post.
      const x=wrapDelta(other.door.x-best.door.x),z=wrapDelta(other.door.z-best.door.z);
      if(Math.abs(Math.abs(x*best.c-z*best.s)-(best.door.length??3.2)/2)>.15 ||
         Math.abs(Math.abs(x*other.c-z*other.s)-(other.door.length??3.2)/2)>.15)continue;
      const margin=Math.max(Math.abs(best.u-best.mid)-best.half,Math.abs(other.u-other.mid)-other.half);
      const fold=smooth((2.25-Math.max(Math.abs(best.z),Math.abs(other.z)))/.70)*smooth((1.38-margin)/.42);
      if(fold>(best.corner?.fold??0))best.corner={other,fold};
    }
  }else walkingBays.delete(p);
  return best;
}

// Lead with the shoulder when walking through a bay on a slight diagonal.
// The returned step still goes through the regular resident, prop and terrain
// collision sweeps, and leaves a deliberate sideways walking input in charge.
export function doorwayStep(passage,dx,dz){
  if(!passage || !(dx||dz))return {dx,dz};
  const {u,mid,c,s,z,weight}=passage,forward=dx*s+dz*c,side=dx*c-dz*s;
  if(forward*z>=0 || Math.abs(side)>.6*Math.abs(forward))return {dx,dz};
  const correction=clamp(mid-u,-Math.abs(forward)*.65,Math.abs(forward)*.65)*weight;
  return {dx:dx+c*correction,dz:dz-s*correction};
}


// Choose a continuous, unsigned rail axis, including when neighbouring
// panels were built facing opposite ways. Only the renderer transitions.
// Footsteps and the collision sweeps always use the installed rail itself.
export function doorwayPose(last,bay,dt){
  if(!bay)return null;
  if(!last || !(dt>0) || (last.door===bay.door && !last.transition))return bay;
  const delta=Math.atan2(Math.sin(2*(bay.yaw-last.yaw)),Math.cos(2*(bay.yaw-last.yaw)))*.5;
  const aligned=last.yaw+delta,sign=Math.cos(bay.yaw-aligned)>=0?1:-1;
  const yaw=last.yaw+clamp(delta,-3.6*dt,3.6*dt);
  const move=(x,y,speed)=>x+clamp(y-x,-speed*dt,speed*dt);
  const into=move(last.mid-last.u,(bay.mid-bay.u)*sign,1.8);
  return {...bay,transition:Math.abs(yaw-aligned)>.001,yaw,c:Math.cos(yaw),s:Math.sin(yaw),mid:into,u:0,z:bay.z*sign,
    half:move(last.half,bay.half,1.4),weight:move(last.weight,bay.weight,6)};
}
