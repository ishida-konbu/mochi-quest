// Each card describes one taught technique. Quantities are per four portions.
// Stages share the same ingredient ledger. A reference to a filling in a later
// stage does not consume it again. Process supplies have their own entry.
export const OPERATION_NAMES = {
  steam:'蒸す', pound:'搗く', mix:'練り込む', boil:'火を通す', puree:'餡をする', roll:'薄く延ばす',
  wrap:'包む', shape:'形を整える', grill:'焼く', simmer:'煮込む', fry:'揚げて油を切る', dry:'干す',
  soak:'水で戻す', cool:'冷やし固める', shave:'薄く削る', coat:'まぶす', plate:'盛る',
  blanch:'下茹で', heat:'加熱して練る', tie:'口を結ぶ', twist:'二本をねじる', stack:'重ねる',
  score:'分け目を入れる', split:'生地を分ける', fold:'折りたたむ', pour:'型に流す'
};
export const SHAPE_NAMES={round:'丸餅',flat:'平餅',square:'角餅',flower:'花形餅',oblong:'長餅',oval:'小判餅',triangle:'三角餅',twist:'ねじり餅',pouch:'巾着'};
export const PLACEMENT_NAMES={mixed:'練り込む',inside:'中に包む',top:'上にのせる',bottom:'底に敷く',outer:'外に巻く',layer:'層に挟む'};
const herbs=['herb','fuki','kyoshiso','matcha','riverLeaf','bambooLeaf'];
const seeds=['sesame','coastSesame','kinako','lotusSeed','walnut','chestnut','millet','dawnRed','terraceBran'];
export const FOODS={
  rice:['#fff2db',[11,1,23,24]], brownRice:['#cba57e',[13,2,35,48]], tideKuzu:['#8bbcca',[8,10,15,20]],
  soy:['#c59659',[15,2,76,85]], azuki:['#974c4d',[39,1,62,43]], sugar:['#f3e3bc',[100,0,0,5]], salt:['#eee9d8',[0,100,0,0]],
  sakura:['#c9858e',[4,87,12,96]],herb:['#77964e',[3,1,14,98]],sesame:['#45443c',[12,1,64,90]],
  ...Object.fromEntries(['riverLeaf','bambooLeaf','fuki','kyoshiso','matcha','lotusRoot','autumnMushroom'].map((id,i)=>[id,[['#87614b','#81915a','#94a563','#91566d','#7d974c','#d5c49a','#927455'][i],[5,1,25,75]]])),
  ...Object.fromEntries(['whiteBean','marketSoy','friedTofu','kinako'].map((id,i)=>[id,[['#e9d9ab','#caaf82','#ad793d','#ba9159'][i],[35,1,50,45]]])),
  ...Object.fromEntries(['coastAosa','coastNori','kombu','ryuguAlgae'].map((id,i)=>[id,[['#798947','#363f32','#505336','#5b857c'][i],[3,40,85,75]]])),
  ...Object.fromEntries(['chestnut','walnut','lotusSeed'].map((id,i)=>[id,[['#bc9456','#946944','#d6c697'][i],[20,1,65,85]]])),
  ...Object.fromEntries(['yuzu','peachFruit','peachNectar','autumnHoney'].map((id,i)=>[id,[['#d5b04b','#d59b93','#e7b991','#cfa04b'][i],[65,1,15,85]]])),
  ...Object.fromEntries(['marketMiso','marketSoySauce','vinegar'].map((id,i)=>[id,[['#935837','#684331','#dccba4'][i],[10,70,85,80]]])),
  coastSesame:['#d8bc8c',[10,1,65,90]],millet:['#c9b06e',[12,1,42,52]],dawnRed:['#b35766',[13,2,35,48]],
  terraceBran:['#bb9970',[13,2,35,51]],ryuguPearlSugar:['#ebe1cb',[95,1,5,12]],kanpyo:['#d4b77b',[4,1,10,10]],
  springWater:['#9fb4ae',[0,0,0,0]],snowIce:['#cededd',[0,0,0,0]],fryOil:['#bd9a49',[0,0,0,0]]
};
export const FOOD_COLOR=Object.fromEntries(Object.entries(FOODS).map(([id,[color]])=>[id,color]));
export const foodClass=id=>herbs.includes(id)?'leaf':seeds.includes(id)?'seed':['coastNori','kombu','coastAosa','ryuguAlgae'].includes(id)?'seaweed':'food';
export const SEASONINGS=new Set(['sugar','salt','marketMiso','marketSoySauce','vinegar','peachNectar','autumnHoney','ryuguPearlSugar']);
export const PROCESS_ONLY=new Set(['bambooSkin','fryOil','kanpyo','springWater','snowIce']);
export const PACKAGING=new Set(['bambooLeaf','riverLeaf','bambooSkin']);
const recipes={};
function card(id,shape,operations,components='',base='rice'){
  const fillings=[], seasonings=[], processing={};
  for(const token of components.split(' ').filter(Boolean)){
    const [item,q,where,layer]=token.split(':'), amount=Number(q);
    if(where==='process')processing[item]=amount;
    else if(Object.hasOwn(PLACEMENT_NAMES,where))fillings.push({id:item,amount,placement:where,...(layer?{layer:Number(layer)}:{})});
    else seasonings.push({id:item,amount,stage:where||'finish'});
  }
  recipes[id]={id,base,shape,operations:operations.split(' '),fillings,seasonings,processing};
}
card('river.blossomTop','flat','shape coat','sakura:4:top');
card('river.leafWrap','round','wrap','riverLeaf:6:outer');
card('river.smoothAn','round','boil puree wrap','azuki:20:inside');
card('river.blossomHalf','flat','pound roll wrap coat','azuki:20:inside sakura:4:top sugar:5');
card('river.doubleLeaf','round','boil puree wrap fold','whiteBean:20:inside riverLeaf:6:outer');
card('shrine.herbKnead','round','mix','herb:10:mixed');
card('shrine.sasaTie','oblong','mix roll coat wrap tie','herb:10:mixed bambooLeaf:6:outer kinako:10:top salt:2 bambooSkin:1:process');
card('shrine.kinakoSalt','round','coat','kinako:10:top salt:2');
card('shrine.fukiMiso','round','blanch puree wrap','fuki:8:inside marketMiso:5:inside');
card('shrine.doubleSasa','oblong','mix wrap fold tie','herb:10:mixed bambooLeaf:12:outer bambooSkin:1:process');
card('market.roastBean','square','mix shape','soy:25:mixed');
card('market.misoGrill','flat','coat grill','marketMiso:5');
card('market.soyGlaze','flat','coat grill coat','marketSoySauce:5');
card('market.coarseBean','round','boil puree wrap','marketSoy:20:inside');
card('market.doubleGlaze','flat','mix coat grill','marketMiso:5:inside marketSoySauce:5');
card('terraces.grainHalf','round','pound shape');
card('terraces.azukiWrap','round','boil puree wrap','azuki:20:inside');
card('terraces.brownHalf','round','pound shape','','brownRice');
card('terraces.earFlower','round','pound wrap shape','azuki:20:inside sugar:5');
card('terraces.branRoast','flat','grill coat','terraceBran:8:top');
card('spring.reSteam','round','steam','springWater:10:process');
card('spring.walnutMiso','round','puree wrap','walnut:15:inside marketMiso:5:inside');
card('spring.yusteam','oval','puree wrap shape steam','walnut:15:inside marketMiso:5:inside sugar:5 springWater:10:process');
card('spring.mountainMiso','round','blanch mix','fuki:8:mixed marketMiso:5');
card('spring.doubleSteam','round','puree wrap steam','walnut:15:inside marketMiso:5:inside springWater:10:process');
card('coast.saltGrill','flat','coat grill','salt:2');
card('coast.noriWrap','flat','grill wrap','coastNori:6:outer salt:2');
card('coast.aosaKnead','round','mix steam','coastAosa:10:mixed');
card('coast.sesameSalt','flat','coat grill','coastSesame:12:top salt:2');
card('coast.doubleSeaweed','flat','mix wrap','coastNori:6:outer coastAosa:10:mixed');
card('snow.walnutSauce','round','puree coat','walnut:15:top');
card('snow.coldDry','square','dry');
card('snow.rehydrate','square','dry soak steam','springWater:10:process');
card('snow.freezeDry','square','dry soak steam coat','springWater:10:process walnut:15:top');
card('snow.snowFuki','round','blanch wrap','fuki:8:inside marketMiso:5');
card('autumn.chestnutKnead','round','boil mix','chestnut:20:mixed');
card('autumn.oneSide','flat','boil mix grill','chestnut:20:mixed');
card('autumn.mushroomSoy','round','blanch coat','autumnMushroom:15:top marketSoySauce:5');
card('autumn.chestnutHoney','round','boil puree wrap','chestnut:20:inside autumnHoney:5');
card('autumn.chestnutLayer','flat','boil split puree stack grill','chestnut:10:mixed chestnut:10:layer:1');
card('moon.milletMix','round','steam mix','millet:10:mixed');
card('moon.whiteAn','round','boil puree wrap','whiteBean:20:inside');
card('moon.milletShape','round','boil mix wrap shape','millet:10:mixed whiteBean:20:inside');
card('moon.honeyCoat','round','mix coat','millet:10:mixed autumnHoney:5');
card('moon.moonStack','round','boil split wrap stack','millet:10:mixed whiteBean:20:inside');
card('dawn.yuzuScent','round','shave coat','yuzu:4:top');
card('dawn.redDough','round','steam mix','dawnRed:10:mixed');
card('dawn.turnPound','round','pound fold');
card('dawn.redWhiteTwist','twist','split mix roll twist','dawnRed:10:mixed:1');
card('dawn.twoTone','twist','split mix roll twist coat','dawnRed:10:mixed:1 yuzu:4:top');
card('kyo.matchaKnead','round','mix','matcha:4:mixed');
card('kyo.whiteThin','round','boil puree roll wrap','whiteBean:20:inside');
card('kyo.flowerCut','flower','shape score','kyoshiso:4:mixed');
card('kyo.whiteGreenLayer','square','split mix roll stack','matcha:4:mixed:1 whiteBean:20:inside');
card('kyo.layer','square','split mix roll stack score','matcha:4:mixed:1 whiteBean:20:inside');
card('todaiji.blackSesame','round','mix','sesame:12:mixed');
card('todaiji.smallAzuki','round','boil mix wrap','sesame:12:mixed azuki:10:inside');
card('todaiji.lotusAn','round','blanch puree wrap','lotusSeed:20:inside');
card('todaiji.score','round','mix score','sesame:12:mixed');
card('todaiji.lotusScore','round','boil wrap score','sesame:12:mixed azuki:10:inside');
card('inari.whiteSesameAn','flat','puree roll wrap','coastSesame:15:inside');
card('inari.tofuPouch','pouch','wrap tie simmer','friedTofu:20:outer kanpyo:4:process springWater:10:process');
card('inari.fryMochi','round','shape fry','fryOil:10:process');
card('inari.foxFold','triangle','puree fold fry','coastSesame:15:inside fryOil:10:process');
card('inari.sweetPouch','pouch','wrap tie simmer','friedTofu:20:outer kanpyo:4:process springWater:10:process marketSoySauce:5 sugar:5');
card('tsuruga.kombuSoak','round','soak wrap','kombu:8:outer springWater:10:process');
card('tsuruga.kombuWrap','oblong','soak wrap','kombu:8:outer springWater:10:process');
card('tsuruga.dashiSteam','round','soak steam','kombu:8:mixed springWater:10:process');
card('tsuruga.oboroShave','oblong','shave wrap','kombu:8:outer vinegar:5');
card('tsuruga.doubleKombu','oblong','soak shave wrap steam','kombu:8:outer kombu:4:layer:1 springWater:10:process vinegar:5');
card('sakai.blackGriddle','flat','coat grill','sesame:12:top');
card('sakai.whiteCoat','flat','coat grill','coastSesame:12:top');
card('sakai.sweetSoy','flat','coat grill','marketSoySauce:5 sugar:5');
card('sakai.twoFaces','flat','coat grill','coastSesame:12:top sesame:12:bottom');
card('sakai.doubleSesame','flat','coat grill','coastSesame:12:top sesame:12:bottom marketSoySauce:5 sugar:5');
card('peach.peachReduce','round','boil puree wrap','peachFruit:20:inside');
card('peach.nectarCoat','round','boil wrap coat','peachFruit:20:inside peachNectar:5');
card('peach.thinFruit','round','boil puree roll wrap','peachFruit:20:inside');
card('peach.peachLayer','round','boil roll stack','peachFruit:20:layer:1 peachNectar:5');
card('peach.thinWrap','round','boil puree roll wrap','peachFruit:20:inside');
card('ryugu.tideCool','round','heat pour cool','','tideKuzu');
card('ryugu.tideAlgae','round','heat mix pour cool','ryuguAlgae:10:mixed','tideKuzu');
card('ryugu.tideSalt','round','heat mix pour cool','salt:2','tideKuzu');
card('ryugu.pearlCoat','round','heat pour coat cool','ryuguPearlSugar:5','tideKuzu');
card('ryugu.pearlSet','round','heat pour cool coat','salt:2','tideKuzu');
export const PATTERNS=Object.freeze(recipes);
export const TRADITION_RANKS={shrine:2,spring:3,coast:2,snow:4,autumn:2,moon:3,dawn:5,kyo:5,todaiji:5,inari:4,tsuruga:2,sakai:5,peach:5,ryugu:5};
