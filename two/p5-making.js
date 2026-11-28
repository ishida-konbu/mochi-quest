import {renderEquipment} from './p5-equipment-book.js';
import {REGIONAL_MODULES as defs,movableGoods} from './p5-build-catalog.js';
import {REGIONAL,NPCS} from './p5-catalog.js';
import {learned,localVisible} from './p5-lessons.js';
import {equipmentPrice} from './p5-equipment.js';
import {billText,shortage,debit,allowedBuild} from './p5-build-account.js';
import {packageCost,packagePlan} from './p5-build-plan.js';
import {regionalSiteFor,nearestRegionalSite,regionalTradeSiteFor,nearestRegionalTradeSite,workshopsForWorld,siteOccupied} from './p5-sites.js';
import {nearGiftRecipient} from './living-sites.js';
import {wrapDelta} from './terrain.js';
import {nearBuildStructure} from './living-build.js';
import {makingPreview} from './p5-making-preview.js';
export {createMakingState,validMakingState} from './p5-build-account.js';

const pages=new WeakMap(),fail=reason=>({ok:false,reason});
export function orderProduct(world,site,id,buy=false,player){
  const d=defs[id];
  if(buy&&(!site||nearestRegionalTradeSite(player,site.region,world)?.id!==site.id))return fail('加工品を扱う市の店先まで歩いてください。');
  if(!d || d.part==='package' || !site || site.id!==(buy?regionalTradeSiteFor:regionalSiteFor)(site.region)?.id || !localVisible(world,d.region,site.region))
    return fail('現地の職人の作業台へお越しください。');
  if(!learned(world,d.region,d.rank,buy?'build':'make'))return fail('先に職人からこの段の技法を教わってください。');
  if((world.madeProducts[id]??0)>=100000)return fail('完成品を受け取る場所がありません。');
  const bom=buy?{coins:equipmentPrice(d.bom)}:d.bom;
  const missing=shortage(world,bom);if(missing)return fail(missing);
  debit(world,bom);world.madeProducts[id]=(world.madeProducts[id]??0)+1;
  return {ok:true,message:d.name+'を一つ'+(buy?'仕入れました。':'仕上げました。')};
}
// Apply the same material valuation as the asking price. The shop keeps half.
export const productBuyback = def => Math.floor(equipmentPrice(def.bom)/2);
export function sellProduct(world,player,region,id){
  const def=defs[id];
  if(!def || def.part==='package' || !nearestRegionalTradeSite(player,region,world) ||
    !localVisible(world,def.region,region))return fail('売る品を持って、市の店先へ来てください。');
  if(!(world.madeProducts[id]>0))return fail('手元に売れる品がありません。');
  const payment=productBuyback(def);
  if(!Number.isSafeInteger(world.wallet+payment))return fail('銭入れがいっぱいです。');
  world.madeProducts[id]--;world.wallet+=payment;
  return {ok:true,message:def.name+'を一つ、'+payment+'文で売りました。'};
}
export function storeProduct(world,chest,id,deposit){
  if(!world.structures.some(s=>s.kind==='chest'&&s.id===chest?.id) || !defs[id])return fail('道具櫃と完成品を選んでください。');
  if(REGIONAL[defs[id].region].secret&&chest.regionId!==defs[id].region&&!world.contacts?.[defs[id].region]?.exportPermission)return fail('この品は産地の道具櫃に収めてください。');
  const bag=world.storedProducts[chest.id]??{},from=deposit?world.madeProducts:bag,to=deposit?bag:world.madeProducts;
  if(!(from[id]>0)||(to[id]??0)>=100000)return fail('移す完成品か収納先の空きが足りません。');
  from[id]--;to[id]=(to[id]??0)+1;world.storedProducts[chest.id]=bag;
  return {ok:true,message:defs[id].name+(deposit?'を道具櫃に収めました。':'を取り出しました。')};
}
const functions={floor:'歩ける板床・柱脚の継ぎ手',post:'板床の角に建つ柱',beam:'二本の柱頭を結ぶ梁',roof:'四辺の梁に掛ける屋根',wall:'梁下の腰壁・建具の開口',fitting:'開口で開閉する戸',furniture:'床・地面に置く家具',bed:'寝返りを打って休める寝床',linen:'寝台に敷く布',pillow:'寝台の頭側につける枕',cover:'寝返りに沿う掛け物',bath:'いつでも湯に入れる浴槽',kitchen:'蒸す・搗く・成形と地域の調理工程',work:'職人に習う道具・工芸品',ornament:'庭や床を飾る工芸品',rail:'縁側の高欄',basin:'庭の浅い水盤',step:'通り道の踏み段',package:'部材ごとに組み上げる一括普請'};
const mountUses={garden:'地面の独立基礎に据える私宅の庭飾り',ridge:'瓦屋根の棟の端に据える飾り',eave:'瓦屋根の軒先に留める瓦'};
export function renderMaking(shared,site){
  const {world,area,el,game,button,section,select,field,choose,save}=shared,here=game.state.regionId,player=game.state.player;
  const page=pages.get(world)??{region:here,rank:1,part:'work'};pages.set(world,page);
  const regions=Object.values(REGIONAL).filter(r=>localVisible(world,r.id,here));
  if(!regions.some(r=>r.id===page.region))page.region=regions[0].id;
  const region=REGIONAL[page.region],tier=region.tiers[page.rank-1];
  const choices=Object.values(defs).filter(d=>d.region===page.region&&d.rank===page.rank);
  const d=choices.find(o=>o.id===page.id)??choices.find(o=>o.part===page.part)??choices[0];
  const pick=(values,current,text,change)=>field(text,select(values,current,v=>{change(v);choose('making');},text));
  const top=section('作りたい品を選ぶ',area);
  top.append(pick(Object.fromEntries(regions.map(r=>[r.id,r.name])),page.region,'地域',v=>{page.region=v;page.id=null;}),
    pick(Object.fromEntries([1,2,3,4,5].map(i=>[i,'第'+i+'段'])),String(page.rank),'職人の腕前',v=>{page.rank=Number(v);page.id=null;}),
    pick(Object.fromEntries(choices.map(a=>[a.id,a.name])),d.id,'作るもの',v=>{page.id=v;page.part=defs[v].part;}));
  renderEquipment(shared,site,d);
  const figure=el('figure',undefined,'living-sample'),canvas=el('canvas');
  figure.append(canvas,el('figcaption',d.name+'　'+(mountUses[d.mount]??functions[d.part])));top.append(figure);
  const range=s=>Math.hypot(wrapDelta(s.x-player.x),wrapDelta(s.z-player.z));
  const previewSite=site??workshopsForWorld(world).filter(s=>localVisible(world,s.region,game.state.holdingsRegion??here)&&!siteOccupied(s,world.structures))
    .reduce((closest,s)=>!closest||range(s)<range(closest)?s:closest,null);
  makingPreview(canvas,d,shared,previewSite,!site);
  if(d.part==='package'){
    const bill=packageCost(d),count=packagePlan(d).length;
    top.append(el('p',count+'点分の材料と工賃　'+billText(bill)+'。地面の傾きによって、土台に使う木材が増えます。'));
  }else top.append(el('p','材料と工賃　'+billText(d.bom)),el('p','手持ちの完成品　'+(world.madeProducts[d.id]??0)+'点'));
  const b=learned(world,d.region,d.rank,'build'),m=learned(world,d.region,d.rank,'make');
  const issuer=NPCS[tier.make.issuer]?.name??'職人';
  top.append(el('p','製作指南　'+issuer+'「'+tier.make.name+'」'+(m?'（習得済み）':'（未習得）')+' ／ 建築指南　'+(NPCS[tier.build.issuer]?.name??'大工')+(b?'（習得済み）':'（未習得）')));
  const finish=r=>{if(r.ok)save();choose('making',r.message||r.reason);};
  const atBench=()=>nearestRegionalSite(player,game.state.regionId,world);
  const atShop=()=>nearestRegionalTradeSite(player,game.state.regionId,world);
  if(d.part!=='package'&&site?.id===regionalSiteFor(here)?.id){
    const make=button('作業台で仕上げる',()=>{
      const at=atBench();if(!at || at.id!==site.id)return finish(fail('作業台に近づいてください。'));
      const commit=()=>orderProduct(world,atBench(),d.id);
      if(shared.performMaking)shared.performMaking(d,site,commit,finish);else finish(commit());
    });
    make.disabled=!m||!!shortage(world,d.bom);top.append(make);
  }else if(d.part!=='package')top.append(shared.route(regionalSiteFor(page.region,world),'職人の作業台へ'));
  if(d.part!=='package' && (b || world.madeProducts[d.id]>0)){
    if(atShop())top.append(button('市でこの品を取引する',()=>shared.openWares(d),'living-route'));
    else if(localVisible(world,here,here)&&(!REGIONAL[here].secret||world.contacts[here]?.tradePermission))
      top.append(shared.route(regionalTradeSiteFor(here,world),'加工品を扱う市へ'));
  }
  const build=button('この品を置く',()=>choose('build','',d.id));build.disabled=!allowedBuild(world,d,here);top.append(build);
  const chest=nearBuildStructure(world,player,'chest'),recipient=nearGiftRecipient(game.state,game.storyCollisions);
  if(chest && d.part!=='package'){
    const put=button('道具櫃に収める',()=>finish(storeProduct(world,nearBuildStructure(world,player,'chest'),d.id,true)));
    put.disabled=!(world.madeProducts[d.id]>0);
    const take=button('道具櫃から出す',()=>finish(storeProduct(world,nearBuildStructure(world,player,'chest'),d.id,false)));
    take.disabled=!(world.storedProducts[chest.id]?.[d.id]>0);top.append(put,take);
  }
  if(recipient&&movableGoods.includes(d.part)&&(world.madeProducts[d.id]??0)>0)top.append(button(recipient.name+'に贈る',()=>{
    if(nearGiftRecipient(game.state,game.storyCollisions)?.id!==recipient.id||!(world.madeProducts[d.id]>0))return;
    world.madeProducts[d.id]--;finish({ok:true,message:d.name+'を手渡しました。'});
  }));
}
