import * as T from './vendor/three.module.min.js';
import { GOSHO_GATE, GOSHO_ROOF_GABLE, GOSHO_ROOF_HIP, GOSHO_ROOF_SHOULDER,
  goshoGateRoof, goshoRoofProfile } from './gosho-layout.js';

export function goshoSurface(){
  const points=[],uv=[],indices=[];
  function patch(cols,rows,position,normal,repeatU=1,repeatV=1){
    const first=points.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      points.push(...position(i/cols,j/rows));
      uv.push(i/cols*repeatU,j/rows*repeatV);
    }
    function triangle(a,b,c){
      const A=a*3,B=b*3,C=c*3;
      const u=points[B]-points[A],v=points[B+1]-points[A+1],w=points[B+2]-points[A+2];
      const x=points[C]-points[A],y=points[C+1]-points[A+1],z=points[C+2]-points[A+2];
      const facing=(v*z-w*y)*normal[0]+(w*x-u*z)*normal[1]+(u*y-v*x)*normal[2];
      if(facing>0)indices.push(a,b,c);
      if(facing<0)indices.push(a,c,b);
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=first+j*(cols+1)+i,b=a+cols+1;
      triangle(a,a+1,b);triangle(b,a+1,b+1);
    }
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  return {patch,finish};
}

export function shindenRoof(gabled){
  const mesh=goshoSurface(),shoulder=GOSHO_ROOF_SHOULDER;
  function patch(cols,rows,uv){
    mesh.patch(cols,rows,(s,t)=>{
      const [u,v,high]=uv(s,t);
      return [u*.5,high??goshoRoofProfile(u,v,gabled),v*.5];
    },[0,1,0],4,2.5);
  }
  for(const side of [-1,1]){
    for(const end of [false,true]) patch(16,8,(s,t)=>{
      const p=(gabled?shoulder:0)+(1-(gabled?shoulder:0))*t;
      const width=.42+.58*p,across=2*s-1;
      return end ? [side*width,across*p,goshoRoofProfile(width+.000002,across*p,false)] :
        [across*width,side*p];
    });
    if(gabled)patch(16,7,(s,t)=>[(2*s-1)*GOSHO_ROOF_GABLE,side*t*shoulder]);
  }
  return mesh.finish();
}

export function shindenGable(){
  const mesh=goshoSurface();
  mesh.patch(24,1,(s,t)=>{
    const v=(2*s-1)*GOSHO_ROOF_SHOULDER;
    const high=goshoRoofProfile(GOSHO_ROOF_GABLE,v)-GOSHO_ROOF_HIP;
    return [0,t*high,v*.5];
  },[1,0,0],1.5,1);
  return mesh.finish();
}

export function karahafuRoof(){
  const {roofWidth:w,roofDepth:d}=GOSHO_GATE,mesh=goshoSurface();
  mesh.patch(64,12,(s,t)=>{
    const u=(s-.5)*w,v=(t-.5)*d;
    return [u,goshoGateRoof(u,v),v];
  },[0,1,0],4.5,2.5);
  return mesh.finish();
}

export function karahafuGable(){
  const g=GOSHO_GATE,mesh=goshoSurface();
  mesh.patch(40,1,(s,t)=>{
    const u=(s-.5)*g.gableWidth, top=goshoGateRoof(u,g.gableV)-.31;
    return [u,g.gableBase+(top-g.gableBase)*t,0];
  },[0,0,1],1.4,1);
  return mesh.finish();
}

export function barkRoofMaterial(){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=288;
  const draw=canvas.getContext('2d');
  let seed=0x6a37aa74;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let j=0;j<36;j++){
    const y=j*8;
    for(let x=-40-random()*70;x<canvas.width;){
      const w=24+random()*91,v=Math.round(14*random());
      draw.fillStyle='rgb('+[91+v,73+v,60+v].join(',')+')';
      draw.fillRect(x,y,w,8);
      for(let i=0;i<15;i++){
        draw.fillStyle=i%3?'rgba(46,40,33,.38)':'rgba(217,183,147,.20)';
        draw.fillRect(x+w*random(),y+7*random(),2+random()*16,.64);
      }
      x+=w;
    }
    draw.fillStyle='rgba(44,39,34,.65)';draw.fillRect(0,y+7,384,.78);
    draw.fillStyle='rgba(221,180,137,.18)';draw.fillRect(0,y+1,384,.70);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}
