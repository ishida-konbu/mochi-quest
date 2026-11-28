import {drawCourse} from './p55-roof-courses.js';
// The four slopes meet on exact hip lines in whole-building coordinates.
// Clip each shingle/tile there and at bay boundaries before evaluating its height.
function cut(poly,dist) {
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);
    if(da>=0)out.push(a);
    if((da>0&&db<0)||(db>0&&da<0)) {
      const t=da/(da-db);
      out.push(a.map((v,j)=>v+(b[j]-v)*t));
    }
  }
  return out;
}
function clipped(poly,planes){
  for(const plane of planes){
    poly=cut(poly,plane);if(poly.length<3)return [];
  }
  return poly;
}
// Long gable slopes use the same course and clipping code as the four hip
// slopes. Spacing is measured on the whole house, including modular joins.
export function hipCover(b,r,cover){
  const {tile,grass,bark,shell,tones,finish,thickness}=cover;
  for(const short of (r.curved?[false,true]:[false]))for(const sign of [-1,1]){
    const half=short?r.halfZ:r.halfX,run=short?r.hipRun:r.halfZ,start=short?r.ridgeHalf:0;
    const loc=([s,t,h])=>short?[sign*(start+t*run)-r.cx,h,s-r.cz]:[s-r.cx,h,sign*t*run-r.cz];
    const span=t=>short?r.halfZ*t:r.ridgeHalf+r.hipRun*t;
    const planes=[p=>span(p[1])-p[0],p=>span(p[1])+p[0],p=>p[1],p=>1-p[1],
      p=>loc(p)[0]-r.left,p=>r.right-loc(p)[0],p=>loc(p)[2]-r.back,p=>r.front-loc(p)[2]];
    function face(poly,color,seed,kind,uvMode){
      let shape=clipped(poly,planes);
      if(shape.length<3)return;
      // Clipping precisely at a corner can leave repeated points. A null
      // first triangle would also give the surviving face a zero normal.
      shape=shape.filter((p,i)=>p.some((q,k)=>Math.abs(q-shape[(i+1)%shape.length][k])>1e-8));
      if(shape.length<3)return;
      if((short?sign>0:sign<0)!==(uvMode==='under'))shape.reverse();
      const points=shape.map(q=>{const [x,h,z]=loc(q);return [x,r.height(x,z)+h,z];});
      const uvs=shape.map(([s,t,h])=>uvMode==='butt'?[s/.46,h/.46]:[t*run/.72,s/.48]);
      b.face(kind,color,points,{uvs,seed});
    }
    const columns=Math.ceil(2*half/cover.width),unit=2*half/columns;
    const rows=Math.max(2,Math.ceil(run/cover.exposure));
    const lo=short?r.back+r.cz:r.left+r.cx,hi=short?r.front+r.cz:r.right+r.cx;
    const low=short?r.left+r.cx:r.back+r.cz,high=short?r.right+r.cx:r.front+r.cz;
    // Structural decking carries the finish and closes the soffit. Separate
    // it from the ornamental subdivision count used for tile bells and reeds.
    const deckColumns=Math.ceil(2*half/.39),deckRows=Math.max(4,Math.ceil(run/.38)),deckWidth=2*half/deckColumns;
    for(let j=0;j<deckRows;j++)for(let i=Math.max(0,Math.floor((lo+half)/deckWidth));i<Math.min(deckColumns,Math.ceil((hi+half)/deckWidth));i++){
      const l=-half+i*deckWidth,rr=l+deckWidth,a=j/deckRows,z=(j+1)/deckRows;
      const surface=h=>[[l,a,h],[l,z,h],[rr,z,h],[rr,a,h]];
      face(surface(-thickness),i%2?'#9e8465':'#ad9270',i,'planedWood','under');
      face(surface(-.016),shell?'#9b9079':bark?'#634a3c':'#7f715f',i,'planedWood');
    }
    for(let j=0;j<rows;j++){
      const a=j/rows,z=(j+1)/rows;
      const inner=sign*(start+a*run),outer=sign*(start+z*run);
      if(Math.min(inner,outer)>high+.02||Math.max(inner,outer)<low-.02)continue;
      const stagger=tile||grass?0:(j%2)*.5;
      const imin=Math.max(-1,Math.floor((lo+half)/unit-stagger)-1),imax=Math.min(columns+1,Math.ceil((hi+half)/unit-stagger)+1);
      for(let i=imin;i<imax;i++){
        const l=-half+(i+stagger)*unit;
        if(l>span(z)+unit*.23||l+unit<span(z)*-1-unit*.23)continue;
        const seed=(i+3)*13+j*17+(short?7:3)+(sign>0?5:0);
        drawCourse(face,{...cover,l,w:unit,a,z,run,seed,j,rows});
      }
    }
  }
  if(!r.curved)return;
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const dx=sx*r.hipRun,dz=sz*r.halfZ,len=Math.hypot(dx,dz),steps=Math.ceil(len/(tile?.30:.39));
    const at=(t,n,f)=>{
      const a=Math.PI*n/6,width=cover.hipRadius,q=Math.cos(a)*width*f;
      return [sx*r.ridgeHalf+t*dx-dz*q/len-r.cx,t*dz+dx*q/len-r.cz,.029+Math.sin(a)*width*f];
    };
    for(let j=0;j<steps;j++)for(let k=0;k<6;k++){
      const poly=clipped([at(j/steps,k,.94),at((j+1)/steps,k,1),at((j+1)/steps,k+1,1),at(j/steps,k+1,.94)],
        [p=>p[0]-r.left,p=>r.right-p[0],p=>p[1]-r.back,p=>r.front-p[1]]);
      if(poly.length>=3)b.face(cover.type==='gardenTile'?'gardenCeramic':finish,tones[(j+1)%tones.length],
        poly.map(([x,z,h])=>[x,r.height(x,z)+h,z]),{grain:'z',seed:j});
    }
  }
}
