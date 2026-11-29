import {BUILD_MODULES} from './living-build-state.js';
import {REGIONAL_MODULES} from './p5-build-catalog.js';
import {REGIONAL} from './p5-catalog.js';
import {allowedBuild,billText} from './p5-build-account.js';
import {packageCost} from './p5-build-plan.js';
import {learned} from './p5-lessons.js';
import {showHousePlan,houseRoofLabel} from './build-house-plan.js';
import {blueprintImage} from './build-editor-art.js';

const basic={camp:'野営地の寝床',hut:'板張りの小屋',stand:'無人の餅売り棚',chest:'道具櫃',floor:'板床',posts:'四本柱',wall:'板壁',roof:'板葺き屋根',fence:'竹垣'};
export const buildName=kind=>basic[kind]??BUILD_MODULES[kind]?.name??'部材';
const groups={all:'すべて',house:'建物・野営地',frame:'建築部材',home:'家具・飾り',service:'風呂・台所'};
function groupOf(part){
  if(['camp','stand','hut','package'].includes(part))return 'house';
  if(['kitchen','bath'].includes(part))return 'service';
  if(['chest','furniture','ornament','bed','linen','pillow','cover','work','basin'].includes(part))return 'home';
  return 'frame';
}
const basicRows=Object.entries(basic).map(([id,name])=>({id,name,region:'basic',rank:0,group:groupOf(id),regionName:'旅の基本',bom:{wood:BUILD_MODULES[id].wood,coins:BUILD_MODULES[id].coins}}));
export function knownBlueprints(world,here){
  const rows=Object.values(REGIONAL_MODULES).filter(d=>allowedBuild(world,d,here))
    .map(d=>({...d,group:groupOf(d.part),regionName:REGIONAL[d.region].name,fromStock:!learned(world,d.region,d.rank,'build')}));
  return [...basicRows,...rows.filter(d=>d.part==='package'),...rows.filter(d=>d.part!=='package')];
}
const freeSizeBlueprint={
  id:'free-size',name:'フリーサイズ',region:'basic',rank:0,group:'frame',regionName:'旅の基本'
};
const costs=new Map();
function catalogCost(d){
  if(d===freeSizeBlueprint)return '床・柱・梁・屋根を寸法に合わせて普請';
  if(d.fromStock)return '手持ちの完成品を置く';
  if(!costs.has(d.id)){
    const bill=d.part==='package'?packageCost(d):d.bom;
    const items=Object.entries(bill).filter(([,n])=>n);
    const first=items.slice(0,2);
    const text=billText(Object.fromEntries(first));
    costs.set(d.id,text+(items.length>2?' ほか'+(items.length-2)+'種':''));
  }
  return '目安　'+costs.get(d.id);
}
function tag(name,cls,text){
  const el=document.createElement(name);el.className=cls;if(text)el.textContent=text;return el;
}
function card(d){
  const b=tag('button','blueprint-card');b.type='button';b.dataset.blueprint=d.id;
  b.setAttribute('aria-label',d.name+'の配置を試す');
  const mount=tag('span','blueprint-mount');mount.append(blueprintImage(d.id));
  b.append(mount,tag('small','blueprint-place',d.regionName+(d.fromStock?'・手持ちの完成品':d.rank?'・第'+d.rank+'段':'')),
    tag('strong','blueprint-name',d.name),tag('small','blueprint-cost',catalogCost(d)),tag('span','blueprint-go','配置を試す →'));
  if(d.part!=='package')return b;
  const wrap=tag('div','blueprint-house');
  const plan=tag('button','blueprint-plan',houseRoofLabel(d)+'　間取りを見る');
  plan.type='button';plan.dataset.plan=d.id;plan.setAttribute('aria-label',d.name+'の間取りを見る');
  wrap.append(b,plan);return wrap;
}
export function createBlueprintCatalog(onAction){
  const page=tag('section','blueprint-book');
  page.setAttribute('aria-label','建てる・設計図一覧');
  page.innerHTML=`<div class="blueprint-paper">
    <nav class="blueprint-nav"><button type="button" data-act="book">‹ 暮らし帖に戻る</button><button type="button" data-act="manage">建てたものを管理</button></nav>
    <header class="blueprint-heading"><span class="blueprint-seal" aria-hidden="true">普<br>請</span><div><h2 tabindex="-1">建てる</h2><p>設計図を選んで、土地に重ねてみましょう。</p></div></header>
    <div class="blueprint-controls"><div class="blueprint-groups" role="group" aria-label="設計図の種類"></div>
    <div class="blueprint-filters"><label>地域<select aria-label="設計図の地域"></select></label><label>段位<select aria-label="設計図の段位"></select></label><label>図を探す<input type="search" placeholder="建物や部材の名前" aria-label="設計図の名前"></label></div></div>
    <div class="blueprint-index"><h3>設計図</h3><output aria-live="polite"></output></div>
    <div class="blueprint-grid"></div><p class="blueprint-empty" hidden>当てはまる図がありません。ほかの地域や種類を選んでみましょう。</p>
    <nav class="blueprint-paging" aria-label="設計図のページ"><button type="button" data-page="-1">← 前の頁</button><span></span><button type="button" data-page="1">次の頁 →</button></nav>
    </div>`;
  const find=s=>page.querySelector(s),grid=find('.blueprint-grid'),filters=page.querySelectorAll('select'),search=find('input');
  const [region,rank]=filters;
  const paging=find('.blueprint-paging'),output=find('output'),categories=find('.blueprint-groups');
  for(const [id,label] of Object.entries(groups)){
    const chip=tag('button','blueprint-tab',label);chip.type='button';chip.dataset.group=id;categories.append(chip);
  }
  let rows=[],group='all',pageIndex=0,scrollAt=0,picked=null;
  const pageSize=24;
  function render(){
    const term=search.value.trim().normalize('NFKC');
    const filtered=rows.filter(d=>(!region.value||region.value===d.region)&&(!rank.value||rank.value===String(d.rank))&&
      (group==='all'||group===d.group)&&(!term||d.name.normalize('NFKC').includes(term)));
    const count=filtered.length,pageCount=Math.ceil(count/pageSize);
    pageIndex=Math.max(0,Math.min(pageIndex,pageCount-1));
    const start=pageIndex*pageSize,end=Math.min(start+pageSize,count);
    for(const b of categories.children)b.setAttribute('aria-pressed',String(b.dataset.group===group));
    grid.replaceChildren(...filtered.slice(start,end).map(card));
    output.textContent=count?(count>pageSize?(start+1)+'〜'+end+'／全'+count+'図':count+'図'):'0図';
    find('.blueprint-empty').hidden=!!count;paging.hidden=pageCount<=1;
    paging.firstElementChild.disabled=!pageIndex;paging.lastElementChild.disabled=pageIndex+1>=pageCount;
    paging.querySelector('span').textContent=(pageIndex+1)+'／'+pageCount+' 頁';
  }
  function resetPage(){pageIndex=0;render();}
  region.onchange=rank.onchange=search.oninput=resetPage;
  page.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.plan){showHousePlan(REGIONAL_MODULES[b.dataset.plan]);}
    else if(b.dataset.group){group=b.dataset.group;resetPage();}
    else if(b.dataset.page){pageIndex+=Number(b.dataset.page);render();grid.querySelector('button')?.focus();}
    else if(b.dataset.blueprint){
      picked=b.dataset.blueprint;
      scrollAt=page.scrollTop;
      onAction(picked===freeSizeBlueprint.id?'free-size':'kind',picked);
    }
  });
  function setPlans(plans,keepPlace=false){
    const selectedRegion=region.value,selectedRank=rank.value;
    rows=[freeSizeBlueprint,...plans];
    if(!keepPlace){group='all';pageIndex=0;search.value='';picked=null;scrollAt=0;}
    const regions=new Map(plans.map(d=>[d.region,d.regionName]));
    region.replaceChildren(new Option('すべての地域',''),...Array.from(regions,([id,name])=>new Option(name,id)));
    const ranks=[...new Set(plans.map(d=>d.rank).filter(Boolean))].sort();
    rank.replaceChildren(new Option('すべての段位',''),...ranks.map(n=>new Option('第'+n+'段',String(n))));
    if(keepPlace&&regions.has(selectedRegion))region.value=selectedRegion;
    if(keepPlace&&ranks.includes(Number(selectedRank)))rank.value=selectedRank;
    rank.parentElement.hidden=!ranks.length;render();
  }
  function focus(){
    const target=Array.from(grid.querySelectorAll('[data-blueprint]')).find(b=>b.dataset.blueprint===picked);
    (target??find('h2')).focus({preventScroll:true});page.scrollTop=scrollAt;
  }
  return {page,setPlans,focus};
}
