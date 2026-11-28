import { REGIONAL } from './p5-catalog.js';
import { learned, localVisible } from './p5-lessons.js';
import { P5_RESOURCES, localOrigin } from './p5-resources.js';
import { pocketFor } from './p5-ledger.js';
import { FOODS, PACKAGING, PATTERNS, PLACEMENT_NAMES, PROCESS_ONLY, SEASONINGS, SHAPE_NAMES, TRADITION_RANKS } from './p5-cooking-patterns.js';
export { OPERATION_NAMES, SHAPE_NAMES, PLACEMENT_NAMES, FOODS, SEASONINGS, PROCESS_ONLY } from './p5-cooking-patterns.js';
export const TECHNIQUES=Object.fromEntries(Object.values(REGIONAL).flatMap(region=>region.tiers.map(({rank,food})=>[food.id,{...food,rank,region:region.id}])));
const owns=(obj,k)=>Object.hasOwn(obj,k);
const bounded=(n,low,high)=>Number.isSafeInteger(n)&&n>=low&&n<=high;
const sorted=(a,b)=>a.id.localeCompare(b.id,'en')||String(a.placement??a.stage).localeCompare(String(b.placement??b.stage),'en')||(a.layer??0)-(b.layer??0);
export const techniqueIds=draft=>[...new Set((draft?.stages??[]).map(s=>s?.techniqueId).filter(Boolean))];

