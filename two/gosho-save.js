import { goshoBuildBounds, goshoBuildOverlap } from './living-build-land.js';
import { GOSHO_POND } from './gosho-garden-layout.js';
import { GOSHO_TRANSPLANTED_TREES } from './terrain.js';
import { timberId } from './living-build-trees.js';
import { resurveyBuildGroup, validBuildLand } from './living-build.js';

function linkedSites(structures) {
  const roots=new Map(structures.map(s=>[s.id,s.id])),projects=new Map();
  function root(id){
    while(roots.get(id)!==id)id=roots.get(id);
    return id;
  }
  for(const s of structures){
    const support=Array.isArray(s.support)?s.support:[];
    for(const id of [s.campId,s.parentId,...support,projects.get(s.project)]){
      if(roots.has(id))roots.set(root(id),root(s.id));
    }
    if(s.project)projects.set(s.project,s.id);
  }
  const sites=new Map();
  for(const s of structures){
    const key=root(s.id);
    if(!sites.has(key))sites.set(key,[]);
    sites.get(key).push(s);
  }
  return [...sites.values()];
}
function offset(q,dx,dz){return {...q,x:q.x+dx,z:q.z+dz};}
function relocate(s,dx,dz){
  return {...offset(s,dx,dz),...(s.lotPose?{lotPose:offset(s.lotPose,dx,dz)}:{}),
    ...(s.estate?{estate:offset(s.estate,dx,dz)}:{})};
}
function nearReplantedFooting(s,trees){
  return goshoBuildBounds(s).some(p=>
    Math.abs(p.x-GOSHO_POND.x)<GOSHO_POND.rx*1.32+p.radius+3 &&
      Math.abs(p.z-GOSHO_POND.z)<GOSHO_POND.rz*1.32+p.radius+3 ||
    trees.some(t=>Math.hypot(p.x-t.x,p.z-t.z)<p.radius+Math.max(2,t.h*.46)));
}
function openSite(site,placed,world,state){
  const ids=new Set(site.map(s=>s.id));
  const base={...world,structures:placed};
  for(const distance of [0,2,4,6,9,12,16,20,25,30,36,42,50,60,72,86,102,124,148,175,210,250]){
    const probes=distance===0?1:distance>24?32:16;
    for(let i=0;i<probes;i++){
      const a=i*Math.PI*2/probes,dx=distance*Math.cos(a),dz=distance*Math.sin(a);
      const moved=site.map(s=>relocate(s,dx,dz));
      if(moved.some(goshoBuildOverlap))continue;
      const trial={...base,structures:[...placed,...moved]};
      if(resurveyBuildGroup(trial,ids,state) && validBuildLand(trial,state))return trial.structures.filter(s=>ids.has(s.id));
    }
  }
  return null;
}

// Keep ownership, roof/room supports, furnishings and stocks intact. Survey
// one translation for the whole connected plot before accepting the journal.
export function recoverGoshoBuilds(world,state){
  if(!world.structures.length)return true;
  const felled=new Set(world.felledTrees);
  const trees=GOSHO_TRANSPLANTED_TREES.filter(t=>!felled.has(timberId(t)));
  const needsSurvey=s=>goshoBuildOverlap(s) || nearReplantedFooting(s,trees);
  if(!world.structures.some(needsSurvey))return true;
  const sites=linkedSites(world.structures), affected=sites.filter(site=>site.some(needsSurvey));
  const placed=sites.filter(site=>!site.some(needsSurvey)).flat();
  const replacements=new Map();
  for(const site of affected){
    const trial={...world,structures:[...placed,...site]};
    const moved=!site.some(goshoBuildOverlap) && validBuildLand(trial,state)?site:openSite(site,placed,world,state);
    if(!moved)return false;
    for(const s of moved)replacements.set(s.id,s);
    placed.push(...moved);
  }
  world.structures=world.structures.map(s=>replacements.get(s.id)??s);
  return true;
}
