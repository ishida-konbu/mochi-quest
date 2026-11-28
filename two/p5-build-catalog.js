import {bedEnvelope} from './p5-bed-layout.js';
// Regional product IDs and metre dimensions are shared by the editor, receipts and scenery.
import {ornamentMount} from './p5-build-ornaments.js';
import {craftExample} from './p5-making-objects.js';
import {REGIONAL} from './p5-catalog.js';
import {roofCoverType,roofCoverSpec,roofMaterialReplacements} from './p55-roof-cover-types.js';

const species={river:'willowWood',snow:'firWood',coast:'pineWood',dawn:'pineWood',spring:'cypressWood',autumn:'mapleWood',kyo:'cypressWood',todaiji:'cypressWood',inari:'cypressWood',peach:'peachWood',ryugu:'seaWood',tsuruga:'shipWood'};
export const gardenBasinRadius=1.188;
const size={floor:[3.2,2.8],post:[.17,.17],beam:[3.2,.16],wall:[3.2,.13],roof:[3.7,3.3],fitting:[1.12,.12],furniture:[1.1,.58],bed:[1.82,2.27],linen:[1.75,2.13],pillow:[1.12,.35],cover:[1.73,1.56],ornament:[.56,.52],work:[.5,.4],rail:[3.2,.1],step:[1.15,.75],basin:[2.7,2.2]};
const bathSize=[[2.6,2.6],[3.2,3.2],[4.8,4.2],[6.4,5.6],[10,8]];
const cookSize=[[3.8,3.8],[4.3,4.3],[5.6,5],[6.8,6],[9.6,8.4]];
export const lotSizes=[[9,9],[12,11],[16,14],[22,19],[28,24]];
export const shindenWings=['寝殿','東西対屋','渡殿','釣殿・庭水盤','独立炊事棟','離れ湯殿'];
export const movableGoods=['furniture','bed','linen','pillow','cover','ornament','work'];
function finishMaterial(name,region,w){
  if(/朱|漆塗/.test(name))return 'redLacquer';
  if(/和紙|障子|襖|紙|行灯/.test(name))return 'mulberryPaper';
  if(/御簾|竹|簀/.test(name))return 'bamboo';
  if(/金具|鉄/.test(name))return 'hardware';
  if(/石/.test(name))return 'stone';
  if(/絹/.test(name))return 'silkCloth';
  if(/貝/.test(name))return 'shellTile';
  if(/藍/.test(name))return 'indigoCloth';
  if(/布/.test(name))return 'cloth';
  if(/縄/.test(name))return 'hempRope';
  return w;
}
function draftCraftMaterials(region,rank,w,p){
  const form=craftExample(region,rank).form;
  const cord=region==='ryugu'?'seaCord':region==='peach'?'peachFiber':'hempRope';
  if(['cord','knot','net'].includes(form))return [0,2,cord,2];
  if(['basket','vaseBasket','steamer','sticks'].includes(form))return [0,2,'bamboo',2,cord,1];
  if(form==='charcoal')return [0,2,'bamboo',2,'charcoal',1];
  if(['weave','blind','mat','bale','thatch'].includes(form))return [0,2,region==='shrine'||region==='kyo'?'bamboo':region==='moon'?'silverGrass':'riceStraw',2,cord,1];
  if(['screen','curtain','bag','blanket'].includes(form))return [form==='bag'||form==='blanket'?0:1,2,region==='snow'?'woolCloth':region==='kyo'?'silkCloth':region==='dawn'?'dawnHemp':'indigoCloth',2];
  if(['paper','lattice','lantern'].includes(form))return [1,2,'mulberryPaper',2];
  if(['shell','shellboard','shellbox'].includes(form))return [form==='shell'?0:1,2,'shellTile',2];
  if(['tile','finial'].includes(form))return [0,2,'templeTile',2];
  if(['glaze','dish','teaware'].includes(form))return [0,2,'ceramicClay',2];
  if(['metalboard','griddle','chest'].includes(form))return [form==='griddle'?0:1,2,'ironFitting',2];
  if(form==='plaster')return [1,2,rank===2?'clay':'lime',2];
  if(['stone','plinth'].includes(form))return [0,2,region==='spring'?'springStone':'templeStone',2];
  return [1,2,p===w?w:p,1];
}
function materials(region,rank,part,name,row){
  const w=species[region]??'cedarWood',p=finishMaterial(name,region,w);
  const tile=roofCoverSpec(roofCoverType(region,rank)).material;
  const wall=/漆喰|白壁|塗壁/.test(row.wall)?'lime':/土/.test(row.wall)?'clay':/竹/.test(row.wall)?'bamboo':/薄/.test(row.wall)?'silverGrass':/藁/.test(row.wall)?'riceStraw':/貝/.test(row.wall)?'shellTile':'wood';
  const cloth=/毛織/.test(name)?'woolCloth':/絹/.test(name)?'silkCloth':/麻/.test(name)?'dawnHemp':/藁|むしろ/.test(name)?'beddingMat':'cloth';
  const work=draftCraftMaterials(region,rank,w,p);
  const specs={
    floor:[3,0,w,1],post:[1,0,w,1],beam:[1,0,w,1],wall:[2,0,wall,2],roof:[3,4,tile,2],
    fitting:[1,2,p,2],furniture:[2,3,w,1,p,1],bed:[2,2,w,1],linen:[0,1,cloth==='cloth'?'beddingMat':cloth,2],
    pillow:[0,1,cloth,1,cloth==='beddingMat'?'beddingMat':'batting',1],cover:[0,2,cloth,2,cloth==='beddingMat'?'beddingMat':'batting',1],
    ornament:[1,2,p,1],work,bath:[6,8,'stone',2,'waterPipe',1,'stoveClay',1,w,2],
    kitchen:[5,6,'stoveClay',2,'stone',1,'ceramic',1,w,1],rail:[1,1,w,1],step:[1,1,'stone',1],basin:[0,2,'stone',3,'waterPipe',1],
  };
  const [wood,coin,...pairs]=specs[part],factor=[1,1.5,2,3,5][rank-1];
  const counts={wood};
  for(let i=0;i<pairs.length;i+=2)counts[pairs[i]]=(counts[pairs[i]]??0)+pairs[i+1];
  const result={};
  for(const [key,value] of Object.entries(counts))if(value)result[key]=Math.ceil(value*factor);
  if(coin)result.coins=coin*[1,2,4,8,15][rank-1];
  return result;
}
const catalog={};
for(const [region,guide] of Object.entries(REGIONAL))for(const tier of guide.tiers){
  const {rank,build:b}=tier, prefix='p5.'+region+'.r'+rank+'.';
  const [bed,...textile]=b.bedding.split('・');
  const fabric=textile.join('・')||'織布';
  const names={post:b.post,beam:b.post+'の梁',floor:b.floor,wall:b.wall,roof:b.roof,fitting:b.door,furniture:b.furniture,
    bed,linen:fabric+'の敷物',pillow:fabric+'の枕',cover:fabric+'の掛け物',ornament:b.decoration,bath:b.bath,kitchen:b.kitchen,
    rail:'木の高欄',step:'踏み段',basin:'庭水盤',work:craftExample(region,rank).name};
  for(const [part,label] of Object.entries(names)){
    const variants=['furniture','ornament','fitting'].includes(part)?label.replace(/（[^）]*）/g,'').split(/・|と(?=[^の]+$)/).filter(Boolean):[label];
    for(const [index,name] of variants.entries()){
      const id=prefix+part+(index?'.'+String.fromCharCode(97+index):'');
      const mount=part==='ornament'?ornamentMount(name):null;
      const [width,depth]=(part==='bed'?[bedEnvelope(rank).width+.12,bedEnvelope(rank).depth+.06]:mount==='garden'?[rank===2?.76:2.48,.39]:mount==='ridge'?[.34,.59]:mount==='eave'?[.26,.14]:size[part])??(part==='bath'?bathSize:cookSize)[rank-1],bom=materials(region,rank,part,name,b);
      const legacyBom=mount?{...bom}:undefined;
      if(mount==='ridge'||mount==='eave'){
        for(const key of Object.keys(bom))delete bom[key];
        bom.templeTile=Math.ceil((mount==='ridge'?2:1)*[1,1.5,2,3,5][rank-1]);
        bom.coins=2*[1,2,4,8,15][rank-1];
      }
      if(mount==='garden'){
        bom.redLacquer=Math.ceil([1,1.5,2,3,5][rank-1]);
        bom.stone=Math.ceil(2*[1,1.5,2,3,5][rank-1]);
      }
      let roof;
      if(part==='roof'){
        const coverType=roofCoverType(region,rank),material=roofCoverSpec(coverType).material;
        const former=roofMaterialReplacements[id];
        if(former){
          const {[material]:amount,...base}=bom;
          roof={coverType,formerRoofBom:{...base,[former]:amount}};
        }else roof={coverType};
      }
      catalog[id]={...roof,id,name,part,region,rank,prefix,width,depth,bom,legacyBom,mount,wood:bom.wood??0,coins:bom.coins??0};
    }
  }
  const special=region==='kyo' && rank===5;
  const [width,depth]=special?[40,36]:lotSizes[rank-1];
  for(const [stage,name] of [b.package,...(special?shindenWings:[])].entries()){
    const id=prefix+'package'+(stage?'.'+stage:'');
    catalog[id]={id,name:stage?'寝殿造・'+name:b.package,region,rank,prefix,stage,part:'package',width,depth,wood:0,coins:0,bom:{}};
  }
}
export const REGIONAL_MODULES=Object.freeze(catalog);
export const regionalPart=kind=>REGIONAL_MODULES[kind]?.part;
