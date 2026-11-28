import { P5_RESOURCES, localOrigin, secretRegion } from './p5-resources.js';

import {exchangeMadeProducts} from './p5-build-account.js';
import {recipeOrigins} from './p5-cooking.js';

export const ledgerObject = value => value!==null && typeof value==='object' && !Array.isArray(value);
export const count = value => Number.isSafeInteger(value) && value>=0;
export const pocketFor = (world,id) => P5_RESOURCES[id]?.unit==='g'
  ? [world.inventory,world.costs] : [world.materials,world.materialCosts];
export function createRegionalLedger(){
  return {materials:{},materialCosts:{},localStores:{},localBatches:{},localSeeds:{},p5shopPurchases:{},workReceipts:{},bulkOrders:{},gatherReadyAt:{}};
}
export function validRegionalLedger(w) {
  const validates=(bag,predicate)=>ledgerObject(bag)&&Object.entries(bag).every(([id,n])=>predicate(id,n));
  const material=(id,n)=>P5_RESOURCES[id]&&P5_RESOURCES[id].unit!=='g'&&count(n)&&n<=P5_RESOURCES[id].limit;
  return validates(w.materials,material) && validates(w.materialCosts,(id,n)=>material(id,0)&&count(n)&&n<=(w.materials[id]??0)*12)
    &&validates(w.localSeeds??{},(id,n)=>localOrigin(id)&&count(n)&&n<=99)
    &&validates(w.localBatches??{},(region,batches)=>secretRegion(region)&&Array.isArray(batches))
    &&validates(w.localStores,(region,store)=>secretRegion(region)&&validates(store,(id,row)=>localOrigin(id)===region&&
      ledgerObject(row)&&count(row.amount)&&row.amount<=P5_RESOURCES[id].limit&&count(row.cost)&&row.cost<=row.amount*12));
}
export function exchangeRegion(world,from,to) {
  if (from===to) return;
  exchangeMadeProducts(world,to);
  const seeds=world.localSeeds??={};
  for(const id of Object.keys(world.seeds)){
    const home=localOrigin(id);
    if(home&&home!==to&&!world.contacts?.[home]?.exportPermission&&world.seeds[id]){
      seeds[id]=(seeds[id]??0)+world.seeds[id];delete world.seeds[id];
    }
  }
  for(const [id,n] of Object.entries(seeds))if(localOrigin(id)===to||world.contacts?.[localOrigin(id)]?.exportPermission){
    world.seeds[id]=(world.seeds[id]??0)+n;delete seeds[id];
  }
  const store=world.localBatches??={},carried=[];
  const recipes=new Map(world.recipes.map(r=>[r.id,r]));
  const restricted=lot=>recipeOrigins(recipes.get(lot.recipeId)?.draft).find(r=>r!==to&&!world.contacts?.[r]?.exportPermission);
  for(const lot of world.batches){
    const home=restricted(lot);
    if(home)(store[home]??=[]).push(lot);
    else carried.push(lot);
  }
  for(const [home,lots] of Object.entries(store))if(home===to||world.contacts?.[home]?.exportPermission){
    store[home]=lots.filter(lot=>{
      if(restricted(lot))return true;
      carried.push(lot);return false;
    });
    if(!store[home].length)delete store[home];
  }
  world.batches=carried;
  for(const id of Object.keys(P5_RESOURCES)){
    const home=localOrigin(id);
    if(!home)continue;
    const [bag,cost]=pocketFor(world,id);
    if(home!==to && !world.contacts?.[home]?.exportPermission && bag[id]>0){
      const store=(world.localStores[home]??={});
      const old=store[id];
      store[id]={amount:(old?.amount??0)+bag[id],cost:(old?.cost??0)+(cost[id]??0)};
      delete bag[id];delete cost[id];
    }else if((home===to||world.contacts?.[home]?.exportPermission) && world.localStores[home]?.[id]){
      const row=world.localStores[home][id];bag[id]=(bag[id]??0)+row.amount;cost[id]=(cost[id]??0)+row.cost;
      delete world.localStores[home][id];
    }
  }
}
