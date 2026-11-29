import {frameBounds,frameGeometryKey} from './p55-free-frame.js';
import {fittedBedRecord} from './p5-bed-layout.js';
import {counter,isShopFloor} from './p55-shop-counter.js';
import {marketsForWorld} from './p5-sites.js';
import {canTrade} from './p5-trade.js';
import {equipmentOn,equipmentKey} from './p5-equipment.js';
import {REGIONAL_MODULES as regional,gardenBasinRadius} from './p5-build-catalog.js';
import {regionalGeometry,planPreview} from './p5-build-art.js';
import {createRegionalKitchen} from './p5-cooking-kitchen.js';
import {bathLayoutKey} from './private-bath-layout.js';
import {privateBathWater} from './p5-bath-water.js';
import {bathKindOf} from './p5-bath-kinds.js';
import {kitchenSite,fittingMeshOffset} from './p5-installation.js';
import * as T from './vendor/three.module.min.js';
import { wrapDelta } from './terrain.js';
import { timberTree, stumpCovered } from './living-build-land.js';
import { BUILD_MODULES } from './living-build-state.js';
import {rootedTimber} from './falling-timber.js';
import { timberCut } from './homestead-timber-section.js';
import { homesteadGeometry } from './homestead-carpentry.js';
import { hokoraCarpentry } from './kaede-hokora-mesh.js';
import {regionalAccess,drawRegionalAccess} from './p5-access.js';
import { foundationMembers, drawFoundationMember } from './homestead-foundation.js';
import { plantedFootprints } from './homestead-groundcover.js';
import { makePriceTag } from './homestead-price-tags.js';
import {regionalCoverStyle,bedLayoutKey,campMattress,matEdges,campStaff} from './camp-bedding.js';
import { campCover } from './camp-cover.js';
import { homesteadFinish } from './homestead-pigment.js';
import { makeCookingServing } from './living-craft-art.js';

