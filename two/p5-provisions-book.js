import {P5_RESOURCES,localOrigin} from './p5-resources.js';
import {CROPS,getSeed,farmSurvey,plant,tend,plotStatus} from './p5-farming.js';
import {marketsForWorld,regionalSiteFor,RYUGU_WORK_SHORE,marketNodesForWorld,regionalTradeSiteFor,nearestMarketBay} from './p5-sites.js';
import {canTrade,goodsAt,regionalOffer,purchase,orderDelivery,settleDelivery,finishShift,tradeDay} from './p5-trade.js';
import {worldClockLabel} from './world-clock.js';
const remembered=new WeakMap();
export function renderProvisions(shared,workshop){
  const {game,world,area,el,section,select,field,number,button,details,choose,save,route}=shared;
  const {regionId:region,player}=game.state;
  const currentBay=()=>nearestMarketBay(player,game.state.regionId,world);
  const bay=currentBay(),local=regionalTradeSiteFor(region,world),site=bay&&local;
  const shopDirections='取引する市の店先まで歩いてください。';
  function change(fn,near=true){
    if(near&&(!site||currentBay()?.id!==bay.id)){choose('provisions',shopDirections);return;}
    const result=fn();if(result.ok)save();choose('provisions',result.message||result.reason);
  }
  const pick=remembered.get(world)??{};remembered.set(world,pick);
  if(site&&canTrade(world,region)){
    const shop=section((bay.main?site.name:bay.name)+'の仕入れ',area),goods=goodsAt(region);
    if(localOriginForSite(site)&&!world.contacts?.[region]?.exportPermission)shop.append(el('p','里を離れると、ここの品は帳場でお預かりします。戻ればまた荷物に入ります。'));
    if(region==='ryugu')shop.append(el('p','私設の調理場や桶湯は、海から上がった先の普請浜へ。浜で乾いた平地を測ってください。'),route(RYUGU_WORK_SHORE));
    const choices=Object.fromEntries(goods.map(r=>[r.id,r.name]));
    const preferred=pick[bay.id]??bay.merchandise;
    const selected=Object.hasOwn(choices,preferred)?preferred:goods[0].id;
    const o=regionalOffer(world,region,selected),r=o.r;
    shop.append(field('仕入れる品',select(choices,selected,id=>{pick[bay.id]=id;choose('provisions');},'仕入れる品')),
      el('p',r.amount+r.unit+'で'+r.price+'文。店先に残り'+o.left+'束。朝六時に入荷します。'),
      button('一束買う',()=>change(()=>purchase(world,region,r.id,player))));
    if(!o.left){
      shop.append(route(regionalSiteFor(region,world),'次の朝を待てる腰掛けへ'));
      for(const other of marketsForWorld(world).filter(s=>s.region!==region&&r.regions.includes(s.region)&&!localOriginForSite(s)))shop.append(route(other));
    }
    const bulk=details('取り寄せ・前金の控え',shop),order=world.bulkOrders[region];
    if(order){
      bulk.open=true;
      bulk.append(el('p',P5_RESOURCES[order.id].name+' '+order.bundles+'束、前金'+order.paid+'文。受取は'+worldClockLabel(order.due)+'から。'),
        button('荷を受け取る',()=>change(()=>settleDelivery(world,region,false,player))),button('注文を取り消す',()=>change(()=>settleDelivery(world,region,true,player))));
    }else{
      const qty=number(1,1,40,()=>{cost.textContent=(qty.valueAsNumber*r.price||0)+'文を預ける';},'取り寄せる束数');
      const cost=button(r.price+'文を預ける',()=>change(()=>orderDelivery(world,region,r.id,qty.valueAsNumber,player)));
      bulk.append(el('p','1〜40束を前払いで注文できます。翌朝六時からこの店で受け取れます。'),field('束数',qty),cost);
    }
    shop.append(button('加工品・設備部品の売買へ',()=>shared.openWares(),'living-route'));
    const work=details('市の荷分けを手伝う',area);
    if(world.workReceipts[region]===tradeDay(world.worldMinute))work.append(el('p','今日の荷分けは終わりました。'));
    else {
      const item=goods[tradeDay(world.worldMinute)%goods.length];
      work.append(el('p',item.name+'の荷に札を付けてください。どちらの棚へ運びましょう。'));
      for(const [label,food] of [['食材棚',true],['材料棚',false]])work.append(button(label,()=>change(()=>food===(item.unit==='g')?finishShift(world,region,player):{ok:false,reason:item.name+'の使い道を確かめ、もう一度仕分けてください。'})));
    }
    const seeds=Object.values(CROPS).filter(c=>c.regions.includes(region));
    if(seeds.length){const tray=section('種の分け合い',area);
      for(const c of seeds)tray.append(button(c.name+'の種一袋　'+(world.seedGifts[c.id]?c.price+'文':'初回は無料'),()=>change(()=>getSeed(world,region,c.id,player))));
    }
    if(site.size==='large'){
      const shops=details('市の売り場を巡る',area);
      for(const other of site.bays.filter(other=>other!==bay))
        shops.append(route({...other.front,name:other.name,region:site.region},other.name+'へ'));
    }
    const baskets=details('分け籠のありか',area);
    for(const node of marketNodesForWorld(world).filter(n=>n.region===region))baskets.append(route(node));
  }else{
    const hints=section('取引する市への道しるべ',area);
    hints.append(el('p',region==='kyo'?'京の市は、大路の辻を東へ入った北側の町家です。店先で食材や建材を仕入れ、加工品や設備部品を取引できます。':region==='inari'?'稲荷門前の市は、麓の第一鳥居をくぐる手前の広場にあります。広場の脇の売り場へどうぞ。':'食材や建材は各地の市で仕入れます。店先に近づくと、その土地の品を取引できます。'));
    if(canTrade(world,region)&&local)hints.append(route(local));
    else if(local){
      const introduced=world.contacts?.[region]?.localIntroduced;
      hints.append(el('p',introduced?'取次の方に、市で取引できるか尋ねましょう。':'土地の仕事場で、まず取次の方にあいさつをしましょう。'));
      if(workshop)hints.append(button(introduced?'取引の相談をする':'現地であいさつする',()=>choose('lessons')));
      else hints.append(route({...regionalSiteFor(region,world),name:'現地の取次所'}));
    }
  }
  const routes=details('各地の市への道しるべ',area);
  for(const s of marketsForWorld(world).filter(s=>s!==local&&canTrade(world,s.region)&&!localOriginForSite(s)))routes.append(route(s));
  const garden=section('畑と水田',area);
  garden.append(el('p','種を持って、仕事場から28 m以内の共同畑か自分の野営地へ。平らな地面に立つと、足元を一区画として測れます。'));
  for(const c of Object.values(CROPS).filter(c=>c.regions.includes(region)&&world.seeds[c.id]&&canTrade(world,region))){
    const s=farmSurvey(world,player,c.id),b=button(c.name+'を植える（種一袋）',()=>change(()=>plant(world,player,c.id),false));
    b.disabled=!s.ok;garden.append(el('p',s.ok?'測量済み・2.4 m四方。'+(s.irrigated?'用水あり。':'水やりが必要です。'):s.reason),b);
  }
  for(const p of world.plots.filter(p=>p.region===region&&canTrade(world,region))){
    const c=CROPS[p.crop],s=plotStatus(p,world.worldMinute);
    const row=details(c.name+'　'+(s.ready?'収穫どき':s.dry?'水待ち':Math.floor(s.growth/s.needed*100)+'%'),garden);
    row.append(route({...p,name:c.name+'の畑'}),el('p',s.ready?'実りました。畦で収穫できます。':(s.dry?'水待ち。':'生育中。')+'あと'+Math.ceil(s.needed-s.growth)+'分の生育が必要です。'),
      button('水を引く',()=>change(()=>tend(world,player,p.id,'water'),false)),button('収穫する',()=>change(()=>tend(world,player,p.id,'harvest'),false)));
  }
  const bag=details('建材を木材に加工する',area);
  for(const [id,q] of Object.entries(world.materials).filter(([id,q])=>q>0&&(!localOrigin(id)||localOrigin(id)===region))){
    const r=P5_RESOURCES[id];
    if((/Wood$/.test(id)||id==='bamboo')&&(!localOrigin(id)||world.contacts?.[localOrigin(id)]?.exportPermission))bag.append(button(r.name+'を一本加工する（手持ち'+q+r.unit+'）',()=>change(()=>{
      if(!world.materials[id]||!Number.isSafeInteger(world.wood+1))return {ok:false,reason:'加工できません。'};
      const paid=world.materialCosts[id]??0;
      world.materialCosts[id]=paid-Math.floor(paid/world.materials[id]);world.materials[id]--;world.wood++;
      return {ok:true,message:'木材一本に加工しました。'};
    },false)));
  }
}
function localOriginForSite(site){return site.region==='peach'||site.region==='ryugu';}
