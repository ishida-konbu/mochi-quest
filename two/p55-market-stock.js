import * as T from './vendor/three.module.min.js';
import {surface} from './ryugu-ink.js';

function sheet(kind) {
  const n=kind==='tofu'?10:12,m=kind==='tofu'?8:5,positions=[],uv=[],indices=[];
  for(let side=0;side<2;side++)
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++){
      const u=i/n,v=j/m,s=2*u-1,t=2*v-1;
      const tofu=kind==='tofu',leaf=kind==='leaf',w=leaf?.38+.62*Math.sin(Math.PI*u)**.84:1;
      const corner=1-(tofu?.08:.025)*s**6*t**6,edge=t**4;
      const curl=tofu?.38*(1-s**4)*(1-t**4)+.083*Math.sin(i*14+j*7):
        .45*Math.sin(5*u+t*.45)*edge+.24*Math.cos(10*u+t*1.7)*edge+.19*Math.cos(6*v+u);
      positions.push(.5*s*corner,(side===0?.45:-.43)+curl+(!tofu?.34*(1-t*t):0),
        .5*t*w*corner*(1+(tofu?.015:.040)*Math.sin(u*21+t)));
      uv.push(u,v);
    }
  const stride=n+1,layers=stride*(m+1);
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d);}
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const a=i+j*stride;
    quad(a,a+stride,a+stride+1,a+1);quad(a+layers,a+layers+1,a+layers+stride+1,a+layers+stride);
  }
  const rim=[...Array(n+1).keys(),...Array.from({length:m},(_,j)=>(j+1)*stride+n),
    ...Array.from({length:n},(_,i)=>layers-2-i),...Array.from({length:m-1},(_,i)=>(m-i-1)*stride)];
  for(let i=0;i<rim.length;i++){const a=rim[i],b=rim[(i+1)%rim.length];quad(a,b,b+layers,a+layers);}
  return surface(positions,indices,uv);
}
export const marketSheets={tofu:sheet('tofu'),kelp:sheet('kelp'),leaves:sheet('leaf')};

// End face of a roll is an Archimedean spiral. The last turn lifts away as a free flap.
function rolledCloth(){
  const points=[],uv=[],ix=[],segments=54;
  for(let i=0;i<=segments;i++)for(const side of [-1,1]){
    const t=i/segments,a=t*4.35*Math.PI,r=.19+.82*t;
    points.push(r*Math.cos(a)+Math.max(0,t-.92)*2.8,side*.5,r*Math.sin(a));
    uv.push(t,(side+1)/2);
    if(side===1&&i){const k=i*2;ix.push(k-2,k,k+1,k-2,k+1,k-1);}
  }
  return surface(points,ix,uv);
}
export const clothRoll=rolledCloth();
const lotus=new T.Shape();lotus.absellipse(0,0,1,.84,0,2*Math.PI,false,.04);
for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7,p=new T.Path();
  p.absellipse(.57*Math.cos(a),.49*Math.sin(a),.15,.105,0,Math.PI*2,true,a);
  lotus.holes.push(p);
}
export const lotusSlice=new T.ExtrudeGeometry(lotus,{depth:.26,bevelEnabled:true,bevelSegments:1,bevelThickness:.04,bevelSize:.03,curveSegments:5})
  .rotateX(-Math.PI/2);
const uvs=lotusSlice.attributes.uv;
for(let i=0;i<uvs.count;i++)uvs.setXY(i,Math.max(.01,Math.min(.99,.5+uvs.getX(i)*.47)),Math.max(.01,Math.min(.99,.5+uvs.getY(i)*.47)));

