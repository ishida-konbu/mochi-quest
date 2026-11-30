import * as T from './vendor/three.module.min.js';

const {abs,cos,sin,PI}=Math;
const tau=PI*2;
let shade,litPaper;
export function processionLanternShade(){
  if(shade)return shade.clone();
  // Rib spacing follows the paper over the swelling belly between the lacquered collars.
  const profile=[];
  for(let i=0;i<=80;i++){
    const t=i/80;
    const r=.084+.082*Math.pow(sin(PI*t),.78)-.006*(.5+.5*cos(tau*10*t))**5;
    profile.push(new T.Vector2(r,-.483+.367*t));
  }
  const g=new T.LatheGeometry(profile,40);
  const width=256,height=128, data=new Uint8Array(width*height*4);
  let fiber=6701;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=(x+.5)/width,v=(y+.5)/height;
    const face=(u*2+.25)%1-.5;
    const dx=face*1.68,dy=v-.53;
    const distance=Math.hypot(dx,dy);
    const ring=abs(distance-.176)<.010 || abs(distance-.158)<.004;
    // Three rice grains sit inside a double brush circle.
    const grain=(cx,cy,angle)=>{
      const px=dx-cx,py=dy-cy;
      return ((px*cos(angle)-py*sin(angle))/.033)**2+((px*sin(angle)+py*cos(angle))/.066)**2<1;
    };
    const crest=ring||grain(0,.050,0)||grain(-.052,-.040,-.82)||grain(.052,-.040,.82);
    const frame=v<.035||v>.966||abs(v-.085)<.006||abs(v-.918)<.006;
    fiber=(Math.imul(fiber,1664525)+1013904223)>>>0;
    const pulp=(fiber>>>28)-7 + 2*sin(u*tau*72+2*sin(v*tau*2))
      - 19*(.5+.5*cos(v*tau*10))**9;
    const col=crest?[135,64,42]:frame?[127,84,54]:[237,215,167];
    data.set([col[0]+pulp,col[1]+pulp,col[2]+pulp,255],(y*width+x)*4);
  }
  const map=new T.DataTexture(data,width,height);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const paper=new T.MeshStandardMaterial({map,color:'#a6a99f',roughness:.94,emissiveIntensity:0});
  litPaper=paper.clone();
  litPaper.color.set('#ffe4ac');
  litPaper.emissive.set('#ffb665');
  litPaper.emissiveMap=map;
  litPaper.emissiveIntensity=1.48;
  shade=new T.Mesh(g,paper);shade.name='蛇腹の和紙と三つ米紋';
  return shade.clone();
}

export function setProcessionLanternLight(mesh,lit){
  mesh.material=lit?litPaper:shade.material;
}
