import {nearestRegionalSite,nearestRegionalTradeSite} from './p5-sites.js';
import {renderMaking} from './p5-making.js';
import {renderMarketWares} from './p5-market-wares.js';
import {renderLessons} from './p5-lessons-book.js';
import {renderProvisions} from './p5-provisions-book.js';
import {renderCookingBook,setCookingDraft} from './p5-cooking-book.js';
import {regionalRecipeVisible} from './p5-cooking.js';
import {nearbyInstallation,bathDimensions} from './p5-installation.js';
import {REGIONAL_MODULES} from './p5-build-catalog.js';
import {equipmentOn} from './p5-equipment.js';
import {renderBathKind} from './p5-equipment-book.js';
import {point} from './p5-build-survey.js';
import {P5_RESOURCES} from './p5-resources.js';
import {localVisible} from './p5-lessons.js';
import { renderMarket } from './living-market-book.js';
import { createHomesteadBook } from './living-homestead-book.js';
import { BEDDING_NAMES, setBeddingGrade } from './camp-bedding.js';
import { buyTimber, nearBuildStructure } from './living-build.js';
import { RESOURCES, buyResource, shopOffer } from './living-resources.js';
import { LIVING_SITES, nearLivingSite, nearGiftRecipient } from './living-sites.js';
import { REST_SITES } from './rest-sites.js';
import { WAIT_HOURS, DAY_MINUTES, waitTargetMinute, worldClockLabel } from './world-clock.js';
import { ATTRIBUTE_NAMES, evaluateRecipe, renameRecipe, useBatch } from './living-craft.js';
import { renderCraftPreview, disposeCraftPreview } from './living-craft-preview.js';
import { REGIONS, wrapDelta } from './terrain.js';

import {renderBag} from './life-bag.js';
import {leafNames, renderContents} from './life-contents.js';

const regionName = id => REGIONS.find(r => r.id === id)?.name ?? '';
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function button(text, click, cls = 'choice') {
  const node = el('button', text, cls);
  node.type = 'button';
  node.onclick = click;
  return node;
}
function select(options, selected, changed, label) {
  const node = el('select');
  node.setAttribute('aria-label', label);
  for (const [value, name] of Object.entries(options)) node.add(new Option(name, value));
  node.value = selected;
  node.onchange = () => changed(node.value);
  return node;
}
function field(label, input) {
  const node = el('label', undefined, 'living-field');
  node.append(el('span', label), input);
  return node;
}
function number(value, min, max, changed, label) {
  const input = el('input');
  input.type = 'number';
  input.min = min;
  input.max = max;
  input.value = value;
  input.setAttribute('aria-label',label);
  input.oninput = () => changed(input.valueAsNumber);
  return input;
}
function entry(tag, value, max) {
  const input = el(tag);
  input.value = value;
  input.maxLength = max;
  return input;
}
function section(title, parent) {
  const node = el('section',undefined,'living-section');
  node.append(el('h3',title));
  parent.append(node);
  return node;
}
function details(label, parent) {
  const node = el('details', undefined, 'living-details');
  node.append(el('summary',label));
  parent.append(node);
  return node;
}
function attributes(parent, values, keys = Object.keys(ATTRIBUTE_NAMES)) {
  const dl = el('dl', undefined, 'living-attributes');
  for (const key of keys) {
    const row = el('div');
    row.append(el('dt', ATTRIBUTE_NAMES[key]), el('dd', String(values[key])));
    dl.append(row);
  }
  parent.append(dl);
}

