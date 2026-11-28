import {cookwareProfile} from './p5-cookware-profile.js';
import {fittedBedRecord} from './p5-bed-layout.js';
import {leafTop} from './p55-door-track.js';
import {REGIONAL_MODULES as defs} from './p5-build-catalog.js';
import {equipmentOn,missingEquipment,equipmentProducts} from './p5-equipment.js';
import {SOAK_SECONDS,TUB_STEP_SECONDS,kettleBerth} from './bathing.js';
import {bathContains,bathMaterials,regionalBathLayout} from './private-bath-layout.js';
import {bathDimensions} from './p5-bath-profile.js';
export {bathDimensions} from './p5-bath-profile.js';
import {REGIONAL} from './p5-catalog.js';
import {regionalCoverStyle} from './camp-bedding.js';
import {wrapDelta} from './terrain.js';
import {COOKING_PIVOT,worktopPoint} from './living-layout.js';
import {clearHandReach} from './living-sites.js';
import {point,touches,fail} from './p5-build-survey.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function kitchenSite(record){
  const def=defs[record.kind],{region,rank}=def;
  const kitchen={...point(record,2.91,-1.23),yaw:record.yaw,y:record.y,floorY:record.y,width:1.55,depth:.645};
  const sitePoint=(u,v)=>({...worktopPoint(kitchen,u,v),y:record.y+.018,facing:record.yaw});
  const capabilities=new Set(['steam','pound','shape','coat',...(rank>=2?['wrap','soak']:[])]);
  for(const tier of REGIONAL[region].tiers.slice(0,rank))for(const c of tier.food.capability.split(/[, ・/+]+/))capabilities.add(c);
  const tool=slot=>equipmentProducts[record.equipment?.[slot]?.kind]??def;
  const stove=tool('stove'),mortar=tool('mortar');
  const cookware={stove:cookwareProfile(stove.region,stove.rank),mortar:cookwareProfile(mortar.region,mortar.rank)};
  return {cookware,id:record.id,region:record.regionId,origin:region,kind:'workshop',name:def.name,privateKitchen:true,equipmentMissing:missingEquipment(record),
    yaw:record.yaw,...sitePoint(...COOKING_PIVOT),matEntrance:sitePoint(COOKING_PIVOT[0]-.62,COOKING_PIVOT[1]+.8),
    table:kitchen,kitchen,floorY:()=>record.y,equipment:{bench:equipmentOn(record,'bench'),stove:equipmentOn(record,'stove'),mortar:equipmentOn(record,'mortar')},capabilities:[...capabilities].filter(c=>equipmentOn(record,['pound','puree','shave'].includes(c)?'mortar':['steam','grill','fry','simmer'].includes(c)?'stove':'bench'))};
}
function installedBathName(def,record){
  const material=record.bathLayout?.material;
  if(material && bathMaterials[material] && material!==regionalBathLayout(def).material)
    return bathMaterials[material]+'の湯船';
  return def.name;
}
export function nearbyInstallation(world,player,wanted){
  if(!player?.grounded||player.activity||player.skiff||player.mount||player.vessel||player.inWater&&!(player.privateWaterLevel!=null||occupiedBath(world,player)))return null;
  let best=null;
  for(const record of world.structures){
    const def=defs[record.kind],kind=def?.part;
    if(!['bed','bath','kitchen','fitting'].includes(kind) || wanted&&wanted!==kind ||
      Math.abs(record.y-player.y)>1 || distance(record,player)>8)continue;
    let site,approach,label,limit=1.58;
    if(kind==='kitchen'){
      site=kitchenSite(record);
      approach=distance(player,site)<distance(player,site.matEntrance)?site:site.matEntrance;
      label=def.name+'で餅をつくる';
    }else if(kind==='bath'){
      const b=bathDimensions(def,record),wet=inBath(record,b,player);
      if(!wet&&!wanted&&equipmentOn(record,'tub'))continue;
      approach=wet?player:{...point(record,b.x,b.steps[0].z),y:record.y+b.steps[0].top};
      site=record;label=installedBathName(def,record)+'につかる';limit=1.24;
    }else if(kind==='bed'){
      const cover=world.structures.find(s=>s.parentId===record.id&&defs[s.kind]?.part==='cover');
      const style=cover?regionalCoverStyle(defs[cover.kind]):{};
      const fitted=fittedBedRecord(record,world.structures,defs),m=fitted.bedFit;
      site={...fitted,name:def.name,regionalBed:true,hasCover:!!cover,beddingGrade:style.grade??0,coverDye:style.dye??'',coverMotif:style.motif??''};
      const front=point(record,m.x,m.foot),right=point(record,m.x+m.width/2+.21,.45),left=point(record,m.x-m.width/2-.21,.45);
      approach={...[front,right,left].sort((a,b)=>distance(player,a)-distance(player,b))[0],y:record.y};
      label=def.name+'で休む';
    }else{
      const dx=player.x-record.x,dz=player.z-record.z;
      const c=Math.cos(record.yaw),sin=Math.sin(record.yaw);
      const u=Math.max(.06,Math.min((record.length??3.2)*.5-.06,dx*c-dz*sin));
      const side=dx*sin+dz*c>=.10?1:-1;
      approach={...point(record,u,.10+side*.42),y:record.y+.18};
      site=record;limit=1.32;
      label=def.name+(record.open?'を閉じる':'を開く');
    }
    const missing=kind==='bath'||kind==='kitchen'?missingEquipment(record):[];
    if(missing.length)label=def.name+'の内部設備を整える（'+missing.join('・')+'不足）';
    const d=distance(approach,player);
    if(Math.abs(approach.y-player.y)>(kind==='bath'||kind==='kitchen'?.42:.85)||d>limit||best&&best.distance<=d||approach!==player&&!clearHandReach(player,approach))continue;
    best={kind,site,record,label,distance:d,missing};
  }
  return best;
}
export function startPrivateBath(world,player,record){
  if(player.activity||player.mount||player.vessel||player.skiff||!player.grounded)return fail('徒歩で湯船に入ってください。');
  const wet=occupiedBath(world,player);
  if(!wet||wet.record.id!==record?.id)return fail('踏み段を歩いて湯船に入ってください。');
  return privateWaterPose(wet.record);
}
export function privateWaterPose(record){
  const pose=privateBathPose(record);
  delete pose.berth.access;
  pose.place.id='private-water';pose.place.duration=pose.berth.duration=SOAK_SECONDS;
  return pose;
}
export function privateBathLevel(record){
  return record.y+bathDimensions(defs[record.kind],record).waterY;
}
export function privateBathPose(record){
  const def=defs[record.kind];
  const b=bathDimensions(def,record),centre=point(record,b.x,b.z+.045),water=record.y+b.waterY;
  const target={...centre,id:record.id,type:'onsen',privateWaterY:water};
  const duration=SOAK_SECONDS+2*TUB_STEP_SECONDS;
  const place={id:'private-soak',duration,message:installedBathName(def,record)+'に身を沈めた。'};
  const access={...centre,seconds:TUB_STEP_SECONDS,heading:record.yaw,lipY:record.y+b.lip+.015,
    lipRadius:b.rz-.045,stepZ:b.steps.map(s=>s.z-b.z-.045),stepY:b.steps.map(s=>record.y+s.top),
    rail:{...point(record,b.rail.x,b.rail.z0),length:b.rail.z1-b.rail.z0,y:record.y+b.rail.y+.035},seatY:record.y+b.seat};
  // The centre of the footboard sits slightly forward of the vessel axis.
  // Use the narrowest inscribed radius so feet also clear flat stave faces.
  const clearRadius=Math.min(b.rx,b.rz)*b.innerFoot*Math.cos(Math.PI/b.sides)-.045;
  const berth={...kettleBerth(target,clearRadius),duration,access};
  return {ok:true,target,place,berth};
}
const activeSlides=new WeakMap();
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>x*x*(3-2*x);
export function fittingFraction(record){
  return record.slide===undefined?Number(!!record.open):smooth(clamp(record.slide));
}
// The factory already baked the endpoint into the leaf vertices. Older
// closed doors can omit 'open' entirely and use the closed geometry.
export function fittingMeshOffset(s){
  return s.slide===undefined?0:(Number(!!s.open)-fittingFraction(s))*(s.length??3.2)*.5;
}
function panelCrosses(s,from,to,body){
  const scale=(s.frame?.height??2.5)/2.5;
  if(!body||!Number.isFinite(body.y)||body.y>s.y+leafTop*scale+.06 || body.y+1.66*(body.buffs?.full>0?1.28:1)<s.y+.195*scale)return false;
  const L=s.length??3.2,ax=L*(.25-.5*from),bx=L*(.25-.5*to),pad=body.buffs?.full>0?.42:.31;
  const pivot={...point(s,(ax+bx)/2,.10),yaw:s.yaw};
  return touches(pivot,L*.50-.14+Math.abs(bx-ax),.09,{...body,yaw:0},pad*2,pad*2,0);
}
// A saved partial stroke resumes towards its recorded destination. A second
// press reverses it without changing the traveller's gait or the current pose.
export function toggleInstalledFitting(world,player,record){
  const near=nearbyInstallation(world,player,'fitting');
  if(!near || near.record.id!==record?.id)return fail('戸口に近づいてください。');
  const current=near.record, open=!current.open;
  const entry={...current,open,slide:current.slide??Number(!!current.open)};
  world.structures=world.structures.map(s=>s===current?entry:s);
  return {ok:true,message:open?'戸が開きます。':'戸が閉まります。'};
}

