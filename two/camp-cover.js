// A sewn envelope folds down at the foot of the cot, and opens over the
// sleeping actor. Top and underside meet at a hem with a visible thickness.
import * as T from './vendor/three.module.min.js';
import {BEDDING_NAMES,campMattress,matEdges} from './camp-bedding.js';

const NX=38,NZ=42,sheet=(NX+1)*(NZ+1),materials=[],folded=new Map();
const tau=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
function pigment(grade,dyeName,motif){
  const key=grade+'-'+dyeName+'-'+motif;
  if(materials[key])return materials[key];
  const n=384,bytes=new Uint8Array(n*n*4),dyes=[
    [[180,154,96],[154,125,80]],[[102,119,125],[169,145,113],[125,122,99],[151,112,97]],
    [[119,131,135],[170,159,141]],[[78,103,118],[151,159,143]]
  ][grade];
  const theme={indigo:[[63,83,112],[113,134,153]],red:[[161,72,58],[216,183,146]],white:[[203,200,181],[172,168,151]],
    silk:[[192,164,121],[146,113,126]],wool:[[164,148,129],[112,96,85]]}[dyeName];
  if(theme)for(let i=0;i<dyes.length;i++)dyes[i]=theme[i%2];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,i=(y*n+x)*4;
    const warp=Math.cos(tau*(u*96+.12*Math.sin(tau*v*3))),weft=Math.sin(tau*v*101);
    const h=(Math.imul(x+9,641)^Math.imul(y+37,227))&255;
    let dye=dyes[0],light=.976+.027*warp+.025*weft+.046*(h/255-.5);
    const edge=Math.min(u,1-u,v,1-v);
    if(!grade){
      const reed=u*60+.09*Math.sin(v*tau*2);
      light+=.095*Math.cos(reed*tau);
      if(v*14%1<.095 && reed%2<1)light*=.69;
      if(edge<.022)dye=dyes[1];
    }else if(grade===1){
      const row=v<.43?0:1,join=row?.65:.36,col=u<join?0:1;
      dye=dyes[2*row+col];
      if((Math.abs(u-join)<.007 && y%10<6)||(Math.abs(v-.43)<.005 && x%11<6))light*=1.44;
    }else{
      if(grade===2 && u*12%1<.13)dye=dyes[1];
      if(grade===3){
        // Slight variations of indigo survive the cloth's weave at a distance.
        // The running stitch follows the seams that compress the wadding.
        const along=u*3+v*2,back=u*3-v*2;
        const seam=Math.min(Math.abs(along-Math.round(along)),Math.abs(back-Math.round(back)));
        light+=.025*Math.sin(tau*(u+.43*v))+.012*Math.cos(tau*(3*u-2.6*v));
        if(seam<.039)light*=seam<.019 && (x+Math.floor(y/3))%9<6?1.54:.88;
      }
      if(edge<.033)dye=dyes[1];
    }
    if(dyeName==='wool'){
      // Two woven guard stripes fold with the entire envelope, including
      // the returned hem. Alternate twill diagonals form a chevron in each band.
      const band=Math.min(v,1-v),warpRow=Math.floor(u*36);
      if((band>.063&&band<.083)||(band>.098&&band<.141)){
        dye=band<.083?[196,176,144]:[120,102,88];
        light+=.10*Math.cos(tau*(u*72+(warpRow%2?1:-1)*v*116));
      }
    }
    if(motif && edge>.035 && edge<.145){
      const across=Math.min(u,1-u)<Math.min(v,1-v)?v:u;
      const t=across*11,p=t%1,h=(edge-.035)/.11;
      let thread;
      switch(motif){
        case 'ripples': thread=Math.abs(h-.46-.20*Math.cos(t*tau))<.085;break;
        case 'net':case 'lozenge': thread=Math.abs(Math.abs(2*p-1)-h)<.13 || (motif==='net'&&Math.abs(h-.1)<.06);break;
        case 'basket':case 'check': thread=(Math.floor(t*2)+Math.floor(h*(motif==='basket'?4:2)))%2===0;break;
        case 'sun':case 'snow': thread=Math.hypot(p-.5,(h-.5)*.8)<.25 || (motif==='snow' && Math.abs(h-.5)<.055);break;
        case 'petal': thread=Math.abs(Math.abs(p-.5)*2-Math.sin(Math.PI*h)*.62)<.105;break;
        case 'scales': thread=Math.abs(h-(1-Math.abs(2*p-1)))<.12 || h<.095;break;
        case 'sheaves': thread=Math.abs(Math.abs(2*p-1)*.6-h%0.5)<.09;break;
      }
      if(thread)light*=grade===0?.75:.70;
    }
    for(let k=0;k<3;k++)bytes[i+k]=dye[k]*light;
    bytes[i+3]=255;
  }
  const map=new T.DataTexture(bytes,n,n,T.RGBAFormat);map.needsUpdate=true;map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;
  return materials[key]=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:dyeName==='silk'?.66:.97});
}
function textile(){
  const indices=[],uv=[],id=(i,j)=>j*(NX+1)+i;
  const seam=(a,b)=>indices.push(a,b,b+sheet,a,b+sheet,a+sheet);
  for(let side=0;side<2;side++)for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++)uv.push(i/NX,j/NZ);
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
    const a=id(i,j),b=a+1,c=a+NX+1,d=c+1;
    indices.push(a,b,c,b,d,c,a+sheet,c+sheet,b+sheet,b+sheet,c+sheet,d+sheet);
    if(i===0)seam(c,a);if(i===NX-1)seam(b,d);if(j===0)seam(a,b);if(j===NZ-1)seam(d,c);
  }
  const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(sheet*2*3),3));
  return g;
}
const pad=[.016,.011,.037,.082];
// The two pinches carry the hem; the centre of the free selvedge hangs
// below them. At rest the same length of fabric lies pleated at the feet.
export function coverEdge(m,open,chin){
  return T.MathUtils.lerp(m.foot-.42,chin,open);
}
export function drapeCover(g,grade,open,arch,bodyHeight,edge,grips){
  const m=g.userData.mattress??campMattress(),a=g.attributes.position,thickness=pad[grade];
  const hem=edge??coverEdge(m,open,.03),foot=m.foot-.025;
  for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){
    const u=i/NX,v=j/NZ,across=2*u-1,border=Math.min(u,1-u,v,1-v);
    let z=foot+v*(hem-foot)+.095*(1-across*across/.3481)*Math.exp(-across*across*4)*v*open;
    const [left,right]=matEdges(m,z);
    // Keep the loose corners clear of the pennant and door posts, just as
    // the bamboo slats below are scribed away at these points.
    const sewnHalf=m.width*.5-.028+open*.086;
    let x=m.x+across*sewnHalf;
    const borderBias=Math.abs(across)**3;
    x+=borderBias*(across<0?left-m.x+.5*m.width:right-m.x-.5*m.width);
    if(across<0){
      const notch=T.MathUtils.smoothstep(left-(m.x-m.width*.5),.065,.14);
      x+=borderBias*notch*Math.max(0,sewnHalf-m.width*.5+.008);
    }
    const fold=1-open,pleat=Math.sin(v*Math.PI*6+.18*Math.sin(u*tau));
    z+=.035*fold*Math.sin(tau*3*v)*Math.sin(Math.PI*v);
    const tuck=grade===3 ? Math.abs(Math.sin(Math.PI*(3*u+2*v))*Math.sin(Math.PI*(3*u-2*v))) :
      Math.pow(Math.sin(u*Math.PI*4)*Math.sin(v*Math.PI*4),2);
    const loft=(grade>1?thickness*(.36+.55*tuck):.006)*clamp(border*15);
    const base=.144+thickness+loft+fold*(.021+.022*pleat);
    const surface=bodyHeight?.(x,z)??0;
    let y=Math.max(base,surface+.008+thickness+loft);
    if(grips){
      const w=Math.pow(v,2.2);let hold=0;
      // Pinch in from the corners. The woven neighbours follow a short way
      // behind the hand; the bottom of the quilt stays on the bamboo mat.
      for(const [k,hand] of grips.entries()){
        const pin=(k?1:-1)*(1-16/NX);
        const share=w*Math.exp(-(((across-pin)/.33)**2))*hand.weight;
        hold=Math.max(hold,share);
        const nominal=m.x+pin*sewnHalf;
        x+=share*(hand.x-nominal);z+=share*(hand.z-hem);
        y+=share*(hand.y-y);
      }
      // The measured cushion is conservative at a wrist. Let the sewn
      // lip run under each palm, then rejoin the body envelope to either side.
      y=T.MathUtils.lerp(Math.max(y,(bodyHeight?.(x,z)??0)+.009),y,hold);
    }
    y+=arch*.045*Math.sin(Math.PI*v)*(1-Math.abs(across)*.6);
    const k=j*(NX+1)+i;
    a.setXYZ(k,x,y,z);a.setXYZ(k+sheet,x,y-thickness*(.60+.40*clamp(border*12)),z);
  }
  a.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
}
export function campCover(grade=0,moving=false,bed=false,dye='',motif=''){
  const mat=bed?.width?bed:campMattress(bed);
  if(!folded.has(mat))folded.set(mat,[]);
  const cache=folded.get(mat),g=moving?textile():cache[grade]??=textile();
  g.userData.mattress=mat;
  if(!g.boundingSphere)drapeCover(g,grade,0,0);
  const mesh=new T.Mesh(g,pigment(grade,dye,motif));
  mesh.name=BEDDING_NAMES[grade];mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
}