export function createLivingBook({ dialog, body, heading, game, save, guide, cook, sleep, editor, performTaste, enterBath, renderParcels, workbench }) {
  const world = game.state.livingWorld, player = game.state.player;
  let tab = 'home', recipeId, area, receipt;
  const near = kind => LIVING_SITES.find(site => site.kind === kind && nearLivingSite(player,site));
  const distance = site => Math.hypot(wrapDelta(site.x-player.x), wrapDelta(site.z-player.z));
  const nearest = sites => sites.reduce((a,b) => distance(a) < distance(b) ? a : b);
  function route(site, text) {
    return button(text || (site.name + 'へ　' + Math.round(distance(site)) + ' m'), () => guide(site), 'living-route');
  }
  const regional=()=>nearestRegionalSite(player,game.state.regionId,world);
  function currentCookingSite(){
    const installed=nearbyInstallation(world,player,'kitchen');
    if(installed)return installed.missing.length?null:installed.site;
    const legacy=near('workshop');
    if(legacy)return {...legacy,capabilities:['steam','pound','shape','wrap','coat',...(legacy.region==='market'?['grill']:[])]};
    const site=regional();
    return site&&localVisible(world,site.region,game.state.regionId)?site:null;
  }
  const wareSelection={};
  function openWares(item){
    Object.assign(wareSelection,{region:item?.region??game.state.regionId,rank:item?.rank??1,id:item?.id});
    choose('wares');
  }
  const shared = {world,game,save,cook,openWares,openBagRecipe(id){recipeId=id;choose('book');},performTaste,
    showWorkPreview:workbench.show,clearWorkPreview:workbench.clear,
    performMaking(...args){workbench.clear();return editor.performMaking(...args);},currentCookingSite,el,button,section,field,details,select,number,route,choose,updateReceipt};
  const homestead = createHomesteadBook(shared);
  function updateReceipt(result) {
    receipt.textContent = result.message || result.reason;
    if (result.ok) save();
  }
  function choose(next, message = '', buildKind) {
    const previous = tab;
    workbench.clear();
    editor.close();
    tab = next === 'bagShop' ? 'provisions' : next;
    if (tab !== 'craft' && tab !== 'book') disposeCraftPreview();
    body.replaceChildren();
    dialog.dataset.living = tab;
    dialog.scrollTop = 0;
    if (tab === 'build') { editor.open(buildKind); return; }
    heading.textContent = leafNames[tab] || '暮らし帖';
    const bar = el('div', undefined, 'life-mast');
    if (tab !== 'home') {
      const trail = el('nav', undefined, 'life-trail');
      trail.setAttribute('aria-label','暮らし帖の目次へ');
      trail.append(button('‹ 暮らし帖', () => choose('home'), 'life-back'));
      if (tab === 'wares') trail.append(button('‹ 市の店先',()=>choose('provisions'),'life-back'));
      if (tab === 'book') trail.append(button('‹ 餅づくり', () => choose('craft'), 'life-back'));
      if (tab === 'materials' || tab === 'parcels') trail.append(button('‹ 素材袋', () => choose('supplies'), 'life-back'));
      bar.append(trail);
    }
    const meta = el('div',undefined,'living-meta');
    meta.append(el('span',localVisible(world,game.state.regionId,game.state.holdingsRegion)?regionName(game.state.regionId):'現在地'),el('span',worldClockLabel(world.worldMinute)),el('strong',world.wallet+'文'));
    bar.append(meta);
    receipt = el('p',message,'living-receipt');
    receipt.setAttribute('role','status');
    area = el('div',undefined,'living-area');
    body.append(bar,receipt,area);
    if(game.state.holdingsRegion==='offshore'&&['lessons','making','provisions'].includes(tab)){
      section('旅先の仕事場',area).append(el('p','岸に上がったら、仕事場で職人に声をかけてみましょう。'));
    } else {
      const page = {...shared,area};
      const render = {
        home:()=>renderContents(page), supplies:()=>{
          renderBag(page);
          if(game.notebook.inventory().length || game.notebook.deliveredItems().length) {
            area.querySelector('.bag-links').append(button('依頼品の届け先と控え',()=>choose('parcels'),'bag-link'));
          }
        }, parcels:()=>renderParcels(area), craft, book, rest,
        making:()=>renderMaking(page,regional()), lessons:()=>renderLessons(page,regional()),
        provisions:()=>{ renderProvisions(page,regional()); shopAndRoutes(); },
        wares:()=>renderMarketWares(page,wareSelection), market:()=>renderMarket(page), materials:()=>homestead.render(area),
      };
      render[tab]();
    }
    if (previous !== tab || tab === 'home') {
      const focus = tab === 'home' && body.querySelector('[data-page="'+previous+'"]');
      (focus || heading).focus({preventScroll:true});
    }
  }
  function localFoodShop() {
    const market=nearestRegionalTradeSite(player,game.state.regionId,world);
    return market && LIVING_SITES.find(s=>s.kind==='shop' && s.region===market.region);
  }
  function shopAndRoutes() {
    const shop = localFoodShop();
    if (shop) {
      const stall = details(shop.name+'の定番の品',area);
      stall.open=true;
      area.firstElementChild?.after(stall);
      const goods = el('div',undefined,'living-goods');
      for (const id of shop.stock) {
        const r = RESOURCES[id], offer = shopOffer(world,shop.id,id);
        const label = offer.left ? offer.price+'文（残り'+offer.left+'包）' : '売り切れ';
        const b = button(r.name+'　'+r.amount+' g　'+label, () => {
          if (localFoodShop()?.id!==shop.id) return;
          const result = buyResource(world,shop,id);
          if (result.ok) save();
          choose('provisions', result.message || result.reason);
          if (result.ok) area.querySelector('[data-food="'+id+'"]')?.focus({preventScroll:true});
        });
        b.disabled = !offer.left;
        b.dataset.food = id;
        goods.append(b);
      }
      goods.append(button('木材　4本　6文',()=>{
        if (localFoodShop()?.id!==shop.id) return;
        const r=buyTimber(world,shop);
        if(r.ok) save();
        choose('provisions',r.message || r.reason);
      }));
      stall.append(el('p','朝六時に新しい荷が届きます。'), goods);
      const timber=details('普請用の木材をまとめて買う',stall);
      let bundles=1;
      const buy=button('4本を6文で買う',()=>{
        if(localFoodShop()?.id!==shop.id)return;
        const result=buyTimber(world,shop,bundles);
        if(result.ok)save();
        choose('provisions',result.message||result.reason);
      });
      timber.append(field('木材の束数（1〜40束）',number(1,1,40,n=>{
        bundles=n;
        const valid=Number.isInteger(n)&&n>=1&&n<=40;
        buy.disabled=!valid;
        buy.textContent=valid?(4*n)+'本を'+(6*n)+'文で買う':'1〜40の整数を選ぶ';
      },'木材の束数')),buy);
    }
    const routes = details('採集場所と共同臼への道しるべ',area);
    routes.append(el('p','行き先を選ぶと、地図に印が付きます。着いたら、画面のボタンか E で採集や餅づくりを始められます。'));
    for (const region of ['river','terraces','market']) {
      const group = el('div',undefined,'living-waypoints');
      group.append(el('h4',regionName(region)));
      for (const site of LIVING_SITES.filter(s=>s.region===region && s.kind!=='shop')) group.append(route(site));
      routes.append(group);
    }
  }
  function craft() {
    const links = el('div',undefined,'life-tools');
    links.append(button('餅図鑑を開く',()=>choose('book'),'life-back'));
    area.append(links);
    renderCookingBook({...shared,area,onCrafted:id=>{recipeId=id;}},currentCookingSite());
  }
  function book() {
    const visibleRecipes=world.recipes.filter(r=>regionalRecipeVisible(world,r.draft,game.state.holdingsRegion??game.state.regionId));
    if (!visibleRecipes.length) {
      const intro = section('最初の一枚',area);
      intro.append(el('p','餅を作ると、配合と仕上がりがここに残ります。支度の米と桜を使って、桜川の共同臼で一仕込みできます。'),
        button('餅づくりへ',()=>choose('craft'),'jump-link'));
      return;
    }
    const recipe = visibleRecipes.find(r=>r.id===recipeId) || visibleRecipes.at(-1);
    recipeId = recipe.id;
    const selector = select(Object.fromEntries(visibleRecipes.map(r=>[r.id,r.name])),recipe.id,id=>{recipeId=id;choose('book');},'図鑑の餅');
    area.append(field('図鑑の餅',selector));
    const v = evaluateRecipe(world,recipe.draft,recipe.regionId);
    const layout = el('div',undefined,'living-layout');
    const sample = el('figure',undefined,'living-sample'), canvas = el('canvas');
    canvas.setAttribute('aria-label',recipe.name+'の仕上がり');
    sample.append(canvas,el('figcaption',recipe.name));
    const note = el('div',undefined,'living-summary');
    const batches = world.batches.filter(b=>b.recipeId===recipe.id);
    const remaining = batches.reduce((n,b)=>n+b.quantity,0);
    note.append(el('h3',v.traditionalRegion ? regionName(v.traditionalRegion)+'の郷土餅' : '創作餅'),el('p',recipe.description),
      el('p',worldClockLabel(recipe.createdMinute)+'　'+(localVisible(world,recipe.regionId,game.state.holdingsRegion)?regionName(recipe.regionId):'旅先')+'で初制作','living-note'),el('strong','手元に '+remaining+' 個'));
    layout.append(sample,note);area.append(layout);
    renderCraftPreview(canvas,recipe.draft);
    const uses = el('div',undefined,'actions living-use');
    if (remaining) {
      const target = nearGiftRecipient(game.state,game.storyCollisions);
      const consume = gift => {
        const recipient = gift && nearGiftRecipient(game.state,game.storyCollisions);
        if (gift && (!target || recipient?.id !== target.id)) { receipt.textContent='相手のそばで開き直してください。';return; }
        const result = useBatch(world,batches[0].id,{...(gift?{recipient}:{player}),here:game.state.regionId});
        if (result.ok) save();
        choose('book',result.message || result.reason);
      };
      uses.append(button('ひとつ味見する',()=>consume(false),'jump-link'));
      if (target) uses.append(button(target.name+'にひとつ贈る',()=>consume(true)));
      else uses.append(el('span','道を行く兎や蛙に歩いて近づき、餅図鑑を開くと贈れます。','living-note'));
    }
    uses.append(button('この配合で作る',()=>{
      setCookingDraft(world,recipe.draft,recipe.name,recipe.description);
      choose('craft');
    }));
    area.append(uses);
    if (remaining) uses.append(button('商いを開く',()=>choose('market')));
    const spec = details('配合と持ち味',area);
    spec.append(el('p',Object.entries(v.requirements).map(([id,n])=>P5_RESOURCES[id].name+' '+n+' '+P5_RESOURCES[id].unit).join('、')));
    attributes(spec,batches[0]?.attributes || v.attributes);
    const notes = details('名前・説明を書き直す',area), name = entry('input',recipe.name,36), desc = entry('textarea',recipe.description,120);
    notes.append(field('名前',name),field('説明',desc),button('書き留める',()=>{
      const result=renameRecipe(world,recipe.id,name.value,desc.value);
      if (result.ok) save();
      choose('book',result.message || result.reason);
    }));
    const tastings = world.tastings.filter(t=>t.recipeId===recipe.id).slice(-5).reverse();
    if (tastings.length) {
      const history = section('味見と贈り物の記録',area);
      for (const t of tastings) history.append(el('p',t.message));
    }
  }
  function rest() {
    const baths = world.structures.filter(s => {
      const design = REGIONAL_MODULES[s.kind];
      const here = game.state.holdingsRegion ?? game.state.regionId;
      return design?.part === 'bath' && localVisible(world,design.region,here) && localVisible(world,s.regionId,here);
    });
    if (baths.length) {
      const installed=baths.filter(s=>equipmentOn(s,'tub'));
      const panel = section('拠点のお風呂',area);
      const nearby = game.nearest()?.target?.installation;
      const tub = installed.find(s=>s.id===nearby?.record.id) ?? nearest(installed.length?installed:baths);
      const controls = el('div');
      function showBath(record) {
        controls.replaceChildren();
        const design = REGIONAL_MODULES[record.kind];
        if (nearby?.record.id === record.id && !nearby.missing.length) {
          controls.append(button(nearby.label,()=>enterBath(record.id),'jump-link'));
        } else {
          const b = bathDimensions(design,record);
          controls.append(el('p',equipmentOn(record,'tub')?'手前の踏み段を歩いて湯船に入り、湯の中で「つかる」を選んでください。':'浴槽を据え付けると入浴できます。'),
            route({...point(record,b.x,b.steps[0].z),region:record.regionId,origin:design.region,name:design.name},design.name+'へ道しるべ'));
        }
        renderBathKind(shared,controls,record);
      }
      if (installed.length > 1) {
        const names = Object.fromEntries(installed.map(s=>[
          s.id,regionName(s.regionId)+'・'+REGIONAL_MODULES[s.kind].name+'（'+Math.round(distance(s))+' m）',
        ]));
        panel.append(field('浴槽',select(names,tub.id,id=>{
          const record = world.structures.find(s=>s.id===id);
          if (record) {
            receipt.textContent = '';
            showBath(record);
          }
        },'浴槽')));
      }
      panel.append(controls);
      showBath(tub);
    }
    const name = game.restSite();
    const place = section(name || '休める場所',area);
    if (!name) {
      const routes=el('div',undefined,'living-waypoints');
      routes.append(route(nearest(REST_SITES)));
      const camps=world.structures.filter(s=>s.kind==='camp');
      if(camps.length) routes.append(route({...nearest(camps),name:'自分の野営地'}));
      place.append(el('p','旅籠や茶屋の腰掛け、自分の寝床で、好きな時刻まで休めます。'),routes);
      return;
    }
    const bed=nearBuildStructure(world,player,'camp');
    if(bed && !bed.regionalBed){
      const bedding=select(Object.fromEntries(BEDDING_NAMES.entries()),String(bed.beddingGrade??0),grade=>{
        updateReceipt(setBeddingGrade(world,bed.id,Number(grade)));
      },'この寝床の寝具');
      place.append(field('この寝床の寝具',bedding));
    }
    place.append(el('p',bed?'起きる時刻を選ぶと、この寝床で眠ります。':'休み終える時刻を選んでください。'));
    const times = el('div',undefined,'actions');
    for (const hour of WAIT_HOURS) {
      const nextDay = Math.floor(waitTargetMinute(world.worldMinute,hour)/DAY_MINUTES) > Math.floor(world.worldMinute/DAY_MINUTES);
      times.append(button((nextDay?'翌日 ':'今日 ')+hour+'時まで',()=>{
        if(bed){
          const current=nearBuildStructure(world,player,'camp');
          if(current?.id!==bed.id){choose('rest','寝床のそばで開き直してください。');return;}
          sleep(current,hour,r=>{if(dialog.open)choose('rest',r.message||r.reason);});
          return;
        }
        const result = game.waitUntil(hour);
        if (result.ok) save();
        choose('rest',result.ok ? name+'で休みました。' : result.reason);
      }));
    }
    place.append(times);
  }
  return {
    open(section = 'home') {
      choose(section);
    },
    close() { workbench.clear();editor.close();disposeCraftPreview();delete dialog.dataset.living; },
  };
}
