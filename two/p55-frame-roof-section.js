import {roofSection} from './p5-build-roof.js';
export function frameRoof(d,f){
  const base=roofSection(d),halfX=f.width/2+f.eave,halfZ=f.depth/2+f.eave+f.projection/2;
  const cx=0,cz=-f.projection/2,ridgeHalf=halfX*base.ridgeHalf/base.halfX,hipRun=halfX-ridgeHalf,curved=hipRun>.001;
  function height(x,z){
    const t=Math.min(1,Math.max(Math.abs(z+cz)/halfZ,curved?(Math.abs(x)-ridgeHalf)/hipRun:0));
    const lift=base.height(x/halfX*base.halfX,(z+cz)/halfZ*base.halfZ)-2.5;
    if(f.roof==='skirt'){
      const apron=Math.max(Math.abs(x)-f.width/2, Math.abs(z)-f.depth/2);
      return f.height+.20-Math.max(0,apron)*.34;
    }
    return f.height+f.rise*lift/Math.max(.1,base.height(0,0)-2.5)-.05*t;
  }
  return {left:-halfX,right:halfX,back:-halfZ-cz,front:halfZ-cz,cx,cz,height,curved,halfX,halfZ,ridgeHalf,hipRun,nearRidge:true};
}
export function frameRoofPanels(f,r,storey){
  if(f.roof!=='skirt')return [r];
  // Leave the side landing open so a traveller can step off the next flight.
  const side=(storey+1)%2===0?1:-1;
  const notch=side>0?{right:f.width/2-1.38}:{left:-f.width/2+1.38};
  return [{...r,...notch,back:f.depth/2},{...r,...notch,front:-f.depth/2},
    {...r,back:-f.depth/2,front:f.depth/2,...(side>0?{right:-f.width/2}:{left:f.width/2})}];
}
