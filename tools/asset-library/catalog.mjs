// Development-only index. Existing game definitions and factories remain authoritative.
import { REGIONAL_MODULES } from '../../two/p5-build-catalog.js';
import { carpentryFinishes } from '../../two/kaede-hokora-mesh.js';
const families = [
  ['homestead','architecture','拠点の基本建築','two/homestead-carpentry.js','homesteadGeometry',['floor','posts','wall','roof','hut','chest','stand','fence']],
  ['kitchen-tools','prop','調理道具','two/cooking-prop-models.js','makeMallet',['makeLid','makeLidRest','makeBowl','makePaddle','makeBoard','makePrepDish']],
  ['forest','vegetation','樹木','two/forest-mesh.js','forestGeometry',['forestMaterial']],
  ['resident','character','既存住民','two/story-models.js','createStoryCharacter',['poseStoryCharacter']],
  ['mochi','character','主人公','two/mochi-model.js','makeRiceModel',['poseRice','loadRiceModel']],
  ['moss-stones','environment','苔岩','two/scanned-stone.js','setRiverStones',['two/assets/world/moss-stones.glb']],
  ['story-tool','prop','職人道具','two/story-models.js','createStoryTool',[]],
  ['porcelain','prop','器','two/craftwork.js','porcelain',[]]
];
export const baseModules=Object.freeze(['floor','posts','wall','roof','hut','chest','stand','fence']);
export const materialMaps=Object.freeze([
  {id:'carpentry-atlas',name:'木工・石材の共通アトラス',source:'two/homestead-pigment.js',symbol:'carpentryMaps',files:['kaede-hokora-grain.webp','kaede-hokora-normal.webp'],roles:['baseColor:sRGB','normal:linear']},
  {id:'cooking-materials',name:'工房と繊維の共通アトラス',source:'two/cooking-atlases.js',symbol:'cookingAtlas',files:['mochiyori-materials.webp'],roles:['baseColor:sRGB']},
  {id:'cooking-ingredients',name:'食材の共通アトラス',source:'two/cooking-atlases.js',symbol:'cookingAtlas',files:['mochiyori-ingredients.webp'],roles:['baseColor:sRGB']}
]);
const groupFor = part => ['furniture','bed','linen','pillow','cover','ornament','work','bath','kitchen','basin'].includes(part)?'prop':'architecture';
export function catalogue(){
  const modules=Object.values(REGIONAL_MODULES).map(d=>({id:d.id,name:d.name,category:groupFor(d.part),part:d.part,region:d.region,rank:d.rank,width:d.width,depth:d.depth,source:'two/p5-build-art.js',symbol:d.part==='package'?'planPreview':'regionalGeometry',kind:'regional'}));
  const finishes=carpentryFinishes.map((name,finishId)=>({id:'finish:'+name,name,category:'material',finishId,source:'two/homestead-pigment.js',symbol:'homesteadFinish',kind:'finish'}));
  const basic=baseModules.map(name=>({id:'homestead:'+name,name,category:'architecture',source:'two/homestead-carpentry.js',symbol:'homesteadGeometry',kind:'homestead'}));
  const maps=materialMaps.map(row=>({...row,id:'atlas:'+row.id,category:'material',kind:'atlas'}));
  const roots=families.map(([id,category,name,source,symbol,variants])=>({id:'family:'+id,category,name,source,symbol,variants,kind:'family'}));
  return [...modules,...finishes,...basic,...maps,...roots].sort((a,b)=>a.id.localeCompare(b.id,'en'));
}
export function search(rows,{id='',category='',region='',part='',query='',limit=10}={}){
  if(!Number.isInteger(limit)||limit<1||limit>50)throw Error('limit must be 1–50');
  const q=query.toLowerCase();
  return rows.filter(x=>(!id||x.id===id)&&(!category||x.category===category)&&(!region||x.region===region)&&(!part||x.part===part)&&(!q||[x.id,x.name,x.source,x.symbol,...(x.variants??[])].join(' ').toLowerCase().includes(q))).slice(0,limit);
}