function buildStages(base,fillings,seasonings,ids,method,finish) {
  const stage=(operation,ingredientRefs,techniqueId,materials)=>({operation,...(techniqueId?{techniqueId}:{}),ingredientRefs:[...new Set(ingredientRefs)].sort(),params:materials?{materials}:{}});
  const work=base==='tideKuzu'?[]:[stage('steam',[base]),stage('pound',[base])];
  const raw=fillings.filter(f=>['azuki','marketSoy','lotusSeed','whiteBean','chestnut','autumnMushroom','millet','dawnRed','lotusRoot'].includes(f.id));
  if(raw.length)work.push(stage('boil',raw.map(f=>f.id)));
  const mixed=fillings.filter(f=>f.placement==='mixed').map(f=>f.id);
  if(mixed.length&&base!=='tideKuzu')work.push(stage('mix',mixed));
  for(const id of ids){
    const pattern=PATTERNS[id];
    const refs=[base,...fillings.map(f=>f.id),...seasonings.map(s=>s.id)];
    const supplies=Object.keys(pattern.processing);
    pattern.operations.forEach((op,i)=>work.push(stage(op,i===0?[...refs,...supplies]:refs,id,i===0&&supplies.length?{...pattern.processing}:null)));
  }
  if(!ids.length)work.push(stage('shape',[base]));
  if(method==='half' && work[1]?.operation==='pound')work[1].params.grain='half';
  if(finish==='grill' && !work.some(s=>s.operation==='grill'))work.push(stage('grill',[base]));
  if(method==='wrap')work.push(stage('wrap',['bambooLeaf'],undefined,{bambooLeaf:8}));
  work.push(stage('plate',[base]));
  return work;
}
export function composeRecipe(source,ids=techniqueIds(source)){
  if(!Array.isArray(ids)||ids.length>2||new Set(ids).size!==ids.length||ids.some(id=>!owns(PATTERNS,id)))return null;
  const {base,shape,method='none',basicFinish:finish='steam'}=source;
  if(!['none','half','wrap'].includes(method)||!['steam','grill'].includes(finish))return null;
  if(!['rice','brownRice','tideKuzu'].includes(base)||!owns(SHAPE_NAMES,shape)||source.baseGrams!==100||
      !Array.isArray(source.fillings)||source.fillings.length>3||!Array.isArray(source.seasonings)||source.seasonings.length>2)return null;
  const fillings=[],seasonings=[];
  for(const f of source.fillings){
    if(!f||!owns(FOODS,f.id)||PROCESS_ONLY.has(f.id)||['rice','brownRice','tideKuzu','sugar','salt'].includes(f.id)||
      !owns(PLACEMENT_NAMES,f.placement)||!bounded(f.amount,1,40)||PACKAGING.has(f.id)&&f.placement!=='outer'||
      f.layer!=null&&!bounded(f.layer,1,3))return null;
    const same=fillings.find(x=>x.id===f.id&&x.placement===f.placement&&x.layer===f.layer);
    if(same){same.amount+=f.amount;if(same.amount>40)return null;}
    else fillings.push({id:f.id,amount:f.amount,placement:f.placement,...(f.layer?{layer:f.layer}:{})});
  }
  for(const s of source.seasonings){
    if(!s||!SEASONINGS.has(s.id)||!bounded(s.amount,1,10)||!['mix','finish','inside'].includes(s.stage))return null;
    const matched=seasonings.filter(x=>x.id===s.id);
    if(matched.reduce((q,x)=>q+x.amount,s.amount)>10)return null;
    const same=matched.find(x=>x.stage===s.stage);
    if(same)same.amount+=s.amount;else seasonings.push({id:s.id,amount:s.amount,stage:s.stage});
  }
  fillings.sort(sorted);seasonings.sort(sorted);
  return {version:2,base,baseGrams:100,fillings,seasonings,shape,
    ...(method==='none'?{}:{method}),...(finish==='steam'?{}:{basicFinish:finish}),stages:buildStages(base,fillings,seasonings,ids,method,finish)};
}
export function normalizeV2(source){
  if(source?.version!==undefined&&source.version!==2||!Array.isArray(source?.stages)||!source.stages.length||source.stages.length>32)return null;
  const result=composeRecipe(source,techniqueIds(source));
  if(!result||result.stages.length!==source.stages.length)return null;
  for(const [i,s] of result.stages.entries()){
    const actual=source.stages[i];
    if(!actual||actual.operation!==s.operation||actual.techniqueId!==s.techniqueId||
      !Array.isArray(actual.ingredientRefs)||actual.ingredientRefs.length!==s.ingredientRefs.length||
      !s.ingredientRefs.every((id,j)=>actual.ingredientRefs[j]===id)||JSON.stringify(actual.params)!==JSON.stringify(s.params))return null;
  }
  return result;
}
export function sampleRecipe(id){
  if(!owns(PATTERNS,id))return null;
  return composeRecipe({...PATTERNS[id],baseGrams:100},[id]);
}
export function requirementsV2(r){
  const amounts={[r.base]:r.baseGrams};
  for(const {id,amount} of [...r.fillings,...r.seasonings])amounts[id]=(amounts[id]??0)+amount;
  for(const stage of r.stages)for(const [id,n] of Object.entries(stage.params.materials??{}))
    amounts[id]=(amounts[id]??0)+n;
  return amounts;
}
const keyV2=r=>'2/'+JSON.stringify([r.base,r.fillings.map(f=>[f.id,f.placement,f.amount,f.layer??0]),r.seasonings.map(s=>[s.id,s.stage,s.amount]),r.shape,techniqueIds(r),...(r.method||r.basicFinish?[r.method??'none',r.basicFinish??'steam']:[])]);
const aliases={
  'river.blossomHalf':'1/rice/azuki.inside.20/sakura.top.4/sugar/5/steam/flat/half',
  'terraces.earFlower':'1/rice/azuki.inside.20/sugar/5/steam/round/half',
  'terraces.grainHalf':'1/rice/none/0/steam/round/half','terraces.brownHalf':'1/brownRice/none/0/steam/round/half',
  'river.blossomTop':'1/rice/sakura.top.4/none/0/steam/flat/none',
};
const aliasKeys=new Map(Object.entries(aliases).map(([id,key])=>[keyV2(sampleRecipe(id)),key]));
export function regionalKey(r){
  const key=keyV2(r);
  if(aliasKeys.has(key))return aliasKeys.get(key);
  if(!techniqueIds(r).length&&r.base!=='tideKuzu'&&['round','flat','square','flower'].includes(r.shape)&&
     r.fillings.every(f=>['azuki','soy','sakura','herb','sesame'].includes(f.id)&&['mixed','inside','top'].includes(f.placement)&&!f.layer)&&
     r.seasonings.length<=1&&r.seasonings.every(s=>['sugar','salt'].includes(s.id)&&s.stage==='finish')){
    const s=r.seasonings[0];
    return ['1',r.base,...r.fillings.map(f=>[f.id,f.placement,f.amount].join('.')),s?.id??'none',s?.amount??0,r.basicFinish??'steam',r.shape,r.method??'none'].join('/');
  }
  return key;
}
const traditions=new Map(Object.entries(TRADITION_RANKS).map(([regionId,rank])=>{
  const region=REGIONAL[regionId], r=sampleRecipe(region.tiers[rank-1].food.id);
  return [regionalKey(r),{regionId,name:region.traditional,number:region.number}];
}));
export const regionalTradition=r=>traditions.get(regionalKey(r));
export function recipeOrigins(r){
  if(!Array.isArray(r?.stages))return [];
  return [...new Set([...techniqueIds(r).map(id=>TECHNIQUES[id]?.region).filter(id=>REGIONAL[id]?.secret),
    ...[r.base,...r.fillings.map(f=>f.id),...r.seasonings.map(s=>s.id)].map(localOrigin).filter(Boolean)])].sort();
}
export const regionalRecipeVisible=(world,draft,here)=>recipeOrigins(draft).every(region=>localVisible(world,region,here));
export function regionalAttributes(r){
  const vector=FOODS[r.base][1].map(v=>v*100);
  let weight=100;
  for(const f of r.fillings){
    if(PACKAGING.has(f.id))continue;
    weight+=f.amount;FOODS[f.id][1].forEach((v,i)=>vector[i]+=v*f.amount);
  }
  const [sweet,salty,savory,aroma]=vector.map(v=>v/weight);
  const a={sweet,salty,savory,aroma,chewy:r.base==='tideKuzu'?68:r.base==='brownRice'?77:85,bite:r.base==='brownRice'?33:25,
    keeping:38,travel:66+(r.shape==='flat'?9:r.shape==='flower'?-16:0),beauty:30+(r.shape==='flower'?24:0)+r.fillings.filter(f=>f.placement==='top').length*14,
    fullness:32+(weight-100)*.39+(r.base==='brownRice'?6:0)};
  for(const {id,amount} of r.seasonings){
    if(id==='sugar'||id==='ryuguPearlSugar')a.sweet+=5*amount;
    else if(id==='salt')a.salty+=7*amount;
    else FOODS[id][1].forEach((v,i)=>a[['sweet','salty','savory','aroma'][i]]+=v*amount*.035);
  }
  const ops=new Set(r.stages.map(s=>s.operation));
  const deltas={steam:{aroma:5},shape:{beauty:8},wrap:{travel:8,aroma:5},puree:{bite:-4,aroma:5},
    coat:{aroma:3,beauty:4},grill:{aroma:20,chewy:-15,bite:18,keeping:10},blanch:{aroma:3},simmer:{savory:8,travel:-10,chewy:5},
    fry:{aroma:20,bite:20,keeping:5},dry:{keeping:35,chewy:-30,travel:15},shave:{travel:5,savory:4},cool:{bite:6,beauty:8}};
  for(const op of ops){
    if(op==='steam'&&ops.has('grill')||op==='dry'&&ops.has('soak'))continue;
    for(const [k,v] of Object.entries(deltas[op]??{}))a[k]+=v;
  }
  if(r.method==='half'||techniqueIds(r).some(id=>['river.blossomHalf','terraces.grainHalf','terraces.brownHalf','terraces.azukiWrap','terraces.earFlower','moon.milletShape'].includes(id))){a.chewy-=18;a.bite+=22;}
  if(ops.has('stack')||ops.has('twist')){a.beauty+=8;a.travel-=5;}
  return Object.fromEntries(Object.entries(a).map(([k,v])=>[k,Math.max(0,Math.min(100,Math.round(v)))]));
}
export function incompatibilityV2(r){
  const ids=techniqueIds(r), ops=r.stages.map(s=>s.operation);
  if(r.method==='wrap'&&r.fillings.some(f=>['top','outer'].includes(f.placement)))return '笹で包むときは、外側の具を外すか、中に包んでください。';
  if(r.base==='tideKuzu'&&(r.method||r.basicFinish))return '葛は冷やして固めます。基本の作り方を「なめらかに仕立てる」、仕上げを「そのまま盛る」に戻してください。';
  if(r.basicFinish==='grill'&&ops.some(op=>['simmer','fry'].includes(op)))return '揚げ餅や煮込み餅は、そのまま盛り付けます。炭火焼きを外してください。';
  if(r.shape==='pouch'&&!ids.some(id=>['inari.tofuPouch','inari.sweetPouch'].includes(id)))return '巾着の形は、習った袋詰めと結びの技法を選んで作れます。';
  if(r.shape==='twist'&&!ops.includes('twist'))return 'ねじり餅には二本の生地をねじる技法が必要です。';
  if(ids.some(id=>id==='inari.tofuPouch'||id==='inari.sweetPouch')&&r.shape!=='pouch')return '油揚げの袋を結ぶには、餅の形を巾着にしてください。';
  if((r.base==='tideKuzu')!==ids.some(id=>id.startsWith('ryugu.'))||r.base==='tideKuzu'&&ids.some(id=>!id.startsWith('ryugu.')))
    return '潮葛は専用の加熱鍋と冷やし台で仕立てます。';
  if(ops.includes('fry')&&ops.includes('simmer'))return '揚げる仕上げと煮込む仕上げは別の仕込みで試してください。';
  for(const id of ids){
    const pattern=PATTERNS[id];
    for(const f of pattern.fillings.filter(f=>f.placement==='outer'||f.id==='dawnRed'&&f.layer)){
      if(!r.fillings.some(s=>s.id===f.id&&s.placement===f.placement))return TECHNIQUES[id].name+'には'+P5_RESOURCES[f.id].name+'を'+PLACEMENT_NAMES[f.placement]+'工程が必要です。';
    }
  }
  if(r.shape==='flat'&&r.fillings.filter(f=>f.placement==='inside').reduce((sum,f)=>sum+f.amount,0)>25)return '平餅の中に包める具は合わせて25 gまでです。';
  if(ops.includes('soak')&&ops.includes('dry')&&ops.indexOf('dry')>ops.indexOf('soak'))return '寒風で干してから水で戻し、蒸してください。';
  return '';
}
export function quoteRegional(world,amounts,commit=false){
  let cost=0;
  const changes=[];
  for(const [id,n] of Object.entries(amounts)){
    const [bag,paid]=pocketFor(world,id),available=bag?.[id]??0,resource=P5_RESOURCES[id];
    if(!resource||!bounded(n,1,20000)||n>available)return {ok:false,reason:resource?resource.name+'があと'+Math.max(0,n-available)+resource.unit+'必要です。':'材料を確認してください。'};
    const deduction=Math.floor((paid?.[id]??0)*n/available);
    cost+=deduction;changes.push({id,n,bag,paid,deduction});
  }
  if(commit)for(const {id,n,bag,paid,deduction} of changes){bag[id]-=n;paid[id]=(paid[id]??0)-deduction;}
  return {ok:true,cost};
}
export function regionRecipeText(r){
  const names=techniqueIds(r).map(id=>TECHNIQUES[id].name);
  const parts=r.fillings.map(f=>P5_RESOURCES[f.id].name+'を'+PLACEMENT_NAMES[f.placement]);
  const finish=r.seasonings.map(f=>P5_RESOURCES[f.id].name+f.amount+'g');
  const name=names.length?names.join('・'):(parts.length?P5_RESOURCES[r.fillings[0].id].name+'の':'白い')+SHAPE_NAMES[r.shape];
  return {name,description:P5_RESOURCES[r.base].name+'の'+SHAPE_NAMES[r.shape]+'。'+(parts.length?parts.join('、')+'。':'')+(finish.length?finish.join('と')+'で味を調える。':'')};
}
export function evaluateV2(world,r,site){
  const regionId=typeof site==='string'?site:site?.region;
  const ids=techniqueIds(r),requirements=requirementsV2(r),text=regionRecipeText(r),tradition=regionalTradition(r),quote=quoteRegional(world,requirements);
  let reason='';
  if(!regionalRecipeVisible(world,r,regionId))return {ok:false,reason:'この場所では、その配合を使えません。'};
  reason=incompatibilityV2(r);
  const missing=ids.map(id=>TECHNIQUES[id]).find(t=>!learned(world,t.region,t.rank,'food'));
  if(!reason&&missing)reason=REGIONAL[missing.region].name+'の第'+missing.rank+'段の餅の手ほどきで覚えられます。';
  const caps=new Set(site?.capabilities??[]);
  const needs=[...(r.base==='tideKuzu'?['cool']:['steam','pound','shape']),...ids.map(id=>TECHNIQUES[id].capability)];
  for(const cap of ['grill','fry','simmer','dry','cool']){
    if(r.stages.some(s=>s.operation===cap))needs.push(cap);
  }
  if(!reason&&site?.id?.endsWith('-mortar')&&r.stages.some(s=>s.techniqueId&&['boil','blanch','puree','shave','soak','dry','simmer','fry','cool'].includes(s.operation)))
    reason='この共同臼には専用の仕上げ台がありません。'+REGIONAL[TECHNIQUES[ids[0]].region].name+'の職人の工房を訪ねてください。';
  const lack=needs.find(k=>!caps.has(k));
  if(!reason&&lack)reason=site?.capabilities?'ここには'+({steam:'蒸籠',pound:'臼と杵',shape:'成形台',puree:'すり鉢',grill:'焼き台',wrap:'包み台',cool:'冷やし台',simmer:'煮込み鍋',fry:'揚げ鍋',dry:'干し棚',blanch:'下茹で鍋',coat:'仕上げ鉢',soak:'戻し桶',shave:'削り台'}[lack]??'必要な設備')+'がありません。'+(ids.length?REGIONAL[TECHNIQUES[ids[0]].region].name+'の公共工房で試せます。':'公共工房で試せます。'):'公共工房か自宅の台所で作れます。';
  if(!reason)reason=quote.reason??'';
  return {ok:!reason,reason,recipe:r,requirements,quantity:4,key:regionalKey(r),attributes:regionalAttributes(r),traditionalRegion:tradition?.regionId??null,
    name:tradition?.name??text.name,description:text.description,cost:quote.cost??0};
}
// The measured legacy score uses these controls for its shared steam/pound section.
export function performanceRecipe(r){
  if(!r?.stages)return r;
  const ids=techniqueIds(r),ops=r.stages.map(s=>s.operation);
  return {...r,seasoning:r.seasonings[0]?.id??'none',seasoningAmount:r.seasonings[0]?.amount??0,
    finish:ops.includes('grill')?'grill':'steam',technique:r.method??(ids.some(id=>['river.blossomHalf','terraces.grainHalf','terraces.brownHalf','terraces.azukiWrap','terraces.earFlower'].includes(id))?'half':'none')};
}
