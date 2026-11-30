import { Group } from './vendor/three.module.min.js';
import { createRegionalCharacter, poseRegionalCharacter } from './p5-artisan-art.js';
import { canOccupy, wrapDelta } from './terrain.js';
import { NPCS } from './p5-catalog.js';
import { COOKING_MAT, worktopPoint } from './living-layout.js';
import { createStoryCollisions } from './story-collisions.js';
import { REGIONAL_SITES, regionalSiteFor, siteOccupied } from './p5-sites.js';
import { busyInStory, localVisible, regionalRoutine, residentsFor, syncRegionalRoutine } from './p5-people.js';

const workers = [
  [-3.72,-.63], [-3.69,1.82], [-1.49,3.20], [.77,3.20],
];
// The south edge of the Kyoto yard backs onto the awnings. Stand the two
// southern artisans across the open north edge of that courtyard instead.
const kyotoWorkers=[workers[0],workers[1],[-1.75,-3.5],[.12,-3.8]];
const alongWest = {
  prepare:[.16,-.26], unload:[.16,-.26], work:[0,0], close:[.13,.22], rest:[-.22,.26],
};
const alongSouth = {
  prepare:[.24,0], unload:[.24,0], work:[0,0], close:[-.17,0], rest:[-.24,.05],
};
const smooth = t => t*t*(3-2*t);

function clearCookingMat(site,x,z) {
  const dx=x-site.kitchen.x, dz=z-site.kitchen.z;
  const c=Math.cos(site.kitchen.yaw), s=Math.sin(site.kitchen.yaw);
  const u=dx*c-dz*s, v=dx*s+dz*c;
  const {left,right,back,front}=site.kitchen.mat??COOKING_MAT;
  const beside=Math.max(0,left-u,u-right), clear=Math.max(0,back-v,v-front);
  return Math.hypot(beside,clear) >= 1.30;
}

export function regionalWorkerMark(site,index) {
  const location=(site.workerOffsets??(site.region==='kyo' ? kyotoWorkers : workers))[index];
  if (!location) return null;
  const [across,along] = location;
  const yaw=site.region==='todaiji'?site.yaw:0;
  const {x,z}=worktopPoint({...site.center,yaw},across,along);
  const base=site.floorY(x,z);
  // The visitor's lane and cooking mat stay on the other side of the workbench.
  // Model travel is confined to tested ground immediately around this mark.
  if (!Number.isFinite(base) || !clearCookingMat(site,x,z) || !canOccupy(x,z,base+.035,.42,1.65)) return null;
  const origins = {};
  const offsets=index<2 ? alongWest : alongSouth;
  for (const [slot,[u,v]] of Object.entries(offsets)) {
    const {x:dx,z:dz}=worktopPoint({x:0,z:0,yaw},u,v);
    const walkable=Array.from({length:5},(_,step) => {
      const fraction=step/4, ax=x+dx*fraction, az=z+dz*fraction, ay=site.floorY(ax,az);
      return Math.abs(ay-base)<.32 && clearCookingMat(site,ax,az) && canOccupy(ax,az,ay+.035,.42,1.65);
    }).every(Boolean);
    origins[slot] = walkable ? [dx,dz] : [0,0];
  }
  return { x,z,origins };
}

