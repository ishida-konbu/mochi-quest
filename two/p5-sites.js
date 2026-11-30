import {createMarketPlan, marketPlanContacts, marketPlanOverlap, marketBasketSlots} from './p5-market-plans.js';
import {todaijiPoint,todaijiYaw} from './todaiji-geography.js';
import {KYO_MARKET} from './kyo-layout.js';
import {resolveOccupiedMarket} from './p5-market-legacy.js';
import {BUILD_MODULES} from './living-build-state.js';
import {touches} from './p5-build-survey.js';
import {REGIONAL} from './p5-catalog.js';
import {terrainContactHeight, wrapDelta} from './terrain.js';
import {addBenchSolids,addCookwareSolids,benchFrame,MARKET_GRILL_X,MARKET_GRILL_Z,MARKET_GRILL_TOP,COOKING_MAT,COOKING_PIVOT,worktopPoint} from './living-layout.js';
import {clearHandReach,LIVING_SITES} from './living-sites.js';
import {P5_RESOURCES,secretRegion} from './p5-resources.js';

// Centres of surveyed eight-by-six-metre work yards. The palace yard stands
// on the dry first-storey deck, above the local pool's waterline.
const yards={
  river:[7.4,74.5,'渡し場の縄仕事'], shrine:[-65.5,-126.25,'竹林の細工場'], market:[3,-55,'町衆の仕事庭'],
  spring:[162,-154,'湯宿の炊事庭'],terraces:[162,150,'稲架の仕事庭'],coast:[-186.5,161,'浜の網繕い場'],
  snow:[665,-1125,'雪囲いの干し場'],autumn:[314.8,-43.1,'谷の木挽場'],moon:[-94,289.25,'薄原の供え台'],
  dawn:[303.5,158.7,'浦の祝い支度'],kyo:[254,-858,'京の市の職人庭'],peach:[-813.5,-183.1,'里の果樹仕事'],
  ryugu:[-693,270,'板間の冷やし台'],todaiji:[...todaijiPoint(428,842),'門前の配膳所',todaijiYaw(0,428,842)],inari:[413.5,-405.5,'社外の炊事場'],
  tsuruga:[321,-1440,'船大工の仕事庭'],sakai:[-191.7,-644,'陶工の仕事庭'],
};
export const RYUGU_WORK_SHORE={x:-534,z:311,name:'里の普請浜',region:'ryugu',neutralRoute:true};
export function ryuguWorkShore(x,z,r=0){
  return Math.abs(x-RYUGU_WORK_SHORE.x)+r<23 && Math.abs(z-RYUGU_WORK_SHORE.z)+r<23;
}
const capabilities={
  river:'shape wrap puree pound',shrine:'wrap steam blanch shape',market:'grill coat shape simmer',spring:'steam blanch simmer coat',terraces:'pound shape coat steam',coast:'grill wrap coat dry',snow:'dry soak grill cool',autumn:'grill puree steam wrap',moon:'shape steam pound coat',dawn:'pound shape steam coat',kyo:'shape coat wrap puree',peach:'wrap puree steam shape',ryugu:'cool shape simmer wrap',todaiji:'shape steam blanch puree',inari:'fry simmer wrap coat',tsuruga:'soak shave simmer wrap',sakai:'grill shape fry coat'
};
function workshop(region,x,z,name,yaw=0,verge=false){
  const floorY=region==='ryugu'?()=>-36:terrainContactHeight;
  const center={x,z};
  const kitchen={...worktopPoint({x,z,yaw},verge?2.91:2.6,verge?-1.09:-1.33),yaw,width:1.55,depth:.645};
  kitchen.y=floorY(kitchen.x,kitchen.z);
  if(verge)kitchen.mat={...COOKING_MAT,back:-.44,front:2.62};
  function foot(u,v){const p=worktopPoint(kitchen,u,v);return {...p,y:floorY(p.x,p.z)};}
  const pivot=foot(...COOKING_PIVOT);
  const visitor=foot(COOKING_PIVOT[0]-.62,COOKING_PIVOT[1]+.80);
  const counter=verge?{x:x-3.05,z:z-.25}:worktopPoint({x,z,yaw},2.1,1.85);
  counter.y=floorY(counter.x,counter.z);
  return {id:'p5.workshop.'+region,kind:'workshop',region,name,...pivot,
    kitchen,table:kitchen,floorY,yaw,facing:yaw,center,counter,matEntrance:{...visitor,facing:yaw},
    capabilities:[...new Set(['steam','pound','shape',...capabilities[region].split(' '),...REGIONAL[region].tiers.map(t=>t.food.capability)])]};
}
export const REGIONAL_SITES=Object.entries(yards).map(([region,lot])=>workshop(region,...lot));
const inari=REGIONAL_SITES.find(site=>site.region==='inari');
// This strip beside the public road was reserved from building even before
// the forecourt was built. The narrow mat fits between pavement and private soil.
const inariVerge=workshop('inari',427,-413.5,inari.name,3.0720472,true);
inariVerge.workerOffsets=[[-4.6,-.53],[-6.2,-.78],[-7.9,-1.03],[-9.6,-1.37]];
const vergeSites=REGIONAL_SITES.map(s=>s===inari?inariVerge:s);
export function workshopsForWorld(world){
  return siteOccupied(inari,world?.structures)?vergeSites:REGIONAL_SITES;
}
export const regionalSiteFor=(region,world)=>workshopsForWorld(world).find(s=>s.region===region);
export function regionalSiteOverlap(x,z,r=0,world){
  return REGIONAL_MARKETS.some(s=>marketPlanOverlap(s.bays,x,z,r)) ||
    (world && marketsForWorld(world).some(s=>s.sceneryKey && marketPlanOverlap(s.bays,x,z,r))) ||
    regionalNodes.some(n=>Math.hypot(n.basket.x-x,n.basket.z-z)<.9+r) || workshopOverlap(x,z,r);
}
export function workshopOverlap(x,z,r=0){
  return REGIONAL_SITES.some(({center})=>Math.abs(center.x-x)<4.5+r&&Math.abs(center.z-z)<3.5+r);
}
export function siteOccupied(site,structures) {
  if(site===inariVerge)return false;
  if(site!==inari)return structures?.some(s=>Math.abs(s.x-site.center.x)<5.4&&Math.abs(s.z-site.center.z)<4.5);
  const yard={...site.center,yaw:0};
  return structures?.some(s=>{
    if(s.regionId && s.regionId!=='inari')return false;
    const def=BUILD_MODULES[s.kind];
    return def&&touches(yard,9,7,s,s.length??def.width,def.depth,.3);
  });
}
function canReach(p,q,limit){
  return p && p.grounded && !p.mount&&!p.vessel&&!p.skiff&&!p.activity&&!p.inWater && Math.abs(p.y-q.y)<.86 &&
    Math.hypot(wrapDelta(p.x-q.x),wrapDelta(p.z-q.z))<=limit && clearHandReach(p,q);
}
export function nearestRegionalSite(p,region,world){
  const s=regionalSiteFor(region,world);
  if(!s||siteOccupied(s,world?.structures))return null;
  return [s,s.matEntrance,s.counter].some(q=>canReach(p,q,1.85))?s:null;
}
const marketNames={
  river:'桜川の渡し市',shrine:'竹林の市',market:'蔵町の市',spring:'湯宿の市',
  terraces:'棚田の米市',coast:'松原の浜市',snow:'雪宿の市',autumn:'楓谷の市',
  moon:'薄野の月市',dawn:'初日の浜市',kyo:KYO_MARKET.name,peach:'桃の里の市',
  ryugu:'御殿の板間市',todaiji:'大仏門前の市',inari:'稲荷門前の市',
  tsuruga:'敦賀の湊市',sakai:'堺の湊市',
};
export const REGIONAL_MARKETS=REGIONAL_SITES.map(({region,floorY})=>{
  const old=LIVING_SITES.find(s=>s.region===region&&s.kind==='shop');
  const id=old?.id??(region==='kyo'?KYO_MARKET.id:'p5.market.'+region);
  return {id,region,kind:'shop',name:marketNames[region],...createMarketPlan({region},floorY)};
});
const activeMarkets=new WeakMap();
function layoutForWorld(world) {
  if(!world)return null;
  const cached=activeMarkets.get(world);
  if(cached)return cached;
  if(!(world.structures?.length || world.plots?.length))return null;
  const markets=REGIONAL_MARKETS.map((shop,i)=>resolveOccupiedMarket(shop,REGIONAL_SITES[i],world));
  const byId=new Map();
  for(const shop of markets){
    if(!shop.sceneryKey)continue;
    const resolved=marketBasketSlots(shop.bays);
    const original=regionalNodes.filter(n=>n.region===shop.region);
    for(const [i,node] of original.entries()){
      const {bay,basket,visit,compact}=resolved[i];
      byId.set(node.id,{...node,...visit,market:shop,bay,basket,compact});
    }
  }
  const result={markets,nodes:byId.size?regionalNodes.map(n=>byId.get(n.id)??n):regionalNodes};
  activeMarkets.set(world,result);
  return result;
}
export const marketsForWorld=world=>layoutForWorld(world)?.markets??REGIONAL_MARKETS;
export const marketNodesForWorld=world=>layoutForWorld(world)?.nodes??regionalNodes;
export const regionalTradeSiteFor=(region,world)=>marketsForWorld(world).find(s=>s.region===region);
export function nearestMarketBay(player,region,world){
  const shop=regionalTradeSiteFor(region,world);
  if(!shop || !player || (secretRegion(region) && !world?.contacts?.[region]?.tradePermission))return null;
  let nearest=null, best=Infinity;
  for(const bay of shop.bays){
    const dx=wrapDelta(player.x-bay.x),dz=wrapDelta(player.z-bay.z);
    if(dx*Math.sin(bay.yaw)+dz*Math.cos(bay.yaw)<.48)continue;
    const distance=Math.hypot(wrapDelta(player.x-bay.front.x),wrapDelta(player.z-bay.front.z));
    if(distance<best && canReach(player,bay.front,1.57)){nearest=bay;best=distance;}
  }
  return nearest;
}
export function nearestRegionalTradeSite(player,region,world){
  return nearestMarketBay(player,region,world) ? regionalTradeSiteFor(region,world) : null;
}
export const regionalNodes=[];
for(const site of REGIONAL_SITES){
  const {region,floorY}=site;
  const items=Object.values(P5_RESOURCES).filter(r=>r.regions.includes(region));
  const gatherable=items.filter(r=>!/(既存.*伐採|木場|仕入れ|問屋|売り|餅屋|神主|店)/.test(r.source.split(' / ').find(s=>s.startsWith(region+' '))??''));
  const choose=food=>[...new Set([...gatherable,...items].filter(r=>(r.unit==='g')===food))].slice(0,2);
  const four=[...choose(true),...choose(false)];
  const market=regionalTradeSiteFor(region),slots=marketBasketSlots(market.bays);
  for(const [i,item] of four.entries()){
    const {basket,visit,bay}=slots[i];
    regionalNodes.push({id:'p5.node.'+region+'.'+item.id+'.1',region,kind:'gather',name:item.name+'の分け籠',
      resource:item.id,...visit,y:floorY(visit.x,visit.z),basket,site,market,bay});
  }
}
export function nearbyRegionalNode(p,region,world){
  if(secretRegion(region)&&!world.contacts?.[region]?.tradePermission)return null;
  let nearest=null,best=Infinity;
  for(const node of marketNodesForWorld(world)){
    if(node.region!==region || !canReach(p,node,1.18))continue;
    const distance=Math.hypot(wrapDelta(p.x-node.x),wrapDelta(p.z-node.z));
    if(distance<best){nearest=node;best=distance;}
  }
  return nearest;
}
export function regionalContacts(world){
  activeMarkets.delete(world);
  const out=[];
  const put=(x,z,rx,rz,yaw,top,kind,support,rise,bottom)=>out.push({x,z,w:rx*2,d:rz*2,yaw,top,kind,support,rise,bottom});
  for(const s of workshopsForWorld(world)){
    if(siteOccupied(s,world.structures))continue;
    const y=s.kitchen.y+COOKING_MAT.thickness;
    addBenchSolids(s.kitchen,y,put);addCookwareSolids(s.kitchen,y,put,s.floorY);
    if(s.capabilities.some(c=>['simmer','fry','dry','soak','cool','puree','shave','grill'].includes(c))){
      const bench=benchFrame(s.kitchen),cell=worktopPoint(bench,MARKET_GRILL_X,MARKET_GRILL_Z);
      put(cell.x,cell.z,.21,.275,bench.yaw,y+MARKET_GRILL_TOP,'box',true,0,y);
    }
  }
  for(const s of marketsForWorld(world)){
    if(!secretRegion(s.region)||world.contacts?.[s.region]?.tradePermission)out.push(...marketPlanContacts(s.bays));
  }
  for(const n of marketNodesForWorld(world))if(!secretRegion(n.region)||world.contacts?.[n.region]?.tradePermission){
    const {x,y,z}=n.basket;out.push({x,z,yaw:0,w:.62,d:.62,bottom:y,top:y+.50,kind:'oval',support:true});
  }
  return out;
}
