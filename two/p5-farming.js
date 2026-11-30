import {REGIONS,landholdingRegionAt,terrainContactHeight,waterSurfaceAt,nearRoad,staticVolumeAt,wrapDelta} from './terrain.js';
import {BUILD_MODULES} from './living-build-state.js';
import {touches} from './p5-build-survey.js';
import {P5_RESOURCES} from './p5-resources.js';
import {regionalSiteFor,regionalSiteOverlap,workshopOverlap,nearestRegionalTradeSite} from './p5-sites.js';
import {count,ledgerObject} from './p5-ledger.js';
import {canTrade} from './p5-trade.js';
import {inGoshoEstate} from './gosho-layout.js';

const crops=[
  ['rice','白もち米',3,400,6,['terraces']],['brownRice','玄もち米',3,400,6,['terraces']],
  ['azuki','小豆',2,160,5,['terraces','market']],['herb','よもぎ',1,90,4,['river','shrine']],
  ['millet','粟',2,160,5,['moon','terraces']],['yuzu','柚子',4,80,8,['dawn'],2],
  ['chestnut','栗',4,160,8,['autumn'],3],['peachFruit','桃',4,160,10,['peach'],3],
];
export const CROPS=Object.fromEntries(crops.map(([id,name,days,yieldGrams,price,regions,repeat=0])=>
  [id,{id,name,days,yieldGrams,price,regions,repeat,seed:'p5.seed.'+id}]));
