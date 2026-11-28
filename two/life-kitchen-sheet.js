import { BASIC_RECIPE, normalizeRecipe, STARTER_RECIPES } from './living-craft.js';
import { composeRecipe, sampleRecipe, TECHNIQUES, techniqueIds } from './p5-cooking.js';
import { learned, localVisible } from './p5-lessons.js';
import { REGIONAL } from './p5-catalog.js';

const blossom={...BASIC_RECIPE,shape:'flat',fillings:[{id:'sakura',amount:4,placement:'top'}]};
export function kitchenPresets(world,here){
  const recipes=[
    {id:'blossom',name:'桜をのせた平餅',group:'いつもの手本',draft:blossom},
    {id:'plain',name:'白い丸餅',group:'いつもの手本',draft:BASIC_RECIPE},
    ...STARTER_RECIPES.map(r=>({id:r.regionId,name:r.name,group:'三つの郷土餅',draft:r.draft}))
  ];
  for(const t of Object.values(TECHNIQUES)){
    if(localVisible(world,t.region,here)&&learned(world,t.region,t.rank,'food')){
      recipes.push({id:t.id,name:t.name,group:REGIONAL[t.region].name,draft:sampleRecipe(t.id)});
    }
  }
  return recipes;
}
export function kitchenSheet(recipe){
  const r=structuredClone(recipe),regional=Boolean(r.stages);
  return {regional,base:r.base,shape:r.shape,fillings:r.fillings,ids:techniqueIds(r),
    seasonings:regional?r.seasonings:r.seasoning==='none'?[]:[{id:r.seasoning,amount:r.seasoningAmount,stage:'finish'}],
    method:r.method??r.technique??'none',finish:(regional?r.basicFinish:r.finish)??'steam'};
}
export function kitchenRecipe(sheet){
  const {base,shape,ids,fillings,seasonings,finish,method}=sheet;
  // Recipes loaded from either book retain their original score and save format.
  // New regional ingredients or instructions promote an ordinary dough to V2.
  if(!sheet.regional&&!ids.length&&seasonings.length<=1&&seasonings.every(s=>s.stage==='finish')&&!fillings.some(f=>f.layer)){
    const legacy=normalizeRecipe({base,shape,fillings,finish,technique:method,seasoning:seasonings[0]?.id??'none',seasoningAmount:seasonings[0]?.amount??0});
    if(legacy)return legacy;
  }
  return composeRecipe({base,shape,baseGrams:100,fillings,seasonings,method,basicFinish:finish},ids);
}
export function kitchenOperations(r){
  if(r.stages)return r.stages.map(s=>s.params.grain==='half'?'半搗きにする':s.operation);
  return ['steam', r.technique==='half'?'半搗きにする':'pound', ...new Set(r.fillings.map(f=>({mixed:'mix',inside:'wrap',top:'具をのせる'}[f.placement]))),
    'shape',...(r.finish==='grill'?['grill']:[]),...(r.technique==='wrap'?['笹で包む']:[]),'plate'];
}
