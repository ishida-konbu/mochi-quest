import * as T from './vendor/three.module.min.js';
import { brushWash } from './scroll-sculpt.js';

const variants=new Map();
const textureFiles={
  wash:new URL('./assets/world/p55-food-wash.webp',import.meta.url).href,
  rough:new URL('./assets/world/p55-food-rough.webp',import.meta.url).href,
  normal:new URL('./assets/world/p55-food-normal.webp',import.meta.url).href,
};
let maps;
function foodMaps(){
  if(maps)return maps;
  const loader=new T.TextureLoader();
  const load=part=>{
    const map=loader.load(textureFiles[part]);
    map.anisotropy=4;return map;
  };
  maps={map:load('wash'),roughnessMap:load('rough'),normalMap:load('normal')};
  maps.map.colorSpace=T.SRGBColorSpace;return maps;
}
// Pigments come from the food definitions. The encasing skins use a separate
// microrelief atlas registered to InkForm's original four-by-four UV layout.
export function regionalFoodFinish(base,key){
  if(variants.has(key))return variants.get(key);
  const layer=key!=='dough',maps=foodMaps();
  const material=brushWash(new T.MeshStandardMaterial({map:layer?maps.map:base.map,normalMap:maps.normalMap,
    roughnessMap:maps.roughnessMap,roughness:key==='syrup'?.51:key==='soy'?.72:1,
    normalScale:new T.Vector2(layer?.8:.32,layer?.8:.32),vertexColors:true,side:T.DoubleSide}),.08);
  variants.set(key,material);return material;
}
