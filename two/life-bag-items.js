import { P5_RESOURCES, localOrigin } from './p5-resources.js';
import { localVisible } from './p5-people.js';
import { PACKAGING } from './p5-cooking-patterns.js';
import { regionalRecipeVisible } from './p5-cooking.js';
import { REGIONAL } from './p5-catalog.js';
import { CROPS } from './p5-farming.js';
import { equipmentItem } from './p5-equipment.js';

export const bagCategories = {
  food:'食材', supplies:'包み材・調理用', timber:'建築資材', seed:'種', product:'完成品・設備', mochi:'作った餅', parcel:'預かり品'
};

// Short descriptions are written for the item itself. Holding a raw material
// does not imply having learned a particular region's recipe or building plan.
const studies = [
  ['rice','grain','#eee4bf','蒸して搗くと、白くよくのびる餅になります。餅づくりで生地に選べます。'],
  ['brownRice','grain','#c89c6b','ぬかを残したもち米。生地にすると、香ばしさと粒の食感を楽しめます。'],
  ['dawnRed','grain','#ad6963','赤みのある米粒。餅に混ぜると、生地に紅色の粒が散ります。'],
  ['azuki','beans','#a85f55','赤い皮の小さな豆。餅の中に包んだり、生地に混ぜたりできます。'],
  ['marketSoy','beans','#c5ad71','丸い黄大豆。餅に合わせると、豆の風味と歯ごたえが加わります。'],
  ['soy','beans','#c1965d','火で炒った香ばしい大豆。餅に混ぜるほか、上にのせて食感を足せます。'],
  ['whiteBean','beans','#e4d6ae','つやのある白い豆。白餡など、やさしい色合いの餅に使います。'],
  ['lotusSeed','beans','#d4c791','ほくほくした蓮の実。餅に合わせると、やわらかな甘みが加わります。'],
  ['sesame','grain','#544d46','小さな黒い胡麻。生地に混ぜたり、表面に散らしたりして香ばしく仕上げます。'],
  ['coastSesame','grain','#caba87','淡い色の胡麻。餅に加えると香ばしく、ぷちっとした食感になります。'],
  ['millet','grain','#d0aa62','小さな黄色い穀物。餅に混ぜると、粟の粒が生地に残ります。'],
  ['sakura','blossom','#d28e93','塩に漬けた桜の花。平餅にひとつのせると、桜の香りとほのかな塩味が移ります。'],
  ['herb','herb','#839464','香りの強い春の若葉。生地に練り込むと、緑のよもぎ餅になります。'],
  ['riverLeaf','leaf','#99836b','香りのある桜の葉。餅を包んで仕上げるときに使います。'],
  ['bambooLeaf','leaf','#72885c','細長い笹の葉。餅をひとつずつ包むと、青い香りが移ります。'],
  ['kyoshiso','herb','#9a647b','深い紫色の葉。餅に混ぜると、赤紫蘇の色と香りが生地に移ります。'],
  ['fuki','bud','#9ca071','下ごしらえを済ませた春のつぼみ。餅に加えて、ほろ苦い香りを楽しめます。'],
  ['autumnMushroom','mushroom','#a47f58','食用に選り分けたきのこ。餅に合わせると、秋らしい香りとうま味が加わります。'],
  ['chestnut','chestnut','#a77a4f','丸い栗の実。餅の中に包んだり、上にのせたりして秋の味に仕上げます。'],
  ['walnut','walnut','#af8a65','殻の中にこくのある実が詰まった胡桃。餅に合わせると歯ごたえが出ます。'],
  ['yuzu','citrus','#d3b457','皮が香る黄色い果実。餅に少し加えると、さわやかな香りが立ちます。'],
  ['peachFruit','peach','#de9e90','果汁をたっぷり含んだ桃。餅に合わせて、果実の甘みと香りを添えます。'],
  ['lotusRoot','lotus','#c9b78e','いくつもの穴が通った蓮根。餅に加えると歯ざわりが残ります。'],
  ['friedTofu','tofu','#c29a60','薄い豆腐を揚げたもの。袋を開いて餅を詰める、巾着仕立てに使います。'],
  ['kombu','kelp','#657050','厚みのある昆布。餅に合わせて、磯の風味を添えます。'],
  ['coastAosa','seaweed','#8a9664','やわらかな緑の海藻。餅に混ぜると、磯の香りが広がります。'],
  ['coastNori','sheet','#586252','薄く干した海苔。餅に合わせて、磯の香りと歯切れを添えます。'],
  ['ryuguAlgae','seaweed','#6d9990','青みを帯びた潮藻。餅に合わせると、海の風味が加わります。'],
  ['matcha','powder','#829664','茶の葉を細かくひいた粉。生地に加えて、茶の色と香りをつけます。'],
  ['terraceBran','powder','#c2a47a','米を精ぐときに取れるぬか。餅に加えて、米の香ばしさを添えます。'],
  ['kinako','powder','#d2b276','炒った大豆をひいた粉。餅にまぶすと、香ばしいきなこ餅になります。'],
  ['salt','crystal','#dad8c8','白い塩の粒。餅づくりで調味料に選び、少量を加えて味を調えます。'],
  ['sugar','powder','#e6d7b8','白い砂糖。餅づくりで調味料に選ぶと、生地や具に甘みを足せます。'],
  ['ryuguPearlSugar','pearls','#e9e3ce','真珠のように丸い食用の砂糖。餅づくりで甘みを足すのに使います。'],
  ['tideKuzu','root','#c7c5a3','餅の生地に使える潮葛。米の餅とは違う、透き通った涼やかな仕上がりです。'],
  ['marketMiso','paste','#a07250','大豆を発酵させた味噌。調味料に選ぶと、餅にこくと塩味が加わります。'],
  ['marketSoySauce','bottle','#79624c','大豆から作った醤油。餅づくりで調味料に選び、風味と塩味をつけます。'],
  ['vinegar','bottle','#bfb494','酸味のある酢。調味料に選び、餅の味をさっぱりと整えます。'],
  ['autumnHoney','jar','#bb904f','蜂が集めた濃い蜜。餅づくりで調味料に選び、甘みをつけます。'],
  ['peachNectar','jar','#ce9b7b','花から集めた香りのよい蜜。餅づくりで調味料に選べます。'],
  ['springWater','water','#92aca5','調理に使う澄んだ水。水で戻すなど、水が必要な技法で使います。'],
  ['snowIce','ice','#b8ced0','食用に切り出した氷。冷やして仕上げる技法で使います。'],
  ['fryOil','bottle','#c1a363','食用の油。餅を揚げる技法で使います。'],
  ['kanpyo','ribbon','#cdb582','干した夕顔の細い帯。餅の入った巾着の口を結ぶのに使います。'],
  ['bambooSkin','sheet','#b29a72','薄くはがした竹の皮。餅を包む技法で使います。'],
  ['wood','logs','#ba9567','伐った木をそろえた木材。野営地を建てたり、床や家具を作ったりする基本の材料です。'],
  ['bamboo','bamboo','#899968','節のある丈夫な竹。竹で組んだ建具や工芸品の材料になります。'],
  ['cedarWood cypressWood firWood mapleWood peachWood pineWood seaWood willowWood','logs','#b29472','樹種を選んで仕入れた木材。設計図の材料欄にこの名があるときに使います。'],
  ['autumnStone inariStone riverStone springStone stone terraceStone','stones','#97978b','建築用に集めた石。石を使う設備や工芸品の材料になります。'],
  ['templeStone','blocks','#aaa99c','柱の足もとに据えるための石。地域の設計図に合わせて使います。'],
  ['roofTile templeTile','tiles','#797e78','屋根に重ねて葺く、焼き締めた瓦。瓦屋根の設計図に使います。'],
  ['shellTile','shell','#d3c8b7','貝の殻を板に仕立てたもの。屋根など、貝の風合いを生かした建材に使います。'],
  ['roofBoard roofBark sugiBoard shipWood','boards','#bf9c74','木を薄く割ってそろえた板。板を使う建物や工芸品の材料になります。'],
  ['batting','cotton','#e3dac1','ふっくらとほぐした綿。布団など、やわらかな寝具の中に詰める材料です。'],
  ['beddingMat','mat','#b9aa78','草を編んだ敷物の材料。寝具や床まわりのしつらえに使います。'],
  ['ceramic','pot','#b29b7e','器や部品に使う焼き物の材料。台所や工芸品の設計図で使います。'],
  ['ceramicClay clay marketClay stoveClay','lumps','#b89376','こねて形を整えられる土。土を使った壁や設備、工芸品の材料です。'],
  ['charcoal','logs','#615e54','木を蒸し焼きにした炭。木炭を材料に指定する工芸品づくりに使います。'],
  ['cloth dawnHemp indigoCloth silkCloth woolCloth','cloth','#b0a38d','仕立てるための布。寝具や工芸品など、布を使う品の材料になります。'],
  ['coastSand lime','powder','#cfc1a1','粒の細かな建築資材。設計図の材料欄にこの名があるときに使います。'],
  ['hardware ironFitting','fitting','#86877a','木と木を留めるための金具。建具や工芸品に組み込みます。'],
  ['hempRope peachFiber seaCord','rope','#b3986c','繊維をより合わせた丈夫なひも。部材を結ぶときや、工芸品の材料に使います。'],
  ['mapleLeaf','maple','#c17f5f','赤く色づいた楓の葉。飾りや工芸品の材料になります。'],
  ['mulberryPaper paper','paper','#dfd9bc','繊維をすいて作った紙。建具や工芸品に使います。'],
  ['oilFinish redLacquer','jar','#a28561','木地の表面を仕上げる材料。工芸品や建材に塗って仕上げます。'],
  ['riceStraw roofThatch silverGrass','straw','#b4a173','刈り取ってそろえた草の束。屋根を葺くときや、工芸品の材料に使います。'],
  ['waterPipe','trough','#b29975','水を通すために木をくり抜いた樋。風呂や水場の設備に組み込みます。']
];
const variants = {
  indigoCloth:'#606d83',woolCloth:'#918377',silkCloth:'#cfadb1',dawnHemp:'#bba57c',cloth:'#c6bc9e',
  willowWood:'#aaa581',pineWood:'#b0855d',mapleWood:'#a5806c',peachWood:'#c79a7b',seaWood:'#9daaa0',cypressWood:'#c7a785',firWood:'#b29c80',
  redLacquer:'#b2604c',peachFiber:'#bb8386',seaCord:'#87a09a',riverStone:'#8a9391',autumnStone:'#a09487',
  stoveClay:'#a2775f',marketClay:'#a19582',templeTile:'#858784',silverGrass:'#b7ac90',roofBark:'#a18367'
};
export const bagStudies = Object.fromEntries(studies.flatMap(([ids,art,pigment,note])=>
  ids.split(' ').map(id=>[id,{art,pigment:variants[id]??pigment,note}])));

