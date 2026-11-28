import * as T from './vendor/three.module.min.js';
import { surface } from './ryugu-ink.js';

const tau=Math.PI*2,origin=[0,0,0],unit=[1,1,1];
export const cookwareTiles={iron:0,glaze:1,clay:2,wood:3,basket:4,water:5,edge:6,end:7};
const textureFiles={
  albedo:new URL('./assets/world/p55-cookware-albedo.webp',import.meta.url).href,
  normal:new URL('./assets/world/p55-cookware-normal.webp',import.meta.url).href,
  rm:new URL('./assets/world/p55-cookware-rm.webp',import.meta.url).href,
};
let finish;
export function cookwareFinish(){
  if(finish)return finish;
  const loader=new T.TextureLoader();
  const load=name=>{
    const texture=loader.load(textureFiles[name]);
    texture.anisotropy=4;
    return texture;
  };
  const map=load('albedo'),normalMap=load('normal'),rm=load('rm');
  map.colorSpace=T.SRGBColorSpace;
  finish=new T.MeshStandardMaterial({map,normalMap,roughnessMap:rm,metalnessMap:rm,roughness:1,metalness:1,
    normalScale:new T.Vector2(.72,.72),vertexColors:true,side:T.DoubleSide});
  return finish;
}
export function profile(f,points,color,tile,count=64,at=origin,scale=unit){
  const geo=new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),count);
  f.draw(geo,at,scale,color,origin,tile);geo.dispose();
}
export function panel(f,cols,rows,point,tint,tile,tex=(u,v)=>[u,v]){
  const xyz=[],uv=[],ix=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,k=xyz.length/3;
    xyz.push(...point(u,v));uv.push(...tex(u,v));
    if(i<cols&&j<rows)ix.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);
  }
  const g=surface(xyz,ix,uv);f.draw(g,origin,unit,tint,origin,tile);g.dispose();
}
// The foot is trimmed from the same body. Glaze stops at an irregular dipping
// line above the exposed foot. The inside is combed before the clay dries.
export function suribachi(f){
  profile(f,[[0,.008],[.049,.008],[.051,.002],[.061,.002],[.065,.006],[.064,.017],[.073,.022],
    [.091,.032],[.128,.066],[.169,.116],[.178,.140],[.177,.148],[.171,.153],
    [.166,.149],[.165,.140]],'#ba8968','clay',96);
  const flank=[[.070,.019],[.078,.024],[.092,.032],[.128,.065],[.169,.115],[.177,.135],[.179,.144],[.177,.149],[.174,.150]];
  for(let j=0;j<flank.length-1;j++){
    panel(f,96,2,(u,v)=>{
      const a=u*tau,r=T.MathUtils.lerp(flank[j][0],flank[j+1][0],v)+.0011;
      const h=T.MathUtils.lerp(flank[j][1],flank[j+1][1],v);
      const drip=(.0025*Math.sin(a*11)+.0016*Math.sin(a*19+.7))*(j===0?1-v:0);
      return [r*Math.cos(a),h+drip,r*Math.sin(a)];
    },j>4?'#86563b':j===0?'#68483c':'#965a3d','glaze',(u,v)=>[u,(j+v)/(flank.length-1)]);
  }
  // Five fans of kushi-me. Successive comb teeth sweep across the conical
  // working face and flatten near the throwing centre and the rolled lip.
  for(let sector=0;sector<5;sector++){
    panel(f,96,24,(u,v)=>{
      const a=(sector+u)*tau/5,rad=.012+.154*v;
      const theta=u*16+3.4*v*(1-v)+1.8*v;
      const notch=(.5+.5*Math.cos(theta*tau))**3;
      const fade=Math.min(1,v*6,(1-v)*14,u*32,(1-u)*32);
      const h=.024+.1165*v**1.46-.0031*fade*notch;
      return [rad*Math.cos(a),h,rad*Math.sin(a)];
    },sector%2?'#c19571':'#c69a78','clay',(u,v)=>[u,v]);
  }
  profile(f,[[.0121,.024],[0,.024]],'#c39976','clay');
}
