import {REGIONAL} from './p5-catalog.js';
import {REGIONAL_MODULES} from './p5-build-catalog.js';
import {equipmentList,equipmentPrice,equipmentProducts} from './p5-equipment.js';
import {tradeEquipment} from './p5-equipment-book.js';
import {orderProduct,productBuyback,sellProduct} from './p5-making.js';
import {localVisible,learned} from './p5-lessons.js';
import {nearestRegionalTradeSite,regionalTradeSiteFor} from './p5-sites.js';
import {blueprintImage} from './build-editor-art.js';

export function renderMarketWares({world,game,area,el,field,select,section,button,route,choose,save},selection){
  const {player,regionId:here}=game.state;
  const stall=nearestRegionalTradeSite(player,here,world);
  if(!stall){
    const help=section('取引する場所',area),local=regionalTradeSiteFor(here,world);
    help.append(el('p','品物の売り買いは、市の店先でできます。'));
    if(local && localVisible(world,here,here) && (!REGIONAL[here].secret || world.contacts[here]?.tradePermission))help.append(route(local));
    return;
  }
  const panel=section(stall.name+'の品台',area);
  const regions=Object.values(REGIONAL).filter(r=>localVisible(world,r.id,here));
  if(!regions.some(r=>r.id===selection.region))selection.region=here;
  const designs=Object.values(REGIONAL_MODULES).filter(d=>d.region===selection.region && d.rank===selection.rank && d.part!=='package');
  const goods=designs.flatMap(d=>[d,...equipmentList(d.id)]);
  const item=goods.find(d=>d.id===selection.id)??goods.find(d=>d.part==='work')??goods[0];
  function filter(label,options,current,onSelect){
    return field(label,select(options,String(current),v=>{onSelect(v);choose('wares');},label));
  }
  panel.append(filter('産地',Object.fromEntries(regions.map(r=>[r.id,r.name])),selection.region,v=>{selection.region=v;selection.id=null;}),
    filter('段位',Object.fromEntries([1,2,3,4,5].map(n=>[n,'第'+n+'段'])),selection.rank,v=>{selection.rank=Number(v);selection.id=null;}),
    filter('取引する品',Object.fromEntries(goods.map(d=>[d.id,d.name])),item.id,v=>{selection.id=v;}));
  const held=world.madeProducts[item.id]??0,part=Object.hasOwn(equipmentProducts,item.id);
  const asking=equipmentPrice(item.bom),buyback=part?item.bom.coins:productBuyback(item);
  const picture=el('figure',undefined,'market-ware');picture.append(blueprintImage(item.id),el('figcaption',item.name+'　手持ち '+held+'点'));panel.append(picture);
  const buyable=learned(world,item.region,item.rank,'build');
  if(!buyable)panel.append(el('p','この品を仕入れるには、産地で第'+item.rank+'段の建築指南を受けましょう。'));
  function trade(action){
    const result=part?tradeEquipment(world,player,game.state.regionId,item.id,action):
      action==='buy'?orderProduct(world,stall,item.id,true,player):sellProduct(world,player,game.state.regionId,item.id);
    if(result.ok)save();
    choose('wares',result.message||result.reason);
  }
  const buy=button('一つ買う　'+asking+'文',()=>trade('buy'));
  const sell=button('一つ売る　'+buyback+'文',()=>trade('sell'));
  buy.disabled=!buyable||world.wallet<asking||held>=100000;
  sell.disabled=held<=0||!Number.isSafeInteger(world.wallet+buyback);
  const actions=el('div',undefined,'actions');actions.append(buy,sell);panel.append(actions);
}
