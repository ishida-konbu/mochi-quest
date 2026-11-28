const primary = [
  ['supplies','素材袋','持ち物の数と使い道を見る','./assets/items/parcel.webp'],
  ['craft','餅づくり','生地や具を選んで餅をつくる','./assets/items/bowl.webp'],
  ['build','建てる','設計図を選んで、拠点に建てる','./assets/build-cards/hut.webp'],
];
const secondary = [
  ['lessons','職人に習う','土地の職人を訪ねる','./assets/items/makers-seals.webp'],
  ['making','道具をつくる','家具や道具を仕立てる','./assets/items/hinge.webp'],
  ['provisions','仕入れと畑','各地の市で買う・畑で育てる','./assets/items/rice.webp'],
  ['market','餅を売る','店に餅を並べる','./assets/items/tag.webp'],
  ['rest','ひと休み','寝床や拠点のお風呂へ','./assets/items/tea.webp'],
];
export const leafNames = Object.fromEntries([...primary, ...secondary, ['book','餅図鑑'], ['wares','市の加工品と設備部品'], ['materials','木材と収納'], ['parcels','依頼品の控え']]);
export function renderContents({area, el, button, choose}) {
  const spread = el('div', undefined, 'life-contents');
  const makeCard = ([id,title,hint,src], compact) => {
    const card = button('', () => choose(id), compact ? 'life-row' : 'life-plate');
    card.dataset.page = id;
    const art = el('img'); art.src = src; art.alt = '';
    const words = el('span', undefined, 'life-caption');
    words.append(el('strong',title),el('small',hint));
    const arrow = el('span','›','life-arrow'); arrow.setAttribute('aria-hidden','true');
    card.append(art,words,arrow);
    return card;
  };
  const main = el('nav', undefined, 'life-plates');
  main.setAttribute('aria-label','素材・餅づくり・建築');
  main.append(...primary.map(row=>makeCard(row,false)));
  const other = el('nav', undefined, 'life-rows');
  other.setAttribute('aria-label','旅先の仕事と休息');
  other.append(...secondary.map(row=>makeCard(row,true)));
  spread.append(main,other); area.append(spread);
}
