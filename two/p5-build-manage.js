import {frameBounds,frameStairParts} from './p55-free-frame.js';
import {REGIONAL_MODULES as defs,movableGoods} from './p5-build-catalog.js';
import {buildRefund,returnProducts} from './p5-build-account.js';
import {point,heading,fail,touches} from './p5-build-survey.js';

export function dependentParts(world,ids){
  const set=new Set(ids);
  for(const s of world.structures)if(set.has(s.parentId)||s.support?.some(id=>set.has(id)))set.add(s.id);
  return world.structures.filter(s=>set.has(s.id));
}
function playerInFrame(s,p){
  const shape=frameBounds(defs[s.kind],s),at={...p,yaw:0};
  if(touches(s,shape.width,shape.depth,at,.52,.52) && p.y>=s.y-.1 && p.y<s.y+(s.frame?.height??2.5)+.7)return true;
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
  if(![dx,dz,yaw,pivot.x,pivot.z].every(Number.isFinite)||heightSteps)return fail('水平に移設し、地面で高さを測り直してください。');
  if(options?.state?.player && selected.some(s=>s.frame && playerInFrame(s,options.state.player)))return fail('床と階段から地面に降りて移してください。');
  const freeFurniture=selected.every(s=>movableGoods.includes(defs[s.kind].part));
  if(!freeFurniture && selected.some(s=>s.project)){
    const lots=new Set(selected.map(s=>s.project));
    for(const s of world.structures)if(lots.has(s.project)&&s.project && !selected.includes(s))selected.push(s);
  }
  if(selected.some(s=>s.slide!==undefined))return fail('戸が止まってから編集してください。');
  if(selected.some(s=>s.id===options?.lockedStationId || s.id===world.cookingStation))return fail('先に台所での作業を終えてください。');
  const members=new Set(selected.map(s=>s.id)),remaining=world.structures.filter(s=>!members.has(s.id));
  const trial={...world,structures:[...remaining]},moved=[];
  const destinations=new Map(),baseHeights=new Map();
  for(const s of selected.slice().sort((a,b)=>Number(a.id.slice(6))-Number(b.id.slice(6)))){
    const pose={...point({...pivot,yaw},s.x-pivot.x,s.z-pivot.z),yaw:heading(s.yaw+yaw)};
    pose.x+=dx;pose.z+=dz;
    const def=defs[s.kind];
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
    let y=s.y;
    if(s.parentId){
      const parent=destinations.get(s.parentId);
      if(!parent)return fail('支持部材も一緒に選んでください。');
      y+=parent.y-world.structures.find(p=>p.id===s.parentId).y;
    }else{
      const q=groundSurvey(trial,s.kind,{...pose,frame:s.frame},options?.state,false);
      if(!q.ok)return q;
      const camp=remaining.find(c=>c.id===s.campId);
      if(!camp || Math.hypot(camp.x-pose.x,camp.z-pose.z)>(s.project?48:24))return fail('野営地の敷地を越えています。');
      if(q.relief>.45)return fail('高低差の小さい場所へ移してください。');
      const shape=frameBounds(def,s);
      if(remaining.some(o=>{const other=frameBounds(modules[o.kind],o);return !o.parentId && touches(pose,shape.width,shape.depth,o,other.width,other.depth,-.035);}))
        return fail('移設する土地がほかの部材と重なります。');
      y=q.y;
      if(s.project){
        if(!baseHeights.has(s.project))baseHeights.set(s.project,y);
        if(Math.abs(y-baseHeights.get(s.project))>.25)return fail('棟の床が水平になる土地を選んでください。');
        y=baseHeights.get(s.project);
      }
    }
    const rec={...s,...pose,y};
    if(freeFurniture){for(const key of ['project','planIndex','planEdition','lotKind','lotPose','estate','stage'])delete rec[key];}
    if(!freeFurniture && s.lotPose){
      const at=point({...pivot,yaw},s.lotPose.x-pivot.x,s.lotPose.z-pivot.z);
      rec.lotPose={x:at.x+dx,z:at.z+dz,yaw:heading(s.lotPose.yaw+yaw)};
    }
    if(!freeFurniture && s.estate){
      const at=point({...pivot,yaw},s.estate.x-pivot.x,s.estate.z-pivot.z);
      rec.estate={x:at.x+dx,z:at.z+dz,yaw:heading(s.estate.yaw+yaw)};
      if(remaining.some(s2=>s2.estate && s2.campId===s.campId))return fail('寝殿造は施工済みの工区をすべて選んで移してください。');
    }
    moved.push(rec);destinations.set(s.id,rec);trial.structures.push(rec);
  }
  return {ok:true,structures:moved,woodDelta:0,coinsDelta:0};
}