export function stepInstalledFittings(world,dt,player,npcs=[],onSettle){
  if(!Number.isFinite(dt)||dt<=0)return false;
  let moving=activeSlides.get(world);
  if(moving?.rows!==world.structures){
    moving={rows:world.structures,doors:world.structures.filter(s=>s.slide!==undefined)};
    activeSlides.set(world,moving);
  }
  let changed=false,settled=false;
  for(const s of moving.doors){
    if(s.slide===undefined)continue;
    const target=Number(s.open);
    const next=s.open?Math.min(1,s.slide+dt/.78):Math.max(0,s.slide-dt/.78);
    const from=fittingFraction(s),to=smooth(next);
    if(panelCrosses(s,from,to,player)||npcs.some(n=>panelCrosses(s,from,to,n)))continue;
    s.slide=next;
    changed=true;
    if(next===target){delete s.slide;settled=true;}
  }
  if(settled){
    moving.doors=moving.doors.filter(s=>s.slide!==undefined);
    onSettle?.();
  }
  return changed;
}

const bathLists=new WeakMap();
function baths(world){
  let v=bathLists.get(world);
  if(v?.records!==world.structures){v={records:world.structures,items:world.structures.filter(s=>s.kind.endsWith('.bath')&&equipmentOn(s,'tub')).map(s=>[s,bathDimensions(defs[s.kind],s)])};bathLists.set(world,v);}
  return v.items;
}
function inBath(s,b,p){
  if(p.y<s.y-.12||p.y>s.y+b.waterY-.045)return false;
  const dx=wrapDelta(p.x-s.x),dz=wrapDelta(p.z-s.z),c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
  return bathContains(b,dx*c-dz*sn-b.x,dx*sn+dz*c-b.z,b.waterScale-.025);
}
// Ease the standing stance onto the same narrow seat used during the soak.
// The turn on the steps and the first standing frame after E use this fit too.
export function privateTubFit(world,p){
  if(p.mount||p.vessel||p.skiff)return 1;
  for(const [s,b] of baths(world)){
    if(p.y<s.y-.12||p.y>s.y+.98)continue;
    const dx=wrapDelta(p.x-s.x),dz=wrapDelta(p.z-s.z);
    if(Math.abs(dx)>b.rx+b.rz+1||Math.abs(dz)>b.rx+b.rz+1)continue;
    const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
    const distance=Math.hypot((dx*c-dz*sn-b.x)/b.rx,(dx*sn+dz*c-b.z)/b.rz);
    if(distance>=1.45)continue;
    const clear=Math.min(b.rx,b.rz)*b.innerFoot*Math.cos(Math.PI/b.sides)-.045;
    const scale=kettleBerth(s,clear).kettleScale;
    const t=Math.max(0,Math.min(1,(1.45-distance)/.6));
    const tight=Math.max(0,Math.min(1,(.90-scale)/.14));
    return 1+(scale-1)*tight*tight*(3-2*tight)*t*t*(3-2*t);
  }
  return 1;
}
export function occupiedBath(world,player){
  for(const [record,b] of baths(world))if(equipmentOn(record,'tub')&&inBath(record,b,player))return {record,level:record.y+b.waterY};
  return null;
}
