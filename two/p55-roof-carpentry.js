import {regionalRoofJoinery} from './p55-regional-roof-joinery.js';
import {hipCover} from './p55-hip-cover.js';
import {roofSection} from './p5-build-roof.js';

import {roofCoverType} from './p55-roof-cover-types.js';
import {coverAppearance,drawCrown} from './p55-roof-courses.js';

const mix=(a,b,t)=>a+(b-a)*t;

export function drawRoof(b,d,ink,bay,distant=false){
  const r=roofSection(d,bay),{left,right,back,front,height,cz}=r;
  const ridge=-cz,stops=[back,...(ridge>back+.001&&ridge<front-.001?[ridge]:[]),front];
  const type=roofCoverType(d.region,d.rank), cover=coverAppearance(type,d);
  const thick=cover.thickness,reeds=d.region==='shrine'&&[2,3,5].includes(d.rank);
  hipCover(b,r,distant?{...cover,distant}:cover);
  for(let side=1;side<stops.length;side++){
    let a=stops[side-1],z=stops[side];
    if(Math.abs(a+cz)>Math.abs(z+cz))[a,z]=[z,a];
    const pt=(x,v,rise=0)=>{const depth=mix(a,z,v);return [x,height(x,depth)+rise,depth];};
    const rafters=9;
    for(let i=0;i<=rafters;i++){
      const u=mix(left+.036,right-.036,i/rafters);
      for(let k=0;k<4;k++)b.beam(reeds?'culmSkin':'planedWood',ink,pt(u,k/4,-thick-.038),pt(u,(k+1)/4,-thick-.038),.065,.076);
    }
    const perimeter=Math.abs(Math.abs(z+cz)-r.halfZ)<.01;
    if(perimeter)for(let j=0;j<10;j++){
      const l=mix(left,right,j/10),m=mix(left,right,(j+1)/10);
      // The covering projects past the fascia. With the fascia centred on
      // the eave line it hid the thatch butt, bark layers and tile end stamps.
      const inset=1-(cover.grass?.16:.11)/Math.abs(z-a);
      b.beam('planedWood',ink,pt(l,inset,-thick-.026),pt(m,inset,-thick-.026),.09,.075);
    }
    for(const v of [.28,.70]){
      for(let j=0;j<8;j++){
        const l=mix(left,right,j/8),m=mix(left,right,(j+1)/8);
        b.beam('planedWood','#967558',pt(l,v,-thick-.095),pt(m,v,-thick-.095),.086,.094);
      }
      for(const u of (bay?.i>0?[1.6]:[-1.6,1.6])){
        const top=pt(u,v,-thick-.14);
        if(top[1]>2.505)b.beam('planedWood',ink,[u,2.48,top[2]],top,.086,.082);
      }
    }
  }
  drawCrown(b,r,cover);
  regionalRoofJoinery(b,d,r,ink);
}
