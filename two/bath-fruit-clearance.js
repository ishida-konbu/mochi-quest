// Use the same posed rice skin as falling water. The band includes the
// floating peel above and below the surface as the fruit rocks in the water.
import {Matrix4,Vector3} from './vendor/three.module.min.js';
import {contactSkin} from './falling-water-contact.js';
const skins=new WeakMap(),toWater=new Matrix4();
const levels=[-.08,0,.08];

function waterline(body,group,sections){
  let skin=skins.get(body);
  if(!skin){skin=contactSkin(body,8);skins.set(body,skin);}
  body.parent.updateWorldMatrix(true,true);group.updateWorldMatrix(true,false);
  toWater.copy(group.matrixWorld).invert().multiply(body.matrixWorld);
  for(let i=0;i<skin.samples.length;i++)
    body.getVertexPosition(skin.samples[i].id,skin.points[i]).applyMatrix4(toWater);
  for(let k=0;k<levels.length;k++){
    const level=levels[k],segments=sections[k];segments.length=0;
    for(let i=0;i<skin.triangles.length;i+=3){
      const a=skin.points[skin.triangles[i]],b=skin.points[skin.triangles[i+1]],c=skin.points[skin.triangles[i+2]];
      if((a.y>level)===(b.y>level)&&(b.y>level)===(c.y>level))continue;
      cross(a,b,level,segments);cross(b,c,level,segments);cross(c,a,level,segments);
    }
  }
}
function cross(a,b,level,segments){
  if((a.y>level)===(b.y>level))return;
  const f=(level-a.y)/(b.y-a.y);segments.push(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f);
}
// Keep the holes between the feet and the space between hand and belly.
// A convex silhouette would also exclude those pockets of water.
function clearanceAt(x,z,sections,normal){
  let clearance=Infinity;
  for(const segments of sections){
    let squared=Infinity,xInside=false,zInside=false,diagonalInside=false,vx=0,vz=0;
    for(let i=0;i<segments.length;i+=4){
      const ax=segments[i],az=segments[i+1],dx=segments[i+2]-ax,dz=segments[i+3]-az;
      const px=x-ax,pz=z-az;
      if((az>z)!==(az+dz>z) && px<dx*pz/dz)xInside=!xInside;
      if((ax>x)!==(ax+dx>x) && pz<dz*px/dx)zInside=!zInside;
      const diagonal=pz-px,slope=dz-dx;
      if((diagonal<0)!==(diagonal<slope) && px<dx*diagonal/slope)diagonalInside=!diagonalInside;
      const u=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz||1)));
      const nx=px-dx*u,nz=pz-dz*u,dd=nx*nx+nz*nz;
      if(dd<squared){squared=dd;vx=nx;vz=nz;}
    }
    const gap=(Number(xInside)+Number(zInside)+Number(diagonalInside)>=2?-1:1)*Math.sqrt(squared);
    if(gap<clearance){clearance=gap;normal.set(vx/(gap||1),vz/(gap||1),0);}
  }
  return clearance;
}

