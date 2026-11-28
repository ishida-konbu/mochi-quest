import { bagEntries, bagCategories } from './life-bag-items.js';
import { bagStudy } from './life-bag-art.js';
import { servingPicture } from './life-bag-serving.js';
import { blueprintImage } from './build-editor-art.js';
import { itemIllustration } from './story-item-art.js';

const quantity = row => row.amount.toLocaleString('ja-JP')+(row.unit==='g'?' g':row.unit);

function illustration(row) {
  if (row.recipe) return servingPicture(row.recipe);
  if (row.blueprint) return blueprintImage(row.blueprint);
  if (!row.parcel) return bagStudy(row);
  const img=document.createElement('img');
  img.src=itemIllustration(row.parcel);img.alt='';img.loading='lazy';img.decoding='async';
  return img;
}

export function renderBag({world,game,area,el,button,choose,openBagRecipe}) {
  const rows=bagEntries(world,game.state.holdingsRegion??game.state.regionId,game.notebook.inventory());
  const grouped=Object.entries(bagCategories).map(([key,name])=>({key,name,items:rows.filter(row=>row.group===key)})).filter(g=>g.items.length);
  const bag=el('div',undefined,'life-bag');
  area.append(bag);
  const filters=el('div',undefined,'bag-filters');
  filters.setAttribute('role','group');filters.setAttribute('aria-label','品物の種類で絞り込む');
  const shelf=el('div',undefined,'bag-shelf');
  const nav=el('div',undefined,'bag-links');
  nav.append(button('仕入れ先・採集場所を探す',()=>choose('bagShop'),'bag-link'),button('収納箱を使う',()=>choose('materials'),'bag-link'));
  bag.append(filters,shelf,nav);
  if (!rows.length){
    filters.remove();
    shelf.append(el('p','素材袋は空です。食材は各地の店や採集場所で手に入ります。','bag-empty'));
    return;
  }
  let openCard,openNote;
  function closeNote() {
    openNote?.remove();openCard?.setAttribute('aria-expanded','false');
    openCard?.removeAttribute('aria-controls');openCard?.removeAttribute('aria-describedby');openCard=undefined;openNote=undefined;
  }
  function inspect(row,card) {
    const same=openCard===card;
    closeNote();
    if (same) return;
    openCard=card;
    card.setAttribute('aria-expanded','true');
    const note=el('section',undefined,'bag-note');
    note.id='life-bag-description';openNote=note;
    card.setAttribute('aria-controls',note.id);
    card.setAttribute('aria-describedby',note.id+'-text');
    note.setAttribute('aria-label',row.name+'の説明');
    const visual=el('div',undefined,'bag-portrait');
    visual.append(illustration(row));
    const words=el('div',undefined,'bag-words');
    words.append(el('span',bagCategories[row.group]+'　／　手持ち '+quantity(row),'bag-caption'),el('h4',row.name));
    if(row.subtitle)words.append(el('p',row.subtitle,'bag-caption'));
    const description=el('p',row.note);description.id=note.id+'-text';words.append(description);
    if(row.use)words.append(el('p',row.use));
    const actions={
      food:['餅づくりへ',()=>choose('craft')],supplies:['餅づくりへ',()=>choose('craft')],
      seed:['畑の手入れへ',()=>choose('provisions')],timber:['設計図を見る',()=>choose('build')],
      product:['製作と取り付けへ',()=>choose('making')],mochi:['この餅を図鑑で開く',openBagRecipe&&(()=>openBagRecipe(row.id))],
      parcel:['依頼品の控えを開く',()=>choose('parcels')]
    };
    const [label,go]=actions[row.group];
    if(go)words.append(button(label,go,'bag-action'));
    if(row.recipe){
      let sectioned=false;
      const turn=button('切り口を見る',()=>{
        sectioned=!sectioned;
        visual.replaceChildren(servingPicture(row.recipe,sectioned));
        turn.textContent=sectioned?'全体を見る':'切り口を見る';
        turn.setAttribute('aria-pressed',String(sectioned));
      },'bag-action');
      turn.setAttribute('aria-pressed','false');words.append(turn);
    }
    const dismiss=button('閉じる',()=>{closeNote();card.focus({preventScroll:true});},'bag-dismiss');
    dismiss.setAttribute('aria-label',row.name+'の説明を閉じる');
    note.append(visual,words,dismiss);
    // Place the note directly below the active row on any viewport.
    let last=card;
    while(last.nextElementSibling&&last.nextElementSibling.offsetTop===card.offsetTop)last=last.nextElementSibling;
    last.after(note);
    note.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function filter(groupKey) {
    closeNote();
    for(const tag of filters.children)tag.setAttribute('aria-pressed',String(tag.dataset.filter===groupKey));
    shelf.replaceChildren();
    for(const group of grouped) {
      if(groupKey!=='all' && groupKey!==group.key)continue;
      const section=el('section',undefined,'bag-section'),heading=el('h3',group.name);
      heading.append(el('span',group.items.length+'種','bag-type-count'));
      const grid=el('div',undefined,'bag-grid');
      section.append(heading,grid);shelf.append(section);
      for(const row of group.items){
        const card=button('',()=>inspect(row,card),'bag-card');
        card.dataset.bagItem=row.key;
        card.setAttribute('aria-expanded','false');
        const art=el('span',undefined,'bag-art');art.append(illustration(row));
        card.append(art,el('span',row.name,'bag-name'),el('span',quantity(row),'bag-amount'));
        if(row.subtitle)card.setAttribute('aria-label',row.name+'、'+row.subtitle+'、'+quantity(row));
        grid.append(card);
      }
    }
  }
  for(const {key,name,items} of [{key:'all',name:'すべて',items:rows},...grouped]){
    const tag=button('',()=>filter(key),'bag-filter');tag.dataset.filter=key;
    tag.append(document.createTextNode(name),el('span',String(items.length)));
    filters.append(tag);
  }
  filter('all');
}
