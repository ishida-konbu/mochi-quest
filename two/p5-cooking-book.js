import { ATTRIBUTE_NAMES, craftRecipe, evaluateRecipe, incompatibility } from './living-craft.js';
import { createCraftModel, disposeCraftModel } from './living-craft-art.js';
import { disposeCraftPreview, renderCraftPreview } from './living-craft-preview.js';
import { quoteIngredients } from './living-resources.js';
import { quoteRegional } from './p5-cooking.js';
import { LIVING_SITES } from './living-sites.js';
import { REGIONAL_MODULES } from './p5-build-catalog.js';
import { kitchenSite } from './p5-installation.js';
import { workshopsForWorld, marketsForWorld, siteOccupied, nearestRegionalTradeSite } from './p5-sites.js';
import { canTrade } from './p5-trade.js';
import { localVisible } from './p5-lessons.js';
import { bagStudies } from './life-bag-items.js';
import { bagStudy } from './life-bag-art.js';
import { pocketFor } from './p5-ledger.js';
import { P5_RESOURCES, localOrigin } from './p5-resources.js';
import { FOODS, OPERATION_NAMES, PLACEMENT_NAMES, PROCESS_ONLY, SEASONINGS, SHAPE_NAMES } from './p5-cooking.js';
import { PACKAGING } from './p5-cooking-patterns.js';
import { kitchenOperations, kitchenPresets, kitchenRecipe, kitchenSheet } from './life-kitchen-sheet.js';
import { wrapDelta } from './terrain.js';

const pages=new WeakMap();
export function setCookingDraft(world,recipe,name='',description=''){
  pages.set(world,{sheet:kitchenSheet(recipe),name,description,preset:'',sectioned:false});
}