export function createRegionalPeople(scene,notebook,stagePaint) {
  const group = new Group();
  group.name='各地の仕事庭の住人';
  scene.add(group);
  const sites = REGIONAL_SITES.map(site => ({ site, residents:residentsFor(site.region).map((npc,index) => ({ npc,index })) }));

  const duty={ids:new Set(),key:''};
  const actors=new Map();
  const contact = createStoryCollisions();
  let recordedMinute=-1, recordedChapter=-1;
  function character(resident) {
    if(!resident.model) {
      resident.model=createRegionalCharacter(resident.npc);
      resident.model.userData.regionalNpcId=resident.npc.id;
    }
    return resident.model;
  }
  function prepareCostume(resident) {
    const parts=[],seen=new Set();
    character(resident).traverseVisible(part=>{
      if(!part.isMesh)return;
      const materials=Array.isArray(part.material)?part.material:[part.material];
      if(!materials.some(material=>material.visible))return;
      const key=part.type+'-'+materials.map(material=>material.id).join(',')+'-'+part.geometry.hasAttribute('color');
      if(seen.has(key))return;
      seen.add(key);parts.push(part);
    });
    return parts;
  }
  function update(world,player,time,book=notebook) {
    if (!world.npcState) return;
    const minute=Math.floor(world.worldMinute), chapter=book?.index;
    if (minute !== recordedMinute || chapter !== recordedChapter) {
      for (const id of Object.keys(world.npcState)) syncRegionalRoutine(world,NPCS[id],busyInStory(book,id));
      recordedMinute=minute;
      recordedChapter=chapter;
    }
    duty.ids.clear();
    const figures=[];
    for (const { site:home,residents } of sites) {
      const site=home.region==='inari'?regionalSiteFor('inari',world):home;
      const distance=Math.hypot(wrapDelta(site.center.x-player.x),wrapDelta(site.center.z-player.z));
      const close=distance<50;
      // The capital yard's first costumes are expensive to construct together.
      // Prepare detached rigs on approach. Duty and contacts begin at 50 m.
      const approaching=stagePaint && site.region==='kyo' && distance<75;
      const eligible=(close || approaching) && Math.abs(player.y-site.y)<17 &&
        !siteOccupied(site,world.structures) && localVisible(world,site.region,true);
      for (const resident of residents) {
        const { npc,index } = resident;
        const busy = eligible && busyInStory(book,npc.id);
        const state = eligible && regionalRoutine(npc,world.worldMinute,busy);
        if (close && state) syncRegionalRoutine(world,npc,busy);
        const working=state && state.slot!=='story' && state.slot!=='rest';
        if (!close || !working) {
          if(resident.model?.parent)resident.model.visible=false;
          if(approaching && working && !resident.model?.parent)
            stagePaint(resident,(distance-50)/25,()=>prepareCostume(resident),false);
          continue;
        }
        if (resident.site!==site) {resident.site=site;resident.mark=regionalWorkerMark(site,index);}
        const mark=resident.mark;
        if (!mark) {if(resident.model)resident.model.visible=false;continue;}
        const model=character(resident);
        if (!model.parent) {
          group.add(model);
          actors.set(npc.id,model);
        }
        const [dx,dz]=mark.origins[state.slot];
        if (!model.visible || resident.slot === undefined) {
          resident.previous=[dx,dz];
          resident.at=[dx,dz];
          resident.changedAt=time-2;
        } else if (resident.slot !== state.slot) {
          resident.previous=resident.at;
          resident.changedAt=time;
        }
        resident.slot=state.slot;
        model.visible=true;duty.ids.add(npc.id);
        const blend=smooth(Math.max(0,Math.min(1,(time-resident.changedAt)/1.65)));
        const next=[resident.previous[0]*(1-blend)+dx*blend,resident.previous[1]*(1-blend)+dz*blend];
        const speed=Math.hypot(resident.at[0]-next[0],resident.at[1]-next[1]);
        const x=mark.x+next[0],z=mark.z+next[1],y=site.floorY(x,z);
        const heading=speed>.0001 ? Math.atan2(next[0]-resident.at[0],next[1]-resident.at[1]) :
          Math.atan2(site.counter.x-x,site.counter.z-z);
        model.rotation.y=heading;
        model.position.set(x,y,z);
        resident.at=next;
        figures.push({ kind:'person', model, species:npc.species, name:npc.name, yaw:heading });
        poseRegionalCharacter(model,time+index*.65,state.available,{speed:speed>.0001 ? .45 : 0, effort:state.available ? .12 : 0});
      }
    }
    duty.key=[...duty.ids].join(',');
    contact.update(figures);
  }
  return { update, duty, actor:id=>actors.get(id), penetration:contact.penetration };
}
