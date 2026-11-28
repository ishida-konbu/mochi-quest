// The examples on the workbench depict each apprenticeship's named finished object.
const definitions={
 river:['麻の荷紐/cord','葉包み籠/basket','木栓継ぎの舟板盆/tray','水切り溝の木盆/fluted','桜文様の組み盆/inlay'],
 shrine:['節を削いだ竹箸/sticks','曲げ竹の籠/basket','曲げ竹の蒸籠/steamer','網代の敷板/weave','竹組みの花籠/vaseBasket'],
 market:['藍染めの袋/bag','藁入り土壁の見本/plaster','段染めの暖簾/curtain','漆喰壁の見本/plaster','藍布の屏風/screen'],
 spring:['縁を丸めた湯桶/bucket','箍締めの木桶/bucket','目地付き湯場石/stone','木栓組みの板/tenon','木栓を留めた石樋/drain'],
 terraces:['藁の敷きむしろ/weave','藁を編んだ米俵/bale','石据えの稲架架台/rack','縁を縫った畳床/mat','水田の組み升/measure'],
 coast:['麻縄の漁網/net','松板の水樋/drain','船釘で留めた松板/metalboard','浜砂の壁見本/plaster','縄溝付きの木栓/peg'],
 snow:['炭を入れた籠/charcoal','干し餅の吊り縄/cord','縫い合わせた毛織敷き/blanket','雪囲いの筋交い/brace','風除け格子の灯籠/lantern'],
 autumn:['楓の箸置き/rest','木栓継ぎの腰掛け/bench','ほぞ組みの見本/tenon','紅葉柄の透かし組子/kumiko','木目を揃えた寄木盆/inlay'],
 moon:['薄穂の敷物/weave','供え台の三方/tripod','和紙の灯り/lantern','薄葺きの見本/thatch','透かしと和紙の建具/lattice'],
 dawn:['餅運びの麻紐/cord','縁をかがった祝い布/blanket','木栓で組んだ祝い杵/mallet','紅白紐つきの重ね盆/trays','祝い膳の飾り台/tripod'],
 kyo:['板枠に張った和紙/paper','細桟の障子/lattice','畳縁の襖/screen','縁を編んだ御簾/blind','長押付きの几帳/curtain'],
 peach:['桃の木の小匙/spoon','花紐の小籠/basket','剪定枝の木栓組み/brace','曲がり枝の組子/kumiko','花紐を渡した枝格子/net'],
 ryugu:['落ち貝の小皿/shell','潮紐の結び格子/net','潮木の貝殻板/shellboard','潮紋を描いた潮木盆/wave','貝片を嵌めた飾り箱/shellbox'],
 todaiji:['丸縁の木盆/tray','焼き締めた丸瓦/tile','柱底付きの礎石/plinth','肘木を組んだ斗栱/bracket','棟飾りの鴟尾/finial'],
 inari:['下地を施した木札/tag','袋口の飾り紐/cord','朱を重ねた木地盆/tray','婚礼の組紐/knot','朱塗りの庭門見本/gate'],
 tsuruga:['荷包みの麻縄/cord','木栓で継いだ船板/tenon','曲げ船板の盆/tray','鉄金具で留めた板/metalboard','鉄金具付きの船櫃/chest'],
 sakai:['陶土の小皿/dish','鍛え金具の板/metalboard','釉を掛けた器/glaze','留め金付きの鉄板/griddle','陶器と鉄金具の台/teaware'],
};
export function craftExample(region,rank){
  const [name,form]=definitions[region][rank-1].split('/');return {name,form};
}
