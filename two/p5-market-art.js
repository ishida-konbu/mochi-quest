import * as T from './vendor/three.module.min.js';
import { fillMarketBowl } from './p5-market-food.js';
import { InkForm } from './ryugu-ink.js';
import { cookingAtlas } from './cooking-atlases.js';
import { marketSignMaterial } from './civic-art.js';
import { terrainContactHeight } from './terrain.js';
import { createMarketBay } from './p5-market-stalls.js';
import { marketStock } from './p5-market-displays.js';
import { marketFabricMaterial,marketTiles } from './p5-market-textiles.js';

// Cloth dyes, the form of the wares in the front basket, and their local colour.
const stock = {
  market:['#8d7156','salt','#dfd9bd'], terraces:['#8b875e','grain','#d8c89c'], kyo:['#676375','grain','#d8c89c'],
  river:['#9a655e','blossom','#cc8f93'], shrine:['#586d52','leaves','#637646'],
  spring:['#736352','nuts','#855f40'], coast:['#456977','salt','#e9dfcb'],
  snow:['#596779','nuts','#80543d'], autumn:['#9b6248','chestnuts','#935631'],
  moon:['#776c4c','grain','#d7b466'], dawn:['#a06743','yuzu','#dcab45'],
  peach:['#9a6d72','peaches','#dc9d8f'], ryugu:['#4c7379','leaves','#587f64'],
  todaiji:['#756552','lotus','#c6ab79'], inari:['#a4563f','tofu','#d6a653'],
  tsuruga:['#53645e','kelp','#555b42'], sakai:['#6a5861','sesame','#58483e'],
};
const cube = new T.BoxGeometry(1,1,1);
const bowl = new T.LatheGeometry([[.06,0],[.16,.012],[.22,.104],[.232,.139],[.226,.151],
  [.215,.151],[.209,.13],[.189,.082],[.125,.028],[0,.024]].map(p=>new T.Vector2(...p)),32);
const jar = new T.LatheGeometry([[.08,0],[.13,.012],[.16,.085],[.173,.19],[.152,.269],
  [.092,.314],[.085,.36],[.103,.362],[.103,.381],[.078,.38],[.071,.35]].map(p=>new T.Vector2(...p)),32);
const modelCache=new Map(), signCache=new Map();
const plane=new T.PlaneGeometry(1,1);
let material;
function counterGeometry(site) {
  const form=new InkForm({wood:0,rice:1,clay:3,wicker:4,cloth:4,leaf:5},4,2),[dye,ware,tint]=stock[site.region];
  function box(x,y,z,w,h,d,color,tile='wood',rotation) {
    form.draw(cube,[x,y,z],[w,h,d],color,rotation,tile);
  }
  const c=site.counter,co=Math.cos(site.yaw),si=Math.sin(site.yaw);
  for(const u of [-.73,.73])for(const v of [-.286,.286]){
    const ground=site.region==='ryugu'?c.y:terrainContactHeight(c.x+u*co+v*si,c.z-u*si+v*co);
    const foot=ground-c.y-.025,head=.752;
    box(u,(head+foot)/2,v,.096,head-foot,.096,'#876b4e');
  }
  for(const u of [-.73,.73])box(u,.62,0,.075,.13,.59,'#796046');
  for(const v of [-.286,.286])box(0,.66,v,1.51,.107,.073,'#8e7051');
  for(let i=0;i<4;i++)box(0,.754,(i-1.5)*.19,1.76,.072,.188,i%2?'#be9f74':'#c7a980');
  // Two uprights tenoned through the rear plank carry the nameboard.
  for(const u of [-.62,.62])box(u,1.18,-.30,.06,1.02,.063,'#745b44');
  box(0,1.535,-.30,1.58,.39,.062,'#775a3f');
  box(0,.795,.10,1.36,.012,.52,dye,'cloth');
  form.draw(jar,[.53,.80,-.006],[1,1,1],'#a37857',undefined,'clay');
  form.draw(jar,[.284,.802,-.13],[.78,.84,.78],'#727b65',undefined,'clay');
  if(!['fryOil','marketSoySauce'].includes(site.merchandise)) {
    form.draw(bowl,[-.31,.804,.075],[1.24,1,1.02],'#b79c6a',undefined,'wicker');
    fillMarketBowl(form,ware,tint);
  }else{
    form.draw(jar,[-.38,.802,.07],[.93,1.02,.93],'#8f704e',undefined,'clay');
    form.draw(jar,[-.12,.802,-.05],[.65,.72,.65],'#858774',undefined,'clay');
  }
  return form.geometry();
}
export function createMarketCounter(site) {
  const modelKey=[site.id,site.counter.x,site.counter.z,site.yaw].join('|');
  let geometry=modelCache.get(modelKey);
  if(!geometry){geometry=counterGeometry(site);modelCache.set(modelKey,geometry);}
  material??=new T.MeshStandardMaterial({map:cookingAtlas('materials'),vertexColors:true,side:T.DoubleSide,roughness:.92});
  let sign=signCache.get(site.id);
  if(!sign){sign=marketSignMaterial(site.name,stock[site.region][0]);signCache.set(site.id,sign);}
  const root=new T.Group(),stand=new T.Mesh(geometry,material),label=new T.Mesh(plane,sign);
  stand.castShadow=stand.receiveShadow=true;
  label.position.set(0,1.535,-.266);label.scale.set(1.51,.35,1);
  root.name=site.name;root.position.set(site.counter.x,site.counter.y,site.counter.z);root.rotation.y=site.yaw;
  root.add(stand,label);return root;
}

export function dressMarketBays(site,root){
  for(const bay of site.bays){
    if(bay.existing)continue;
    root.add(createMarketBay(bay,site.name));
    if(bay.style==='counter')root.add(createMarketCounter({
      id:bay.id,region:site.region,name:bay.main?site.name:bay.name,
      merchandise:bay.merchandise,counter:bay.display,yaw:bay.yaw,
    }));
  }
}

// Keep share-basket contents recognizable from the upright sign above each
// one. Batch their piles around a local origin for stable GPU coordinates.
export function marketBasketGoods(nodes){
  const {basket:base}=nodes[0],form=new InkForm(marketTiles,4,3);
  for(const {basket,resource} of nodes)marketStock(form,basket.x-base.x,basket.y-base.y+.30,basket.z-base.z,resource);
  const mesh=new T.Mesh(form.geometry(),marketFabricMaterial());
  mesh.position.set(base.x,base.y,base.z);mesh.castShadow=mesh.receiveShadow=true;
  mesh.userData.dispose=()=>mesh.geometry.dispose();
  return mesh;
}