export function fruitClearance(layout,rx,rz,outline){
  const last=layout.map(p=>p.clone()),before=layout.map(p=>p.clone()),goals=layout.map(p=>p.clone()),sections=levels.map(()=>[]),normal=new Vector3();
  const boundary=outline??Array.from({length:48},(_,i)=>[rx*Math.sin(i*Math.PI/24),rz*Math.cos(i*Math.PI/24)]);
  const walls=boundary.map(([x,z],i)=>{
    const [a,b]=boundary[(i+1)%boundary.length],length=Math.hypot(a-x,b-z);
    return {x,z,nx:-(b-z)/length,nz:(a-x)/length};
  });
  const probes=[];
  for(const radius of [.92,.85,.76,.64,.50,.35,.18,0]){
    for(let i=0;i<96;i++){
      const a=i*Math.PI/48,x=radius*rx*Math.sin(a),z=radius*rz*Math.cos(a);
      const wall=Math.min(...walls.map(w=>-((x-w.x)*w.nx+(z-w.z)*w.nz)));
      probes.push({x,z,wall,gap:0});
    }
  }
  function neighbours(x,z,i){
    let margin=Infinity;
    for(let j=0;j<last.length;j++)if(j!==i){
      const q=last[j];margin=Math.min(margin,Math.hypot(q.x-x,q.y-z)-q.z-last[i].z);
    }
    return margin;
  }
  return function keepClear(points,drift,body,group,dt){
    for(let i=0;i<last.length;i++){
      before[i].copy(last[i]);
      const p=last[i],dx=points[i].x-p.x,dz=points[i].y-p.y;
      const step=Math.min(1,dt*2.6/(Math.hypot(dx,dz)||1));
      p.x+=dx*step;p.y+=dz*step;
    }
    if(!body){for(let i=0;i<last.length;i++)points[i].copy(last[i]);return;}
    waterline(body,group,sections);
    // Project neighbouring fruit apart alongside the actual wetted skin.
    // Repeating the constraints also lets a second fruit move out of the way.
    drift.value=0;
    for(let pass=0;pass<18;pass++){
      let overlap=0;
      for(let i=0;i<last.length;i++){
        const p=last[i],gap=clearanceAt(p.x,p.y,sections,normal),push=p.z+.065-gap;
        if(push>0){p.x+=push*normal.x;p.y+=push*normal.y;overlap=Math.max(overlap,push);}
        for(let j=0;j<i;j++){
          const q=last[j],dx=p.x-q.x,dz=p.y-q.y,l=Math.hypot(dx,dz);
          const penetration=p.z+q.z+.028-l;
          if(penetration<=0)continue;
          const k=penetration*.5/(l||1);p.x+=dx*k;p.y+=dz*k;q.x-=dx*k;q.y-=dz*k;
          overlap=Math.max(overlap,penetration);
        }
        for(const wall of walls){
          const excess=(p.x-wall.x)*wall.nx+(p.y-wall.z)*wall.nz+p.z+.020;
          if(excess>0){p.x-=excess*wall.nx;p.y-=excess*wall.nz;overlap=Math.max(overlap,excess);}
        }
      }
      if(overlap<.001)break;
    }
    // A moving belly can squeeze a fruit between another fruit and the rim.
    // Resolve that pinch on the closest clear patch of water.
    let sampled=false;
    for(let i=0;i<last.length;i++){
      const p=last[i],r=p.z;
      if(clearanceAt(p.x,p.y,sections,normal)>=r+.043&&neighbours(p.x,p.y,i)>=.012)continue;
      if(!sampled){for(const q of probes)q.gap=clearanceAt(q.x,q.z,sections,normal);sampled=true;}
      let best=-Infinity,bx=p.x,bz=p.y;
      for(const q of probes){
        if(q.wall<r+.016)continue;
        const gap=Math.min(q.gap-r-.060,neighbours(q.x,q.z,i)-.022);
        const score=Math.min(0,gap)*1000-Math.hypot(q.x-p.x,q.z-p.y);
        if(score>best){best=score;bx=q.x;bz=q.z;}
      }
      p.x=bx;p.y=bz;
    }
    const stride=dt*4.2;
    for(let i=0;i<last.length;i++){
      const p=last[i],from=before[i],delta=Math.hypot(p.x-from.x,p.y-from.y);
      goals[i].copy(p);
      if(delta>stride)p.lerp(from,1-stride/delta);
    }
    for(let i=0;i<last.length;i++){
      const p=last[i],r=p.z,from=before[i],goal=goals[i];
      if(clearanceAt(p.x,p.y,sections,normal)<r+.035||neighbours(p.x,p.y,i)<.012){
        // A straight chord to a clear destination can cut through a cheek.
        // Take a clear tangential step within this frame's travel distance.
        let best=-Infinity,bx=p.x,bz=p.y;
        for(const reach of [1,.5,0])for(let k=0;k<(reach?24:1);k++){
          const angle=k*Math.PI/12,x=from.x+reach*stride*Math.sin(angle),z=from.y+reach*stride*Math.cos(angle);
          const bank=walls.reduce((gap,w)=>Math.min(gap,-((x-w.x)*w.nx+(z-w.z)*w.nz)),Infinity);
          const gap=Math.min(bank-r-.012,clearanceAt(x,z,sections,normal)-r-.045,neighbours(x,z,i)-.015);
          const score=Math.min(0,gap)*1000-Math.hypot(x-goal.x,z-goal.y);
          if(score>best){best=score;bx=x;bz=z;}
        }
        p.x=bx;p.y=bz;
      }
      points[i].copy(p);
    }
  };
}