const shared = new Map(), ranges = {building:100,stump:35,food:20,bathSteam:28};
const geometry = (kind,terrain,species,record,distant=false) => {
  if(regional[kind])return regionalGeometry(kind,record,distant);
  const key=kind==='stump' || (kind==='camp' && species) ? kind+'-'+species : kind+(terrain==='snow' && (kind==='roof' || kind==='hut')?'-snow':'');
  if(!shared.has(key))shared.set(key,homesteadGeometry(kind,terrain,species));
  return shared.get(key);
};
const previewColors = [0xc57561,0xc1d9c2];
function surveyFrame(kind,ok,terrain,layout,record) {
  const {width,depth}=frameBounds(BUILD_MODULES[kind],record);
  const w=width/2,d=depth/2,y=.052, coords=[];
  const line=(a,c)=>coords.push(...a,...c);
  for(const x of [-w,w])for(const z of [-d,d]){
    line([x,y,z],[x,.37,z]);
    line([x,y,z],[x-Math.sign(x)*Math.min(.24,w),y,z]);
    line([x,y,z],[x,y,z-Math.sign(z)*Math.min(.24,d)]);
  }
  const rectangle=(w,d,y)=>{
    for(const x of [-w,w])line([x,y,-d],[x,y,d]);
    for(const z of [-d,d])line([-w,y,z],[w,y,z]);
  };
  if(['floor','hut'].includes(kind))rectangle(1.6,1.4,.183);
  if(['posts','hut'].includes(kind))for(const x of [-1.44,1.44])for(const z of [-1.23,1.23])
    line([x,.18,z],[x,2.30,z]);
  if(['roof','hut'].includes(kind)){
    const top=terrain==='snow'?3.39:3.03;
    rectangle(1.85,1.65,2.23);
    line([-1.85,top,0],[1.85,top,0]);
    for(const x of [-1.85,1.85])for(const z of [-1.65,1.65])line([x,2.23,z],[x,top,0]);
  }
  if(kind==='wall')for(const y of [.18,2.23])line([-1.375,y,-1.23],[1.375,y,-1.23]);
  if(kind==='camp'){
    const m=campMattress(layout);
    if(layout!==true)for(const [from,to] of campStaff)line(from,to);
    const outline=(z,side)=>[matEdges(m,z)[side],.14,z];
    for(const z of [m.head,m.foot])line(outline(z,0),outline(z,1));
    for(let i=0;i<12;i++)for(const side of [0,1]){
      const z=m.head+(m.foot-m.head)*i/12;
      line(outline(z,side),outline(z+(m.foot-m.head)/12,side));
    }
  }
  if(kind==='stand'){rectangle(.86,.43,.88);rectangle(.89,.54,1.98);}
  if(kind==='chest'){rectangle(.56,.35,.78);}
  if(kind==='fence'){line([-.90,.79,0],[.90,.79,0]);}
  if(!ok){
    line([-w,y,-d],[w,y,d]);line([-w,y,d],[w,y,-d]);
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const ink=new T.LineBasicMaterial({color:ok?0x243731:0x762619});
  return new T.LineSegments(g,ink);
}
function fitFoundation(mesh,kind,site){
  if(mesh.userData.foundationSite===site)return;
  mesh.userData.foundationSite=site;
  const key=[kind,frameGeometryKey(regional[kind]?.part,site),site.parentId,site.x,site.y,site.z,site.yaw,site.foundationWood,site.entryBay,site.floorEntryBay].join('/');
  if(mesh.userData.foundationKey===key)return;
  removeFoundation(mesh);
  mesh.userData.foundationKey=key;
  const members=foundationMembers(regional[kind]?.part==='floor'?'floor':kind,site);
  const access=regional[kind]?regionalAccess(site):[];
  if(!members.length&&!access.length)return;
  const b=hokoraCarpentry();
  drawRegionalAccess(b,access);
  for(const member of members)drawFoundationMember(b,member);
  const frame=new T.Mesh(b.finish(),mesh.material);
  frame.name='地形に合わせた束基礎';frame.castShadow=mesh.castShadow;frame.receiveShadow=mesh.receiveShadow;
  frame.renderOrder=mesh.renderOrder;
  mesh.userData.foundation=frame;
  mesh.add(frame);
}
function removeFoundation(mesh){
  const base=mesh.userData.foundation;
  if(base){base.geometry.dispose();base.removeFromParent();delete mesh.userData.foundation;}
}
function displayedStock(stock) {
  if(!stock?.length)return [];
  const first=stock[0];
  const other=stock.find(item=>item.recipeId!==first.recipeId) || stock[1] || (first.quantity>1 && first);
  return other?[first,other]:[first];
}
function removeGoods(mesh) {
  for(const group of [...mesh.children]){
    if(group===mesh.userData.foundation || group===mesh.userData.cover)continue;
    group.traverse(part=>part.geometry?.dispose());
    group.removeFromParent();
  }
}
function putGoods(mesh,world,stock,close,counterDisplay=false) {
  const lots=close?displayedStock(stock):[];
  const previous=mesh.userData.samples;
  if(previous?.length===lots.length && lots.every((lot,i)=>
    lot.recipeId===previous[i].recipeId && lot.unitPrice===previous[i].unitPrice))return;
  removeGoods(mesh);
  mesh.userData.samples=lots.map(({recipeId,unitPrice})=>({recipeId,unitPrice}));
  const onePrice=lots.length===2 && lots[0].recipeId===lots[1].recipeId && lots[0].unitPrice===lots[1].unitPrice;
  for(const [i,lot] of lots.entries()){
    const recipe=world.recipes.find(r=>r.id===lot.recipeId);
    if(!recipe)continue;
    const x=lots.length===1?-.17:i===0?-.400:.057;
    const serving=makeCookingServing(recipe.draft);
    if(serving.skin.morphTargetInfluences)serving.skin.morphTargetInfluences[0]=1;
    serving.group.position.set(x,.914,.02);
    serving.group.scale.setScalar(.69);
    serving.group.rotation.y=i?.38:-.16;
    mesh.add(serving.group);
    if(!onePrice || i===0){
      const tag=makePriceTag(lot.unitPrice);
      tag.position.set(onePrice?-.17:x,counterDisplay?.915:.881,counterDisplay?.199:.365);
      mesh.add(tag);
    }
  }
}
function stumpKey(x,z) { return Math.floor(x/48)+','+Math.floor(z/48); }
export function createHomesteadWorld(scene,refreshCanopy,pruneUnderstory) {
  const group=new T.Group();
  group.name='旅人の野営地と餅売り棚';
  scene.add(group);
  const resident=new Map(),stumps=new Map(),cells=new Map();
  const fruitTubs=[];
  let planted, marketSites, marketPermissions, worksite=null, clearedGround;
  function setConstructionSite(site) {
    worksite=site && !site.parentId ? {...site,kind:site.kind==='hut'?'floor':site.kind} : null;
    planted=null;
  }
  function getBedRoof(bed){
    if(!bed.parentId)return null;
    const roof=world?.structures.find(s=>(s.kind==='roof'||regional[s.kind]?.part==='roof') && s.parentId===bed.parentId);
    return roof?resident.get(roof.id):null;
  }
  let occupiedBed=null;
  function setOccupiedBed(id){
    occupiedBed=id;
    for(const [key,mesh] of resident){
      if(mesh.userData.cover)mesh.userData.cover.visible=key!==id;
      if(mesh.userData.coverBed)mesh.visible=mesh.userData.coverBed!==id;
    }
  }
  const steamClock={value:0};
  let world=null,knownCuts=null,count=0,previewInk;
  const previews=[],framePreviews=new Map();
  let editorHidden=new Set();
  function releaseResident(mesh){
    if(mesh.userData.tub){
      mesh.userData.tub.dispose();delete mesh.userData.tub;
    }
    if(mesh.userData.kitchen){mesh.userData.kitchen.userData.dispose?.();mesh.userData.kitchen.removeFromParent();}
    if(mesh.userData.releaseStump)mesh.userData.releaseStump();
    else {removeFoundation(mesh);removeGoods(mesh);if(mesh.isInstancedMesh)mesh.dispose();}
    mesh.removeFromParent();
  }
  function clearResident() {
    for(const child of resident.values()){
      releaseResident(child);
    }
    resident.clear();
  }
  function dropPreview(preview) {
    removeFoundation(preview);
    preview.userData.disposeKitchens?.();
    const frame=preview.userData.surveyFrame??preview.children[0];
    preview.userData.kitchen?.userData.dispose?.();frame.geometry.dispose();frame.material.dispose();preview.removeFromParent();
  }
  function releaseUnusedFramePreviews() {
    if(!framePreviews.size)return;
    // Free-size dimensions create new meshes. Keep only those still used by
    // the preview, separately from installed geometry shared across the world.
    const active=new Set(previews.map(mesh=>mesh.geometry));
    for(const [key,geometry] of framePreviews){
      if(active.has(geometry))continue;
      geometry.dispose();
      framePreviews.delete(key);
    }
  }
  function clearPreview() {
    previews.splice(0).forEach(dropPreview);
    releaseUnusedFramePreviews();
  }
  function setBuildingPreviews(sites) {
    if(!previewInk){
      const finish=homesteadFinish();
      previewInk=previewColors.map(color=>{
        const material=finish.clone();
        material.onBeforeCompile=finish.onBeforeCompile;
        material.color.setHex(color);material.transparent=true;material.opacity=.73;
        material.side=T.FrontSide;material.depthWrite=false;material.polygonOffset=true;material.polygonOffsetFactor=-1;
        return material;
      });
    }
    let count=0;
    for(const p of sites){
      if(!p || !Object.hasOwn(BUILD_MODULES,p.kind) || ![p.x,p.y,p.z].every(Number.isFinite))continue;
      const site=fittedBedRecord(p,world?.structures??[],regional);
      const layout=p.kind==='camp'?bedLayoutKey(p):undefined;
      const form=[p.kind,p.terrain,Boolean(p.ok),layout,frameGeometryKey(regional[p.kind]?.part,p),p.length??'',site.bedFit?.width,site.bedFit?.offset].join('/');
      let mesh=previews[count];
      if(mesh?.userData.previewForm!==form){
        if(mesh)dropPreview(mesh);
        const ink=previewInk[Number(Boolean(p.ok))],def=regional[p.kind];
        if(def?.part==='package')mesh=planPreview(def,ink);
        else {
          const shape=def && site.frame ? regionalGeometry(p.kind,site,false,framePreviews) : geometry(p.kind,p.terrain,layout,site);
          mesh=new T.Mesh(shape,ink);
        }
        if(def?.part==='kitchen'){
          const kitchen=createRegionalKitchen(kitchenSite({...p,id:'preview-kitchen'}));
          kitchen.position.set(2.91,.018,-1.23);kitchen.rotation.y=0;mesh.add(kitchen);mesh.userData.kitchen=kitchen;
        }
        mesh.name='仮置き・'+BUILD_MODULES[p.kind].name;
        mesh.userData.previewForm=form;
        mesh.userData.surveyFrame=surveyFrame(p.kind,p.ok,p.terrain,layout,p);mesh.add(mesh.userData.surveyFrame);mesh.renderOrder=2;
        previews[count]=mesh;group.add(mesh);
      }
      mesh.position.set(p.x,p.y,p.z);mesh.rotation.y=p.yaw||0;
      fitFoundation(mesh,p.kind,p);
      count++;
    }
    previews.splice(count).forEach(dropPreview);
    releaseUnusedFramePreviews();
    return previews;
  }
  function setBuildingPreview(site) {setBuildingPreviews(site?[site]:[]);}
  function setBuildEditorHidden(ids) {
    editorHidden=new Set(ids);
    for(const s of world?.structures??[]){
      const mesh=resident.get(s.id);
      if(mesh)mesh.visible=!editorHidden.has(s.id);
    }
  }
  function getBuildEditorObjects(){
    const objects=[];
    for(const s of world?.structures??[]){
      const mesh=resident.get(s.id);
      if(mesh?.visible)objects.push({id:s.id,kind:s.kind,mesh});
    }
    return objects;
  }
  function readCuts() {
    const ids=world?.felledTrees || [];
    if(knownCuts===ids && ids.length===count)return;
    const previous=new Map(stumps);
    stumps.clear();cells.clear();
    const changed=[];
    for(const id of ids){
      let tree=previous.get(id);
      if(!tree){
        const standing=timberTree(id);
        if(!standing)continue;
        tree={...standing,cut:timberCut(standing)};
      }
      if(!previous.delete(id))changed.push(tree);
      stumps.set(id,tree);
      const key=stumpKey(tree.x,tree.z);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(tree);
    }
    refreshCanopy?.([...changed,...previous.values()]);
    knownCuts=ids;count=ids.length;
  }
  function setLivingWorld(living) {
    if(world===living)return;
    clearResident();clearPreview();
    world=living;
    knownCuts=null;
    readCuts();
  }
  function draw(s,kind,viewer,visible,player) {
    const stump=kind==='stump',at=stump?s.cut:s;
    const dx=wrapDelta(at.x-viewer.x), dz=wrapDelta(at.z-viewer.z), d2=dx*dx+dz*dz;
    if(stump){
      if(s.checked!==clearedGround){
        s.checked=clearedGround;s.covered=stumpCovered(clearedGround,s);
      }
      if(s.covered)return;
    }
    if(d2>(stump?ranges.stump:ranges.building)**2)return;
    visible.add(s.id);
    s=fittedBedRecord(s,world.structures,regional);
    const layout=kind==='camp'?bedLayoutKey(s):undefined;
    let mesh=resident.get(s.id);
    const distant=regional[kind]?.coverType==='bark' && !s.frame && d2>(mesh?.userData.distantRoof?17:20)**2;
    if(!mesh){
      const stock=geometry(kind,s.terrain,stump?s.kind:layout,s,distant);
      if(stump)mesh=rootedTimber(scene,s);
      if(!mesh && stump && s.cut.culms){
        mesh=new T.InstancedMesh(stock,homesteadFinish(),s.cut.culms.length);
        const stem=new T.Object3D();
        s.cut.culms.forEach((ring,i)=>{
          stem.position.set(ring.x-s.cut.x,0,ring.z-s.cut.z);
          stem.scale.set(ring.radius/.28,1,ring.radius/.28);
          stem.updateMatrix();mesh.setMatrixAt(i,stem.matrix);
        });
        mesh.computeBoundingSphere();
      } else if(!mesh)mesh=new T.Mesh(stock,homesteadFinish());
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.name=stump?'木口の残る切り株':BUILD_MODULES[kind].name;
      group.add(mesh);resident.set(s.id,mesh);
      if(stump && !mesh.userData.releaseStump){
        const scale=s.cut.culms?1:s.cut.radius/.31;
        mesh.position.y=s.cut.y-.42;
        mesh.scale.set(scale,1,scale);
      }
    } else if(!stump) mesh.geometry=geometry(kind,s.terrain,layout,s,distant);
    mesh.userData.distantRoof=distant;
    if(stump && mesh.userData.setBasinClearance && mesh.userData.clearedGround!==clearedGround){
      mesh.userData.setBasinClearance(clearedGround.basins);
      mesh.userData.clearedGround=clearedGround;
    }
    mesh.position.x=viewer.x+dx;mesh.position.z=viewer.z+dz;
    if(!stump){mesh.visible=!editorHidden.has(s.id);mesh.position.y=s.y;mesh.rotation.y=s.yaw;fitFoundation(mesh,kind,s);}
    if(regional[kind]?.part==='fitting'){
      const offset=fittingMeshOffset(s);
      mesh.position.x+=offset*Math.cos(s.yaw);mesh.position.z-=offset*Math.sin(s.yaw);
      // Access treads are built in the fixed threshold's local coordinates.
      if(mesh.userData.foundation)mesh.userData.foundation.position.x=-offset;
    }
    if(regional[kind]?.part==='bath'){
      const installed=equipmentOn(s,'tub'), bathKind=bathKindOf(s);
      let tub=mesh.userData.tub;
      const layoutKey=bathLayoutKey(s.bathLayout)+(s.bathLayout?.supply==='spring'?'/'+equipmentOn(s,'inlet'):'');
      if(tub&&mesh.userData.bathLayout!==layoutKey){tub.dispose();tub=mesh.userData.tub=null;}
      if(installed&&!tub){
        mesh.userData.bathLayout=layoutKey;
        tub=mesh.userData.tub=privateBathWater(regional[kind],steamClock,bathKind,s);
        mesh.add(tub.group);
      }
      if(tub){
        if(installed && tub.kind!==bathKind)tub.setKind(bathKind);
        if(tub.kind==='yuzu'){
          const near=installed && player && Math.abs(player.y-s.y)<4 && Math.hypot(wrapDelta(player.x-s.x),wrapDelta(player.z-s.z))<8;
          if(near)fruitTubs.push({tub,player,yaw:s.yaw});
          else tub.updateBather(null,s.yaw);
        }
        tub.group.visible=installed;
        tub.steam.visible=installed && d2<=ranges.bathSteam**2;
      }
    }
    if(regional[kind]?.part==='kitchen' && mesh.userData.equipmentKey!==equipmentKey(s)){
      mesh.userData.kitchen?.userData.dispose?.();mesh.userData.equipmentKey=equipmentKey(s);
      const kitchen=createRegionalKitchen(kitchenSite(s));
      kitchen.position.set(2.91,.018,-1.23);kitchen.rotation.y=0;mesh.add(kitchen);mesh.userData.kitchen=kitchen;
    }
    if(regional[kind]?.part==='cover'){
      if(mesh.userData.foldedLinen?.geometry.userData.mattress!==s.bedFit){
        const {grade,dye,motif}=regionalCoverStyle(regional[kind]);
        mesh.userData.foldedLinen=campCover(grade,false,s.bedFit,dye,motif);
      }
      mesh.geometry=mesh.userData.foldedLinen.geometry;mesh.material=mesh.userData.foldedLinen.material;
      mesh.userData.coverBed=s.parentId;mesh.visible=s.parentId!==occupiedBed&&!editorHidden.has(s.id);
    }
    if(kind==='camp'){
      if(!mesh.userData.cover || mesh.userData.beddingGrade!==(s.beddingGrade??0) || mesh.userData.bedLayout!==layout){
        mesh.userData.cover?.removeFromParent();
        mesh.userData.bedLayout=layout;mesh.userData.beddingGrade=s.beddingGrade??0;
        mesh.userData.cover=campCover(mesh.userData.beddingGrade,false,layout);mesh.add(mesh.userData.cover);
      }
      mesh.userData.cover.visible=s.id!==occupiedBed;
    }
    if(kind==='stand')putGoods(mesh,world,world.market?.stands[s.id]?.stock,d2<ranges.food**2);
    if(isShopFloor(s)){
      const display=mesh.userData.shopDisplay??=new T.Group();
      if(!display.parent){display.position.set(counter.x,counter.top-.914,counter.z);mesh.add(display);}
      putGoods(display,world,world.market?.stands[s.id]?.stock,d2<ranges.food**2,true);
    }
  }
  function update(time,eye,player) {
    fruitTubs.length=0;
    steamClock.value=time;
    if(!world)return;
    const markets=marketsForWorld(world);
    const permissions=(canTrade(world,'peach')?1:0)+(canTrade(world,'ryugu')?2:0);
    if(planted!==world.structures || markets!==marketSites || permissions!==marketPermissions){
      marketSites=markets;
      marketPermissions=permissions;
      planted=world.structures;
      clearedGround={structures:worksite ? [...planted,worksite] : planted};
      clearedGround.basins=clearedGround.structures.filter(s=>regional[s.kind]?.part==='basin')
        .map(s=>({x:s.x,z:s.z,radius:gardenBasinRadius}));
      const plots=plantedFootprints(clearedGround.structures);
      for(const market of markets){
        if(!canTrade(world,market.region))continue;
        for(const bay of market.bays){
          plots.push({x:bay.x,z:bay.z,w:bay.width/2,d:bay.depth/2,c:Math.cos(bay.yaw),s:Math.sin(bay.yaw)});
        }
      }
      scene.userData.homesteadPlots=plots;
      pruneUnderstory?.(plots);
    }
    readCuts();
    if(!world.structures.length && !stumps.size && !resident.size)return;
    const visible=new Set();
    for(const s of world.structures)draw(s,s.kind,eye,visible,player);
    // Eligible woods are inland, so their cell neighbourhood never straddles
    // the world seam. Wrap the eye before sampling the sparse stump index.
    if(stumps.size){
      const x=wrapDelta(eye.x),z=wrapDelta(eye.z);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        for(const tree of cells.get(stumpKey(x+48*i,z+48*j)) || [])draw(tree,'stump',eye,visible);
      }
    }
    for(const [id,mesh] of resident){
      if(visible.has(id))continue;
      releaseResident(mesh);resident.delete(id);
    }
  }
  return {updateBathFruits(body){for(const {tub,player,yaw} of fruitTubs)tub.updateBather(player,yaw,body);},setOccupiedBed,getBedRoof,setLivingWorld,setBuildingPreview,setBuildingPreviews,getBuildEditorObjects,setBuildEditorHidden,setConstructionSite,update};
}
