import * as T from './vendor/three.module.min.js';
import {regionalKey,sampleRecipe} from './p5-cooking.js';

const pearlKey=regionalKey(sampleRecipe('ryugu.pearlCoat'));
let glaze;
export function hasDissolvedSugar(recipe){
  return recipe.stages.some(s=>s.techniqueId==='ryugu.pearlCoat') && regionalKey(recipe)===pearlKey;
}
export function sugarGlaze(base){
  // The dissolved coat is continuous and smooth. Its own specular lobe moves
  // with the light; the translucent kuzu body and its pale heart show through.
  if(!glaze)glaze=new T.MeshPhysicalMaterial({
    name:'潮葛に溶けた薄い真珠糖',map:base.map,vertexColors:true,side:T.DoubleSide,
    transparent:true,opacity:.56,depthWrite:false,roughness:.20,
    ior:1.43,clearcoat:1,clearcoatRoughness:.115,sheen:.20,sheenRoughness:.29,
    sheenColor:new T.Color('#d6e7e4'),specularIntensity:.95
  });
  return glaze;
}
