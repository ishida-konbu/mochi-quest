import {frameBounds,frameStairParts} from './p55-free-frame.js';
import {REGIONAL_MODULES as defs,movableGoods} from './p5-build-catalog.js';
import {buildRefund,returnProducts} from './p5-build-account.js';
import {point,heading,fail,touches} from './p5-build-survey.js';
import {packageContactConflict,packageFootprint} from './p5-package-fit.js';
import {buildContacts,frameTouchesPlayer} from './living-build-contacts.js';
import {regionalFloorFlight} from './homestead-foundation.js';
import {HEIGHT_STEP,MAX_HEIGHT_STEPS,MAX_FLOOR_LIFT} from './living-build-state.js';

export function dependentParts(world,ids){
  const set=new Set(ids);
  for(const s of world.structures)if(set.has(s.parentId)||s.support?.some(id=>set.has(id)))set.add(s.id);
  return world.structures.filter(s=>set.has(s.id));
}
function playerInFrame(s,p){
  const shape=frameBounds(defs[s.kind],s),at={...p,yaw:0};
  if(touches(s,shape.width,shape.depth,at,.52,.52) && p.y>=s.y-.1 && p.y<s.y+(s.frame?.height??2.5)+.7)return true;
  if(s.floorEntryBay!==undefined)return regionalFloorFlight(s)?.treads.some(t=>Math.abs(p.y-s.y-t.top)<.35 &&
    touches({...point(s,t.x,t.z),yaw:s.yaw},t.w,t.d,at,.52,.52));
  if(!s.stairRise)return false;
  return frameStairParts(s.frame,s.stairRise,s.storey,s.bearing).some(t=>Math.abs(p.y-s.y-t.top)<.35 &&
    touches({...point(s,t.x,t.z),yaw:s.yaw},t.w,t.d,at,.52,.52));
}
export function regionalRemoval(world,ids,options){
  const selected=dependentParts(world,ids);
  if(selected.some(s=>!defs[s.kind]))return fail('地域建築と旧部材は別々に選んでください。');
  if(selected.some(s=>s.slide!==undefined))return fail('戸が止まってから編集してください。');
  if(selected.some(s=>s.id===options?.lockedStationId || s.id===world.cookingStation))return fail('先に作業を仕上げるか取りやめてください。');
  const p=options?.state?.player;
  if(p && selected.some(s=>playerInFrame(s,p)))
    return fail('作業する場所から降りてください。');
  return buildRefund(world,selected);
}
export function removeRegional(world,result){
  returnProducts(world,result);
  const selected=new Set(result.structures.map(s=>s.id));
  world.structures=world.structures.filter(s=>!selected.has(s.id));
  return {...result,message:'部材を撤去し、支払いに使った材料・完成品を戻しました。'};
}
export function regionalMove(world,ids,delta,options,survey,groundSurvey,modules){
  const roots=new Set(ids);
  for(const id of ids){
    let s=world.structures.find(r=>r.id===id);
    if(!s?.frame)continue;
    // Moving a load-bearing member moves the connected stack as a unit.
    while(s.parentId){const host=world.structures.find(r=>r.id===s.parentId);if(!host?.frame)break;s=host;}
    roots.add(s.id);
  }
  const selected=dependentParts(world,[...roots]),old=selected[0];
  if(!old||selected.some(s=>!defs[s.kind]))return fail('地域建築の部材を選んでください。');
  const {dx=0,dz=0,yaw=0,heightSteps=0,pivot=old}=delta;
  const groundFloor=s=>!s.parentId&&!s.project&&defs[s.kind].part==='floor';
  if(![dx,dz,yaw,pivot.x,pivot.z].every(Number.isFinite)||!Number.isSafeInteger(heightSteps)||Math.abs(heightSteps)>MAX_HEIGHT_STEPS)
    return fail('移設先の位置と高さを選び直してください。');
  if(heightSteps&&(!selected.some(groundFloor)||selected.some(s=>!s.parentId&&!groundFloor(s))))
    return fail('高さを変えるには地面に据えた床を選んでください。');
  if(options?.state?.player && selected.some(s=>(s.frame||s.floorEntryBay!==undefined) && playerInFrame(s,options.state.player)))return fail('床と階段から地面に降りて移してください。');
  const freeFurniture=selected.every(s=>movableGoods.includes(defs[s.kind].part));
  if(!freeFurniture && selected.some(s=>s.project)){
    const lots=new Set(selected.map(s=>s.project));
    for(const s of world.structures)if(lots.has(s.project)&&s.project && !selected.includes(s))selected.push(s);
  }
  if(selected.some(s=>s.slide!==undefined))return fail('戸が止まってから編集してください。');
  if(selected.some(s=>s.id===options?.lockedStationId || s.id===world.cookingStation))return fail('先に台所での作業を終えてください。');
  const members=new Set(selected.map(s=>s.id)),remaining=world.structures.filter(s=>!members.has(s.id));
  const trial={...world,structures:[...remaining]},moved=[];
  let woodDelta=0;
  const translate=p=>{
    const at=point({...pivot,yaw},p.x-pivot.x,p.z-pivot.z);
    return {x:at.x+dx,z:at.z+dz,yaw:heading(p.yaw+yaw)};
  };
  const player=options?.state?.player,packages=new Map(),destinations=new Map();
  for(const s of selected.slice().sort((a,b)=>Number(a.id.slice(6))-Number(b.id.slice(6)))){
    const pose=translate(s);
    const def=defs[s.kind];
    if(s.project&&!freeFurniture){
      let kit=packages.get(s.project);
      if(!kit){
        if(s.estate && remaining.some(r=>r.estate&&r.campId===s.campId))return fail('寝殿造は施工済みの工区をすべて選んで移してください。');
        const lot=defs[s.lotKind],lotPose=translate(s.lotPose),edition=s.planEdition??1;
        const grounds=lot.stage?defs[lot.prefix+'package']:lot;
        const footprint=packageFootprint(grounds,lotPose,edition);
        const site=groundSurvey(trial,s.lotKind,lotPose,options?.state,false,footprint);
        if(!site.ok)return site;
        if(site.regionId!==s.regionId)return fail('同じ景の野営地の近くに移してください。');
        if(site.relief>(s.estate?1.5:1.05))return fail('高低差の小さい場所へ移してください。');
        const stage=lot.stage?packageFootprint(lot,lotPose,edition):footprint;
        kit={site,radius:stage.radius,dy:site.y-s.y+stage.partLift(s.planIndex),before:[],after:[]};
        packages.set(s.project,kit);
      }
      const camp=remaining.find(c=>c.id===s.campId);
      if(!s.parentId && (!camp||Math.hypot(camp.x-pose.x,camp.z-pose.z)>48))return fail('野営地の敷地を越えています。');
      const {x,z,yaw:lotYaw,terrain}=kit.site;
      const rec={...s,...pose,y:s.y+kit.dy,lotPose:{x,z,yaw:lotYaw},terrain,
        ...(s.estate?{estate:translate(s.estate)}:{})};
      kit.before.push(s);kit.after.push(rec);
      moved.push(rec);trial.structures.push(rec);destinations.set(s.id,rec);
      continue;
    }
    if(s.parentId&&!members.has(s.parentId) && (!s.project||freeFurniture)){
      const previous=world.structures.find(r=>r.id===s.parentId);
      const q=survey(trial,s.kind,{...pose,storey:previous?.storey},options);
      if(!q.ok)return q;
      const rec={...s,...pose,x:q.x,z:q.z,y:q.y,yaw:q.yaw,parentId:q.parentId,support:q.support,campId:q.campId,regionId:q.regionId,terrain:q.terrain};
      if(freeFurniture){for(const key of ['project','planIndex','planEdition','lotKind','lotPose','estate','stage'])delete rec[key];}
      if(!rec.parentId)delete rec.parentId;
      moved.push(rec);trial.structures.push(rec);destinations.set(s.id,rec);
      continue;
    }
    let y=s.y,floorSite;
    if(s.parentId){
      const parent=destinations.get(s.parentId);
      if(!parent)return fail('支持部材も一緒に選んでください。');
      y+=parent.y-world.structures.find(p=>p.id===s.parentId).y;
    }else if(groundFloor(s)){
      const initial=s.floorLift??0;
      const floorLift=heightSteps?Math.min(MAX_FLOOR_LIFT,Math.max(0,Number((initial+heightSteps*HEIGHT_STEP).toPrecision(14)))):initial;
      const q=survey(trial,s.kind,{...pose,frame:s.frame,storey:s.storey,floorLift},options);
      if(!q.ok)return q;
      if(q.campId!==s.campId)return fail('野営地の敷地を越えています。');
      y=q.y;
      if(heightSteps||s.floorEntryBay!==undefined||q.floorEntryBay!==undefined){
        floorSite=q;
        woodDelta+=q.foundationWood-(s.foundationWood??0);
      }
    }else{
      const q=groundSurvey(trial,s.kind,{...pose,frame:s.frame},options?.state,false);
      if(!q.ok)return q;
      const camp=remaining.find(c=>c.id===s.campId);
      if(!camp || Math.hypot(camp.x-pose.x,camp.z-pose.z)>24)return fail('野営地の敷地を越えています。');
      if(q.relief>.45)return fail('高低差の小さい場所へ移してください。');
      const shape=frameBounds(def,s);
      if(remaining.some(o=>{const other=frameBounds(modules[o.kind],o);return !o.parentId && touches(pose,shape.width,shape.depth,o,other.width,other.depth,-.035);}))
        return fail('移設する土地がほかの部材と重なります。');
      y=q.y;
    }
    const rec={...s,...pose,y};
    if(floorSite){
      rec.terrain=floorSite.terrain;
      rec.regionId=floorSite.regionId;
      for(const key of ['floorLift','floorEntryBay','foundationWood']){
        if(floorSite[key])rec[key]=floorSite[key];
        else delete rec[key];
      }
    }
    if(freeFurniture){for(const key of ['project','planIndex','planEdition','lotKind','lotPose','estate','stage'])delete rec[key];}
    moved.push(rec);destinations.set(s.id,rec);trial.structures.push(rec);
  }
  for(const kit of packages.values()){
    if(player && buildContacts(kit.before).some(p=>frameTouchesPlayer(p,{...player,y:player.y-.08})))
      return fail('作業する場所から降りてください。');
    const root=kit.after[0],own=new Set(kit.after.map(p=>p.id));
    if(root.estate)for(const p of moved)if(p.estate&&p.campId===root.campId)own.add(p.id);
    const issue=packageContactConflict(trial,kit.site,kit.radius,buildContacts(kit.after),player,own);
    if(issue)return fail(issue);
  }
  const result={structures:moved,woodDelta,coinsDelta:0};
  if(world.wood<woodDelta)return {...fail('移設先の基礎には、追加で木材'+woodDelta+'本が要ります。'),...result};
  if(!Number.isSafeInteger(world.wood-woodDelta))return {...fail('戻る木材を受け取る空きが足りません。'),...result};
  return {ok:true,...result};
}