const fail=reason=>({ok:false,reason}), ok=message=>({ok:true,message});
const dist=(a,b)=>Math.hypot(wrapDelta(a.x-b.x),wrapDelta(a.z-b.z));
const rice=id=>id==='rice'||id==='brownRice';
export function getSeed(world,region,id,player){
  if(!nearestRegionalTradeSite(player,region,world))return fail('種は市の店先でお分けします。');
  const crop=CROPS[id];if(!crop?.regions.includes(region)||!canTrade(world,region))return fail('この土地では扱っていない種です。');
  const cost=world.seedGifts[id]?crop.price:0;
  if(world.wallet<cost||(world.seeds[id]??0)>=99)return fail('持ち銭と種袋の空きを確認してください。');
  world.wallet-=cost;world.seeds[id]=(world.seeds[id]??0)+1;world.seedGifts[id]=true;
  return ok(crop.name+'の種を一袋受け取りました。');
}
export function farmGroundClear(x,z,y,id){
  for(const u of [-1.2,0,1.2])for(const v of [-1.2,0,1.2]){
    const h=terrainContactHeight(x+u,z+v);
    if(Math.abs(h-y)>(rice(id)?.32:.48)||h-waterSurfaceAt(x+u,z+v,0,h)<.18||staticVolumeAt(x+u,z+v,h+.04,.46,1.65))return false;
  }
  return true;
}
export function farmSurvey(world,player,id){
  const c=CROPS[id],region=REGIONS[landholdingRegionAt(player.x,player.z)].id;
  if(inGoshoEstate(player.x,player.z,1.2)||!c?.regions.includes(region)||!canTrade(world,region)||!player.grounded||player.inWater||player.mount||player.vessel||player.skiff||player.activity)return fail('適した景の地面に降りてください。');
  if(!(world.seeds[id]>0))return fail('現地の市で種を一袋受け取ってください。');
  if(world.plots.length>=48||world.nextPlotId>=Number.MAX_SAFE_INTEGER)return fail('手入れできる区画は48面までです。');
  const site=regionalSiteFor(region),camp=world.structures.find(s=>s.kind==='camp'&&dist(s,player)<24);
  if(!camp&&dist(site,player)>28)return fail('仕事場の近くの共同畑か、自分の野営地の空き地を選んでください。');
  const x=Math.round(player.x*2)/2,z=Math.round(player.z*2)/2,y=terrainContactHeight(x,z);
  if(regionalSiteOverlap(x,z,1.5,world)||nearRoad(x,z,2)||world.structures.some(s=>{const def=BUILD_MODULES[s.kind];return def&&touches({x,z,yaw:0},2.4,2.4,s,def.width,def.depth,.35);})||world.plots.some(p=>dist(p,{x,z})<3.45))
    return fail('仕事台や道を空け、別の空き地へ移動してください。');
  if(!farmGroundClear(x,z,y,id))return fail('水ぎわ・急な斜面・建物を避け、平らな土地を選んでください。');
  return {ok:true,x,z,y,region,campId:camp?.id??null,irrigated:rice(id)&&region==='terraces'&&dist(site,player)<28};
}
export function plant(world,player,id){
  const s=farmSurvey(world,player,id);if(!s.ok)return s;
  const {x,y,z,region,campId,irrigated}=s,t=Math.floor(world.worldMinute);
  world.seeds[id]--;world.plots.push({id:'p5.plot.'+world.nextPlotId++,crop:id,x,y,z,region,campId,irrigated,
    planted:t,lastMinute:t,waterUntil:t+1440,growth:0,harvests:0});
  return ok(CROPS[id].name+'を植えました。'+(irrigated?'共同の用水が届きます。':'一日分の水をあげました。'));
}
export function plotStatus(plot,minute){
  const c=CROPS[plot.crop],needed=1440*(plot.harvests&&c.repeat?c.repeat:c.days);
  const t=Math.floor(minute),wet=plot.irrigated?t:Math.min(plot.waterUntil,t);
  const growth=Math.min(needed,plot.growth+Math.max(0,wet-plot.lastMinute));
  return {growth,needed,ready:growth>=needed,dry:!plot.irrigated&&t>=plot.waterUntil};
}
export function tend(world,player,id,action){
  const plot=world.plots.find(p=>p.id===id);if(!plot||dist(plot,player)>3||Math.abs(plot.y-player.y)>1.3||!player.grounded||!canTrade(world,plot.region))return fail('区画の畦まで歩いてください。');
  const status=plotStatus(plot,world.worldMinute),now=Math.floor(world.worldMinute),crop=CROPS[plot.crop];
  if(action==='water'){
    plot.growth=status.growth;plot.lastMinute=now;plot.waterUntil=now+1440;
    return ok('水を引きました。旅の時計で一日分です。');
  }
  if(action!=='harvest'||!status.ready)return fail('収穫までもう少しです。');
  const grams=(world.inventory[crop.id]??0)+crop.yieldGrams;
  if(grams>P5_RESOURCES[crop.id].limit||rice(crop.id)&&(world.materials.riceStraw??0)+4>P5_RESOURCES.riceStraw.limit)return fail('収穫を入れる空きを用意してください。');
  world.inventory[crop.id]=grams;
  if(rice(crop.id))world.materials.riceStraw=(world.materials.riceStraw??0)+4;
  if(crop.repeat)Object.assign(plot,{growth:0,lastMinute:now,waterUntil:now,harvests:plot.harvests+1});
  else world.plots=world.plots.filter(p=>p!==plot);
  return ok(crop.name+crop.yieldGrams+'g'+(rice(crop.id)?'と稲藁4個':'')+'を収穫しました。');
}
export function validFarming(w){
  const ids=new Set(),seedMap=(o,fn)=>ledgerObject(o)&&Object.entries(o).every(([id,v])=>Object.hasOwn(CROPS,id)&&fn(v));
  return seedMap(w.seeds,n=>count(n)&&n<=99)&&seedMap(w.seedGifts,v=>v===true)&&count(w.nextPlotId)&&w.nextPlotId>0&&Array.isArray(w.plots)&&w.plots.length<=48&&w.plots.every(p=>{
    const c=CROPS[p?.crop];if(!c||!/^p5\.plot\.[1-9]\d*$/.test(p.id)||+p.id.slice(8)>=w.nextPlotId||ids.has(p.id))return false;
    ids.add(p.id);
    if(w.plots.some(other=>other!==p && other && dist(other,p)<3.45))return false;
    // Preserve fields recorded before market frontages were reserved for new planting.
    if(workshopOverlap(p.x,p.z,1.5)||nearRoad(p.x,p.z,2))return false;
    return c.regions.includes(p.region)&&[p.x,p.y,p.z].every(Number.isFinite)&&Math.abs(p.x)<1600&&Math.abs(p.z)<1600&&
      REGIONS[landholdingRegionAt(p.x,p.z)].id===p.region&&Math.abs(terrainContactHeight(p.x,p.z)-p.y)<.05&&typeof p.irrigated==='boolean'&&(!p.irrigated||rice(p.crop)&&p.region==='terraces'&&dist(p,regionalSiteFor(p.region))<29)&&
      count(p.planted)&&count(p.lastMinute)&&p.planted<=p.lastMinute&&p.lastMinute<=w.worldMinute&&count(p.waterUntil)&&p.waterUntil<=p.lastMinute+1440&&count(p.growth)&&p.growth<=c.days*1440&&count(p.harvests)&&(!p.harvests||c.repeat>0);
  });
}
