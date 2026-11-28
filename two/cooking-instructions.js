import {createCookingScore} from './cooking-motion.js';
import {OPERATION_NAMES,regionalKey,sampleRecipe} from './p5-cooking.js';
import {P5_RESOURCES} from './p5-resources.js';

const thinWrapCaption='薄く延ばした餅で餡を包む';
const recipeCaptions={
  'kyo.whiteThin':{'prep-boil':'白いんげんをやわらかく煮る','prep-puree':'白いんげんをつぶして白餡にする','regional-wrap':thinWrapCaption},
  'peach.thinFruit':{'prep-boil':'桃の果肉をやわらかく煮る','prep-puree':'煮た果肉をつぶして桃餡にする','regional-wrap':thinWrapCaption},
  'peach.thinWrap':{'prep-boil':'桃の果肉を煮詰める','prep-puree':'煮詰めた果肉をなめらかにする','regional-wrap':thinWrapCaption},
  'inari.whiteSesameAn':{'prep-puree':'白胡麻をすって餡にする','regional-wrap':thinWrapCaption},
  'inari.foxFold':{'prep-puree':'白胡麻をすって餡にする'},
  'spring.yusteam':{'prep-puree':'胡桃をすり、味噌と合わせて餡にする','regional-wrap':thinWrapCaption},
  'shrine.doubleSasa':{'regional-wrap':'一枚目の笹で餅を包む','regional-fold':'二枚目の笹を重ねて巻く'},
  'snow.walnutSauce':{'prep-puree':'胡桃をすってたれにする','regional-coat':'すった胡桃だれを薄くのばす',garnish:'胡桃だれを餅に掛ける'},
  'ryugu.pearlCoat':{'regional-season':'真珠糖5gを表面に薄く溶かす','regional-coat':'薄い糖衣を表面になじませる'}
};
const captionsByKey=new Map(Object.entries(recipeCaptions).map(([id,captions])=>[regionalKey(sampleRecipe(id)),captions]));

// Captions belong to the presentation. The sampled motion and chapter timings stay shared
// with the traditional score's physical contacts, including its cancel/resume paths.
export function createCaptionedCookingScore(recipe,layout,entry) {
  const score=createCookingScore(recipe,layout,entry);
  const captions=recipe.stages && captionsByKey.get(regionalKey(recipe));
  const instructions=new Map();
  for(const filling of recipe.fillings){
    const name=P5_RESOURCES[filling.id]?.name;
    if(!name)continue;
    instructions.set(name+'を'+OPERATION_NAMES.boil,name+'に火を通す');
    instructions.set(name+'を'+OPERATION_NAMES.puree,name+'をすりつぶす');
  }
  for(const chapter of score.chapters){
    chapter.label=captions?.[chapter.id]??instructions.get(chapter.label)??chapter.label;
  }
  return score;
}
