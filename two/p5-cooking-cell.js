import * as T from './vendor/three.module.min.js';
import { InkForm } from './ryugu-ink.js';
import { finishingFixture } from './p5-cookware-fixtures.js';
import { cookwareFinish, cookwareTiles, suribachi } from './p5-cookware-pottery.js';
import { benchPoint, BENCH_YAW, MARKET_GRILL_TOP, MARKET_GRILL_X, MARKET_GRILL_Z } from './living-layout.js';

export const cellOperations=new Set(['simmer','fry','dry','soak','cool','heat','boil','blanch','puree','shave','steam','pour']);
export const cellHeight=op=>op==='dry'?.118:op==='shave'?.057:.124;
const models=new Map();
let material,waterGeometry,waterMaterial;
function clearTubWater(){
  if(!waterGeometry){
    // An upturned meniscus and two shallow ripples pick up light from the rim.
    const profile=[[0,.116],[.026,.116],[.048,.1162],[.066,.1169],[.071,.1162],
      [.095,.116],[.104,.1166],[.109,.116],[.128,.116],[.132,.1165],[.134,.118]];
    waterGeometry=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),64);
    waterGeometry.scale(1,1,.94);waterGeometry.userData.sharedCooking=true;
    waterMaterial=new T.MeshPhongMaterial({color:0x769e9f,specular:0xbad6ce,shininess:88,
      transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide});
  }
  const surface=new T.Mesh(waterGeometry,waterMaterial);
  surface.name='木目が透ける水面';return surface;
}
export function cookingCell(op){
  if(!cellOperations.has(op))return null;
  if(!models.has(op)){
    const f=new InkForm(cookwareTiles,4,2);
    if(op==='puree')suribachi(f);
    else finishingFixture(f,op);
    models.set(op,f.geometry());
    if(!material)material=cookwareFinish();
  }
  const obj=new T.Mesh(models.get(op),material);obj.castShadow=obj.receiveShadow=true;
  obj.geometry.userData.sharedCooking=true;
  if(['cool','soak','pour'].includes(op))obj.add(clearTubWater());
  obj.position.fromArray(benchPoint([MARKET_GRILL_X,MARKET_GRILL_TOP,MARKET_GRILL_Z]));
  obj.rotation.y=BENCH_YAW;obj.name='仕上げの道具';return obj;
}