const cookingTools = new Set([...PACKAGING,'fryOil','kanpyo','springWater','snowIce']);
const parts = {floor:'床',post:'柱',beam:'梁',wall:'壁',roof:'屋根',fitting:'建具',rail:'手すり',step:'踏み段',
  furniture:'家具',bed:'寝台',linen:'敷布',pillow:'枕',cover:'掛け物',ornament:'飾り',work:'工芸品',bath:'風呂',kitchen:'台所',basin:'水場'};

export function bagEntries(world, here, parcels = []) {
  const rows = [];
  const canShow = region => !region || localVisible(world,region,here);
  function material(id,amount,group) {
    const resource=P5_RESOURCES[id], study=bagStudies[id];
    if (!study || !(amount>0) || !canShow(localOrigin(id))) return;
    rows.push({key:group+'/'+id,id,group,name:resource?.name??'木材',amount,unit:resource?.unit??'本',...study});
  }
  for (const [id,n] of Object.entries(world.inventory)) material(id,n,cookingTools.has(id)?'supplies':'food');
  material('wood',world.wood,'timber');
  for (const [id,n] of Object.entries(world.materials)) material(id,n,cookingTools.has(id)?'supplies':'timber');
  for (const [id,amount] of Object.entries(world.seeds)) {
    const crop=CROPS[id];
    if (!crop || !(amount>0) || !canShow(localOrigin(id))) continue;
    rows.push({key:'seed/'+id,id,group:'seed',name:crop.name+'の種',amount,unit:'袋',art:'seedbag',pigment:bagStudies[id].pigment,
      note:'一袋で一面に種をまけます。'+crop.regions.filter(canShow).map(r=>REGIONAL[r].name).join('、')+'の畑で水をやり、'+crop.name+'を育てます。'});
  }
  for (const [id,amount] of Object.entries(world.madeProducts)) {
    const def=equipmentItem(id);
    if (!def || !(amount>0) || !canShow(def.region)) continue;
    const host=def.parent&&equipmentItem(def.parent);
    rows.push({key:'product/'+id,id,group:'product',name:def.name,amount,unit:'点',blueprint:id,
      subtitle:REGIONAL[def.region].name+'・'+(host?.name??(parts[def.part]??'建材')),
      note:host?'「'+host.name+'」など、形の合う設備に取り付けます。'+def.job+'を受け持つ部品です。':
        '「建てる」で選び、野営地に配置できる'+(parts[def.part]??'完成品')+'です。完成品があれば、配置するときに同じ品を作る材料を節約できます。'});
  }
  const recipes=new Map(world.recipes.map(recipe=>[recipe.id,recipe]));
  const servings=new Map();
  for (const batch of world.batches) {
    const recipe=recipes.get(batch.recipeId);
    if (!recipe || !(batch.quantity>0) || !regionalRecipeVisible(world,recipe.draft,here)) continue;
    servings.set(recipe,(servings.get(recipe)??0)+batch.quantity);
  }
  for (const [recipe,amount] of servings) {
    const draft=recipe.draft;
    rows.push({key:'mochi/'+recipe.id,id:recipe.id,group:'mochi',name:recipe.name,amount,unit:'個',
      recipe:draft,note:recipe.description,
      use:'餅図鑑から一つ食べたり、そばにいる人に贈ったりできます。'});
  }
  for (const item of parcels) rows.push({key:'parcel/'+item.id,id:item.id,group:'parcel',name:item.name,amount:1,unit:'件',parcel:item,note:item.description});
  return rows;
}
