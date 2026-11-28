import {stairTimbers} from './p55-free-frame.js';
import {drawFloor} from './p55-structural-carpentry.js';
import {hipCover} from './p55-hip-cover.js';
import {drawCrown,coverAppearance} from './p55-roof-courses.js';
import {frameRoof,frameRoofPanels} from './p55-frame-roof-section.js';
export function drawFrameFloor(b,d,ink,record){
  const f=record.frame;
  if(record.stairRise)for(const t of stairTimbers(f,record.stairRise,record.storey,record.bearing))
    b.beam('planedWood',t.rail?ink:'#8a6c4f',t.a,t.b,t.w,t.h,{bevel:.007});
  if(record.bearing && record.bearing.width>f.width){
    for(const sign of [-1,1])b.box('planedWood',ink,[0,-.025,sign*(f.depth/2-.16)],[record.bearing.width+.12,.19,.18],{grain:'x',bevel:.01});
  }
  const nx=Math.ceil(f.width/3.2),nz=Math.ceil(f.depth/2.8);
  const w=f.width/nx,h=f.depth/nz,sx=w/3.2,sz=h/2.8;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const at=([x,y,z])=>[(i+.5)*w-f.width/2+x*sx,y,(j+.5)*h-f.depth/2+z*sz];
    const tile={
      box:(mat,col,pos,size,options)=>b.box(mat,col,at(pos),[size[0]*sx,size[1],size[2]*sz],options),
      face:(mat,col,points,options)=>b.face(mat,col,points.map(at),options)
    };
    drawFloor(tile,d,ink);
  }
  for(let k=0;k<=nz;k++)b.box('planedWood',ink,[0,-.045,(k/nz-.5)*(f.depth-.18)],[f.width,.17,.16],{grain:'x',bevel:.009});
}
export function drawFrameRoof(b,d,ink,record,distant=false){
  const f=record.frame,r=frameRoof(d,f),finish=coverAppearance(d.coverType,d),panels=frameRoofPanels(f,r,record.storey);
  function timber(a,end,w,h){b.beam('planedWood',ink,a,end,w,h,{bevel:.006});}
  for(const section of panels){
    hipCover(b,section,distant?{...finish,distant}:finish);
    const pitch=(section.right-section.left)/Math.max(1,Math.ceil((section.right-section.left)/.44));
    for(let x=section.left+.045;x<=section.right+.001;x+=pitch){
      for(let z=section.back;z<section.front-.005;){
        const end=Math.min(section.front,z+.42);
        timber([x,r.height(x,z)-finish.thickness-.042,z],[x,r.height(x,end)-finish.thickness-.042,end],.072,.084);z=end;
      }
    }
    for(const z of [section.back+.075,section.front-.075]){
      for(let x=section.left;x<section.right-.005;){
        const end=Math.min(section.right,x+.5);
        timber([x,r.height(x,z)-finish.thickness-.075,z],[end,r.height(end,z)-finish.thickness-.075,z],.09,.105);x=end;
      }
    }
  }
  if(f.roof!=='skirt')drawCrown(b,r,finish);
  for(const x of [-f.width/2,f.width/2])for(const z of [-f.depth/2,f.depth/2]){
    if(f.roof==='skirt'&& !panels.some(s=>x>=s.left&&x<=s.right&&z>=s.back&&z<=s.front))continue;
    const top=r.height(x,z)-finish.thickness-.081;
    if(top>f.height+.04)timber([x,f.height-.07,z],[x,top,z],.135,.135);
    if(f.projection>0 && z>0){
      const tip=z+f.eave+f.projection-.16;
      timber([x,f.height-.52,z],[x,r.height(x,tip)-finish.thickness-.10,tip],.12,.14);
    }
  }
}
