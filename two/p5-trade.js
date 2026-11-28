import {P5_RESOURCES, secretRegion} from './p5-resources.js';
import {count,ledgerObject,pocketFor} from './p5-ledger.js';
import {nearestRegionalTradeSite,nearbyRegionalNode} from './p5-sites.js';
import {REGIONAL} from './p5-catalog.js';

export const tradeDay = minute=>Math.floor((minute+1080)/1440);
export const canTrade=(world,region)=>Object.hasOwn(REGIONAL,region) && (!secretRegion(region)||world.contacts?.[region]?.tradePermission===true);
const fail=reason=>({ok:false,reason});
const success=message=>({ok:true,message});
const stockLimit=r=>r.unit==='g'?6:r.unit==='本'?4:12;
export function goodsAt(region){
  return Object.values(P5_RESOURCES).filter(r=>r.regions.includes(region));
}
function fits(w,r,amount){return (pocketFor(w,r.id)[0][r.id]??0)+amount<=r.limit;}
function credit(w,r,amount,paid){
  const [bag,cost]=pocketFor(w,r.id);
  bag[r.id]=(bag[r.id]??0)+amount;
  cost[r.id]=(cost[r.id]??0)+paid;
}
export function collectBasket(w,node,player){
  if(!player||!node||nearbyRegionalNode(player,node.region,w)?.id!==node.id)return fail('市の分け籠まで歩いてください。');
  const r=P5_RESOURCES[node?.resource];
  if(!r||!canTrade(w,node.region)||!r.regions.includes(node.region))return fail('分け籠の持ち主に声をかけてください。');
  const wait=(w.gatherReadyAt[node.id]??0)-Math.floor(w.worldMinute);
  if(wait>0)return fail('次の分け前は旅の時計であと'+wait+'分です。');
  if(!fits(w,r,r.amount))return fail('荷物に空きがありません。');
  credit(w,r,r.amount,0);w.gatherReadyAt[node.id]=Math.ceil(w.worldMinute)+r.regrow;
  return success(r.name+r.amount+r.unit+'を分けてもらいました。');
}
export function regionalOffer(w,region,id){
  const r=P5_RESOURCES[id];
  if(!r?.regions.includes(region)||!canTrade(w,region))return null;
  const receipt=w.p5shopPurchases[region],day=tradeDay(w.worldMinute);
  return {r,day,left:stockLimit(r)-(receipt?.day===day?(receipt.counts[id]??0):0)};
}
const visitMarket=()=>fail('取引する市の店先まで歩いてください。');
export function purchase(w,region,id,player){
  if(!nearestRegionalTradeSite(player,region,w))return visitMarket();
  const o=regionalOffer(w,region,id);
  if(!o)return fail('この店では扱っていません。');
  const {r,day,left}=o;
  if(left<1||w.wallet<r.price||!fits(w,r,r.amount))return fail(left<1?'売り切れです。明朝六時に荷が届きます。':w.wallet<r.price?'持ち銭が足りません。仕事を手伝うこともできます。':'荷物に空きがありません。');
  if(w.p5shopPurchases[region]?.day!==day)w.p5shopPurchases[region]={day,counts:{}};
  const counts=w.p5shopPurchases[region].counts;
  counts[id]=(counts[id]??0)+1;w.wallet-=r.price;credit(w,r,r.amount,r.price);
  return success(r.name+r.amount+r.unit+'を受け取りました。');
}
export function orderDelivery(w,region,id,bundles,player){
  if(!nearestRegionalTradeSite(player,region,w))return visitMarket();
  const o=regionalOffer(w,region,id);
  if(!o||!Number.isInteger(bundles)||bundles<1||bundles>40)return fail('1〜40束で発注してください。');
  if(w.bulkOrders[region])return fail('先の注文を受け取るか取り消してください。');
  const paid=o.r.price*bundles;
  if(w.wallet<paid)return fail('前金'+paid+'文が必要です。');
  w.wallet-=paid;w.bulkOrders[region]={id,bundles,paid,due:(o.day+1)*1440-1080};
  return success('翌朝六時にこの店でお渡しします。');
}
export function settleDelivery(w,region,cancel=false,player){
  if(!nearestRegionalTradeSite(player,region,w))return visitMarket();
  const order=w.bulkOrders[region];
  if(!order||!canTrade(w,region))return fail('この店で預かった注文はありません。');
  const r=P5_RESOURCES[order.id],amount=r.amount*order.bundles;
  if(cancel){
    if(!count(w.wallet+order.paid))return fail('持ち銭が上限です。');
    w.wallet+=order.paid;
  }else{
    if(w.worldMinute<order.due)return fail('荷が届くまであと'+Math.ceil(order.due-w.worldMinute)+'分です。');
    if(!fits(w,r,amount))return fail('荷物に空きがありません。店でお預かりします。');
    credit(w,r,amount,order.paid);
  }
  delete w.bulkOrders[region];
  return success(cancel?'注文を取り消し、前金を全額お返ししました。':r.name+amount+r.unit+'を受け取りました。');
}
export function finishShift(w,region,player){
  if(!nearestRegionalTradeSite(player,region,w)||!canTrade(w,region))return visitMarket();
  const day=tradeDay(w.worldMinute);
  if(w.workReceipts[region]===day)return fail('今日の分は終わりました。次の仕事は朝六時です。');
  if(!count(w.wallet+6))return fail('持ち銭が上限です。');
  w.workReceipts[region]=day;w.wallet+=6;
  return success('分け籠の仕分けを終え、手間賃六文を受け取りました。');
}
export function validTrade(w){
  const byRegion=(o,fn)=>ledgerObject(o)&&Object.entries(o).every(([r,v])=>Object.hasOwn(REGIONAL,r)&&fn(r,v));
  return byRegion(w.workReceipts,(_,v)=>count(v)&&v<=tradeDay(w.worldMinute)) &&
    byRegion(w.p5shopPurchases,(region,v)=>v&&count(v.day)&&v.day<=tradeDay(w.worldMinute)&&ledgerObject(v.counts)&&Object.entries(v.counts).every(([id,n])=>P5_RESOURCES[id]?.regions.includes(region)&&count(n)&&n<=stockLimit(P5_RESOURCES[id]))) &&
    byRegion(w.bulkOrders,(region,v)=>v&&P5_RESOURCES[v.id]?.regions.includes(region)&&count(v.bundles)&&v.bundles>=1&&v.bundles<=40&&v.paid===P5_RESOURCES[v.id].price*v.bundles&&count(v.due)&&v.due%1440===360&&v.due<=(tradeDay(w.worldMinute)+1)*1440-1080) &&
    ledgerObject(w.gatherReadyAt)&&Object.entries(w.gatherReadyAt).every(([key,time])=>{
      const parts=key.split('.');return parts.length===5&&parts[0]==='p5'&&parts[1]==='node'&&P5_RESOURCES[parts[3]]?.regions.includes(parts[2])&&parts[4]==='1'&&count(time)&&time<=Math.ceil(w.worldMinute)+P5_RESOURCES[parts[3]].regrow;
    });
}