export function renderCookingBook(shared,site){
  const {world,game,area,el,button,select,field,number,route,choose,save,cook}=shared;
  const here=game.state.holdingsRegion??game.state.regionId,player=game.state.player;
  const presets=kitchenPresets(world,here);
  const known=id=>!localOrigin(id)||localVisible(world,localOrigin(id),here);
  const allowed=new Set(presets.map(p=>p.id));
  let page=pages.get(world);
  const sheet=page?.sheet;
  if(!sheet||sheet.ids.some(id=>!allowed.has(id))||[sheet.base,...sheet.fillings.map(f=>f.id),...sheet.seasonings.map(s=>s.id)].some(id=>!known(id))){
    setCookingDraft(world,presets[0].draft);
    page=pages.get(world);page.preset=presets[0].id;
  }
  const kitchen=el('div',undefined,'life-kitchen');
  area.append(kitchen);
  const groupedSelect=(groups,label)=>{
    const input=el('select');input.setAttribute('aria-label',label);
    const containers=new Map();
    for(const p of groups){
      if(!containers.has(p.group)){
        const group=el('optgroup');group.label=p.group;containers.set(p.group,group);input.append(group);
      }
      containers.get(p.group).append(new Option(p.name,p.id));
    }
    return input;
  };
  const picker=groupedSelect(presets,'餅の手本');
  picker.insertBefore(new Option('自分の配合',''),picker.firstChild);
  picker.value=page.preset;
  const pick=el('div',undefined,'kitchen-picker');
  pick.append(field('餅の手本',picker),el('p','手本を選ぶと、必要な材料と作り方が表示されます。生地や具、仕上げは自由に変えられます。'));
  kitchen.append(pick);
  const layout=el('div',undefined,'kitchen-spread'),sample=el('figure',undefined,'kitchen-preview living-sample');
  const canvas=el('canvas'),nameplate=el('figcaption'),hint=el('small','ドラッグで回す','kitchen-orbit');
  const cut=button('切り口を見る',()=>{page.sectioned=!page.sectioned;refresh();},'kitchen-cut');
  sample.append(canvas,nameplate,hint,cut);
  const needs=el('section',undefined,'kitchen-ledger'),list=el('dl'),cost=el('p');
  const ledgerTitle=el('div',undefined,'kitchen-ledger-title');
  ledgerTitle.append(el('h3','四個分の材料'));needs.append(ledgerTitle,list,cost);
  layout.append(sample,needs);kitchen.append(layout);
  const controls=el('section',undefined,'kitchen-controls');
  controls.append(el('h3','配合と仕立て'));
  const basic=el('div',undefined,'kitchen-grid'),extras=el('details',undefined,'living-details kitchen-extras');
  const extraTitle=el('summary','具と味付けを変える'),parts=el('div');
  extras.append(extraTitle,parts);controls.append(basic,extras);kitchen.append(controls);

  const notes=el('details',undefined,'living-details kitchen-notes'),steps=el('ol',undefined,'kitchen-steps');
  const taste=el('p'),title=el('input'),description=el('textarea');
  title.maxLength=36;description.maxLength=120;
  title.oninput=()=>{page.name=title.value;nameplate.textContent=page.name||title.placeholder;};
  description.oninput=()=>{page.description=description.value;};
  notes.append(el('summary','作り方と味わい・餅に名をつける'),steps,taste,field('餅の名前',title),field('餅の覚え書き',description));
  kitchen.append(notes);
  const footer=el('div',undefined,'kitchen-hearth'),place=el('div'),location=el('strong'),reason=el('p');
  reason.setAttribute('role','status');
  const directions=el('div',undefined,'kitchen-directions');
  const submit=button('四個分の調理を始める',start,'jump-link');
  place.append(location,reason);footer.append(place,submit,directions);kitchen.insertBefore(footer,controls);
  const ingredientPictures=new Map();
  let result;
  function populate(){
    title.value=page.name;description.value=page.description;
    drawControls();refresh();
  }
  picker.onchange=()=>{
    const preset=presets.find(p=>p.id===picker.value);
    if(preset){
      setCookingDraft(world,preset.draft);page=pages.get(world);page.preset=preset.id;
    }else page.preset='';
    populate();
    if(!preset)basic.querySelector('select')?.focus();
  };
  function changed(){page.preset='';picker.value='';refresh();}
  const names=ids=>Object.fromEntries(ids.filter(known).map(id=>[id,P5_RESOURCES[id].name]));
  function drawControls(focus=''){
    const s=page.sheet;
    basic.replaceChildren();parts.replaceChildren();
    const control=(parent,label,options,value,update)=>{
      const input=select(options,value,v=>{update(v);changed();drawControls(label);},label);
      parent.append(field(label,input));return input;
    };
    control(basic,'生地（100 g）',names(['rice','brownRice','tideKuzu']),s.base,v=>{s.base=v;});
    control(basic,'餅の形',SHAPE_NAMES,s.shape,v=>{s.shape=v;});
    control(basic,'基本の作り方',{none:'なめらかに仕立てる',half:'半搗きで粒を残す',wrap:'仕上げに笹で包む'},s.method,v=>{s.method=v;});
    control(basic,'仕上げ',{steam:'そのまま盛る',grill:'炭火で焼く'},s.finish,v=>{s.finish=v;});
    const learned=presets.filter(p=>p.draft.stages);
    if(learned.length){
      const options=Object.fromEntries(learned.map(p=>[p.id,p.group+'・'+p.name]));
      for(let i=0;i<Math.min(2,s.ids.length+1);i++){
        const available=Object.fromEntries(Object.entries(options).filter(([id])=>id===s.ids[i]||!s.ids.includes(id)));
        control(basic,'職人の技法 '+(i+1),{'':'加えない',...available},s.ids[i]??'',v=>{
          if(v)s.ids[i]=v;else s.ids.splice(i,1);
        });
      }
    }else{
      const teach=button('職人に餅づくりを習う',()=>choose('lessons'),'living-route');
      basic.append(teach);
    }
    const foodIds=Object.keys(FOODS).filter(id=>!PROCESS_ONLY.has(id)&&!['rice','brownRice','tideKuzu','sugar','salt'].includes(id));
    function addSlots(type,label,options,max){
      const fills=type==='fillings',items=s[type];
      for(let i=0;i<Math.min(max,items.length+1);i++){
        const part=items[i],row=el('div',undefined,'kitchen-slot'),position=String(i+1);
        control(row,label+' '+position,{'':'加えない',...options},part?.id??'',id=>{
          if(!id){items.splice(i,1);return;}
          if(!part)items.push(fills?{id,amount:10,placement:PACKAGING.has(id)?'outer':'mixed'}:{id,amount:5,stage:'finish'});
          else{part.id=id;if(fills&&PACKAGING.has(id))part.placement='outer';}
        });
        if(part){
          const qty=number(part.amount,1,fills?40:10,v=>{part.amount=v;changed();},label+position+'の分量');
          row.append(field('分量（g）',qty));
          if(fills){
            control(row,'具'+position+'の入れ方',PACKAGING.has(part.id)?{outer:PLACEMENT_NAMES.outer}:PLACEMENT_NAMES,part.placement,v=>{
              part.placement=v;if(v!=='layer')delete part.layer;
            });
            if(part.placement==='layer'||part.layer)control(row,'具'+position+'の重ね順',{'':'指定しない',1:'一層目',2:'二層目',3:'三層目'},part.layer??'',v=>{
              if(v)part.layer=Number(v);else delete part.layer;
            });
          }else control(row,'調味料'+position+'を加えるとき',{mix:'生地を練るとき',inside:'餡を作るとき',finish:'仕上げるとき'},part.stage,v=>{part.stage=v;});
        }
        parts.append(row);
      }
    }
    addSlots('fillings','具',names(foodIds),3);
    addSlots('seasonings','調味料',names([...SEASONINGS]),2);
    if(focus)controls.querySelector('[aria-label="'+focus+'"]')?.focus({preventScroll:true});
  }
  const distance=s=>Math.hypot(wrapDelta(s.x-player.x),wrapDelta(s.z-player.z));
  const closest=sites=>sites.reduce((best,s)=>!best||distance(s)<distance(best)?s:best,null);
  const visibleSites=workshopsForWorld(world).filter(s=>localVisible(world,s.region,here)&&!siteOccupied(s,world.structures));
  const privateSites=world.structures.filter(record=>{
    const building=REGIONAL_MODULES[record.kind];
    return building?.part==='kitchen'&&localVisible(world,building.region,here)&&localVisible(world,record.regionId,here);
  }).map(kitchenSite).filter(s=>!s.equipmentMissing.length);
  const workshops=[...privateSites,...LIVING_SITES.filter(s=>s.kind==='workshop').map(s=>({...s,capabilities:['steam','pound','shape','wrap','coat',...(s.region==='market'?['grill']:[])]})),...visibleSites];
  const previewSite=site??closest(workshops);
  let modelKey,activeStudy,workPreview=false;
  function clearStudy(){
    if(workPreview)shared.clearWorkPreview();
    modelKey=undefined;activeStudy=null;workPreview=false;delete kitchen.dataset.workPreview;
    if(cut.parentElement!==sample)sample.append(cut);
  }
  function study(recipe,label){
    const sectioned=Boolean(page.sectioned);
    const key=JSON.stringify([recipe,sectioned]);
    if(key!==modelKey){
      activeStudy=null;workPreview=false;
      if(previewSite&&shared.showWorkPreview){
        let model;
        try{
          model=createCraftModel(recipe,{sectioned});
          let disposed=false;
          model.userData.dispose=()=>{
            if(disposed)return;
            disposed=true;disposeCraftModel(model);
          };
          activeStudy={site:previewSite,model,kind:'food',sectioned,remote:!site,label};
          workPreview=shared.showWorkPreview(activeStudy);
        }catch(error){
          console.warn('台所に餅の見本を置けませんでした。',error);
        }
        if(!workPreview){
          model?.userData.dispose?.();shared.clearWorkPreview();activeStudy=null;
        }
      }
      modelKey=key;
    }
    kitchen.toggleAttribute('data-work-preview',workPreview);
    const host=workPreview?ledgerTitle:sample;
    if(cut.parentElement!==host)host.append(cut);
    canvas.hidden=workPreview||!renderCraftPreview(canvas,recipe,{sectioned});
    hint.hidden=canvas.hidden;
  }
  title.onchange=()=>{
    if(activeStudy){
      activeStudy.label=page.name||title.placeholder;
      shared.showWorkPreview(activeStudy);
    }
  };
  function suggestKitchen(recipe,shortage){
    const usable=workshops.filter(s=>{
      const report=evaluateRecipe(world,recipe,s);
      return report.ok||shortage&&report.reason===shortage;
    });
    const nearby=closest(usable),home=closest(usable.filter(s=>s.privateKitchen));
    for(const dest of new Set([nearby,home])){
      if(!dest||dest.id===site?.id)continue;
      directions.append(route(dest,(dest.privateKitchen?'拠点の':'')+dest.name+'へ案内'));
    }
  }
  function refresh(){
    const r=kitchenRecipe(page.sheet);
    result=r&&evaluateRecipe(world,r,site??{region:here});
    submit.disabled=!site||!result?.ok;
    location.textContent=site?.name??('下見 · '+(previewSite?.name??'台所の外'));
    const conflict=r && incompatibility(r);
    reason.textContent=!r?'具は一か所に1〜40 g、調味料は同じ種類を合わせて1〜10 gにしてください。':
      conflict || (!site?'下見は材料を使いません。作るときは台所まで歩いてください。':result.reason||'材料がそろいました。');
    list.replaceChildren();directions.replaceChildren();steps.replaceChildren();
    cut.hidden=!result?.recipe;
    hint.hidden=true;canvas.hidden=true;taste.textContent='';cost.textContent='';
    cut.textContent=page.sectioned?'丸ごと見る':'切り口を見る';cut.setAttribute('aria-pressed',String(page.sectioned));
    if(!result?.recipe){clearStudy();nameplate.textContent='配合を確かめてください';return;}
    study(r,page.name||result.name);
    title.placeholder=result.name;description.placeholder=result.description;
    nameplate.textContent=page.name||result.name;
    const missing=[];
    for(const id of ingredientPictures.keys())if(!Object.hasOwn(result.requirements,id))ingredientPictures.delete(id);
    for(const [id,amount] of Object.entries(result.requirements)){
      const have=pocketFor(world,id)[0]?.[id]??0,{name,unit}=P5_RESOURCES[id];
      const row=el('div',undefined,'kitchen-amount');
      const ingredient=el('dt');
      if(bagStudies[id]){
        if(!ingredientPictures.has(id))ingredientPictures.set(id,bagStudy({id,...bagStudies[id]}));
        ingredient.append(ingredientPictures.get(id));
      }
      ingredient.append(el('span',name));row.append(ingredient,el('dd',amount+' '+unit));
      const left=el('small',have<amount?'あと '+(amount-have)+' '+unit:'手持ち '+have+' '+unit);
      if(have<amount){left.className='kitchen-short';missing.push([id,amount-have]);}
      row.append(left);list.append(row);
    }
    cost.textContent=missing.length?'足りない材料は、店や採集場所で手に入ります。':'仕入れ値の合計　'+result.cost+'文';
    for(const op of kitchenOperations(r))steps.append(el('li',OPERATION_NAMES[op]??op));
    taste.textContent=result.description+'　'+['aroma','chewy','travel'].map(k=>ATTRIBUTE_NAMES[k]+' '+result.attributes[k]).join(' ／ ');
    if(conflict)return;
    const supplyRoutes=new Map();
    for(const [id] of missing){
      const sources=[...LIVING_SITES.filter(s=>s.resource===id||s.stock?.includes(id)),...marketsForWorld(world).filter(s=>localVisible(world,s.region,here)&&canTrade(world,s.region)&&P5_RESOURCES[id].regions.includes(s.region))];
      const source=closest(sources);
      if(source)supplyRoutes.set(source.id,source);
    }
    for(const source of supplyRoutes.values()){
      if(source.id===nearestRegionalTradeSite(player,game.state.regionId,world)?.id)directions.append(button('ここで材料を仕入れる',()=>choose('provisions'),'living-route'));
      else directions.append(route(source,source.name+'で材料を探す'));
    }
    const shortage=missing.length?(r.stages?quoteRegional:quoteIngredients)(world,result.requirements).reason:'';
    if(!site||result.reason&&result.reason!==shortage)suggestKitchen(r,shortage);
  }
  function start(){
    const current=shared.currentCookingSite(),r=kitchenRecipe(page.sheet);
    if(!r||!current||current.id!==site?.id){choose('craft','使いたい台所の前で、餅づくりを開いてください。');return;}
    const checked=evaluateRecipe(world,r,current);
    if(!checked.ok){refresh();return;}
    const expectedBatchId=world.nextBatchId,name=page.name,description=page.description;
    const dialog=area.closest('dialog');
    clearStudy();disposeCraftPreview();
    const started=cook({site:current,draft:checked.recipe,name:name||checked.name,complete(){
      const now=shared.currentCookingSite();
      if(now?.id!==current.id){choose('craft','仕込みを始めた台所へ戻ってください。');return;}
      const result=craftRecipe(world,r,{site:now,expectedBatchId,name,description});
      if(result.ok){shared.onCrafted?.(result.recipe.id);save();}
      choose(result.ok?'book':'craft',result.message??result.reason);
    },back(){choose('craft');dialog?.querySelector('.kitchen-hearth button')?.focus({preventScroll:true});}});
    if(!started)choose('craft','台所を開けませんでした。もう一度お試しください。');
  }
  populate();
}
