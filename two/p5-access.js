import {frameStairParts} from './p55-free-frame.js';
import {regionalFloorFlight} from './homestead-foundation.js';
import {bathApron} from './p5-bath-profile.js';
import {bathEquipment} from './p5-bath-furnishings.js';
import {equipmentOn} from './p5-equipment.js';
import {terrainContactHeight} from './terrain.js';
import {REGIONAL_MODULES as defs} from './p5-build-catalog.js';
import {packagePlan} from './p5-build-plan.js';

const plans=new Map(),cache=new WeakMap();
function lotPlan(s){
  const key=s.lotKind+'/'+(s.planEdition??1);
  if(!plans.has(key))plans.set(key,packagePlan(defs[s.lotKind],s.planEdition??1));
  return plans.get(key);
}
export function hasGuestBlinds(s){
  return s.guestBlinds===true || (s.planEdition===4 && s.lotKind==='p5.kyo.r5.package.1' &&
    s.kind==='p5.kyo.r5.beam' && !!lotPlan(s)[s.planIndex]?.guestBlinds);
}
// Deck, legs and treads share one survey and supply both view and collision.
export function regionalAccess(s){
  if(cache.has(s))return cache.get(s);
  const result=[],d=defs[s.kind];
  if(s.frame && d?.part==='floor' && s.stairRise){
    const access=frameStairParts(s.frame,s.stairRise,s.storey,s.bearing);
    cache.set(s,access);return access;
  }
  if(s.frame && d?.part==='fitting')return result;
  const fitting=d?.part==='fitting';
  if(!d||!['floor','bath','kitchen','fitting'].includes(d.part)||s.parentId&&!fitting)return result;
  const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
  const earth=(x,z)=>terrainContactHeight(s.x+x*c+z*sn,s.z-x*sn+z*c)-s.y;
  if(d.part==='floor' && (s.frame || s.floorEntryBay!==undefined)){
    const {width,depth}=s.frame??d;
    for(const x of [-1,1])for(const z of [-1,1]){
      const u=x*(width/2-.11),v=z*(depth/2-.11),ground=earth(u,v)-.065;
      if(ground<-.085)result.push({x:u,z:v,w:.20,d:.20,top:-.073,bottom:ground,type:'support'});
    }
    if(s.floorEntryBay!==undefined){
      const flight=regionalFloorFlight(s);
      if(flight){
        const [nx,nz]=flight.normal;
        for(const t of flight.treads){
          result.push({...t,bottom:t.top-.071,type:'floor'});
          for(const side of [-1,1]){
            const x=t.x+nz*.43*side,z=t.z-nx*.43*side,bottom=earth(x,z)-.09;
            if(bottom<t.top-.071)result.push({x,z,w:.081,d:.081,bottom,top:t.top-.071,type:'support'});
          }
        }
      }
    }else for(let i=1;i<=8;i++){
      const z=depth/2+(i-.5)*.35,h=.18-i*.16;
      if(earth(0,z)>h+.05)break;
      result.push({x:0,z,w:1.38,d:.35,bottom:h-.071,top:h,type:'floor'});
      if(earth(0,z+.25)>=h-.17)break;
    }
    cache.set(s,result);return result;
  }
  const floor=d.part==='floor',deck=floor||fitting?.18:0;
  const w=d.width,h=d.depth,apron=bathApron(d);
  let approaches=[[0,1]],floorEntryX=0,turnLanding;
  if(fitting && s.planEdition===4 && lotPlan(s)[s.planIndex]?.interior)return result;
  if(floor && s.project){
    const rows=lotPlan(s),r=rows[s.planIndex];
    if(!r)return result;
    if(s.planEdition===4&&!s.estate){
      approaches=r.approaches??[];
    }else{
    const floors=rows.filter(v=>defs[v.kind].part==='floor');
    if(floors.some(v=>Math.abs(v.x-r.x)<.02 && Math.abs(v.z-r.z-2.8)<.02))approaches=[];
    if(s.estate && s.stage===2){
      // Each twin hall faces a utility deck. Put a single stair at the
      // courtyard end of its front edge, clear of the tub and kitchen piers.
      const inner=floors.filter(bay=>bay.stage===r.stage && Math.sign(bay.x)===Math.sign(r.x))
        .every(bay=>Math.abs(r.x)<=Math.abs(bay.x));
      if(!inner)approaches=[];
      else if(r.x<0)floorEntryX=w/2-.52-.12;
      else{
        // The open half of the eastern front panel is across the kitchen
        // corner. A landing turns the flight along the wall to the courtyard.
        turnLanding={x:.75,z:h/2+.52,w:1.04,d:1.04};
        result.push({...turnLanding,top:deck,bottom:deck-.09,type:'floor'});
        for(const x of [turnLanding.x-.42,turnLanding.x+.42]){
          const z=turnLanding.z+.41,bottom=earth(x,z)-.06;
          if(bottom<deck-.09)result.push({x,z,w:.09,d:.09,top:deck-.09,bottom,type:'support'});
        }
        approaches=[[-1,0]];
      }
    }
    if(s.stage===4)approaches=[[0,-1],[-1,0]];
    }
  }else if(floor)return result;
  else if(!fitting){
    const corners=[-1,1].flatMap(u=>[-1,1].map(v=>[u*(w/2-.16),v*(h/2-.16)]));
    const deckNeeded=corners.some(([x,z])=>earth(x,z)<-.14);
    if(deckNeeded){
      result.push({x:0,z:0,w,d:h,top:0,bottom:-.092,type:'floor'});
      for(const [x,z] of corners){
        const bottom=earth(x,z)-.09;
        if(bottom<-.10)result.push({x,z,w:.16,d:.16,top:-.078,bottom,type:'support'});
      }
    }
    if(d.part==='bath'&&!deckNeeded){
      const {stove,shelf}=bathEquipment(d,s);
      function bearing(x,z,width,stone=false){
        const half=width/2;
        const ground=Math.min(earth(x,z),...[-half,half].flatMap(u=>[-half,half].map(v=>earth(x+u,z+v))));
        if(ground<-.001)result.push({x,z,w:width,d:width,top:0,bottom:ground-.018,type:'support',stone});
      }
      if(equipmentOn(s,'heater')&&s.bathLayout?.supply!=='spring')bearing(stove.x,stove.z,stove.r*Math.SQRT2,true);
      for(const {center:[x,,z],size:[width],post} of shelf)if(post)bearing(x,z,width);
    }
    if(apron){
      result.push({...apron,top:0,bottom:-.072,type:'floor'});
      for(const sign of [-1,1]){
        const x=apron.x+sign*.60,z=apron.outer-.07,bottom=earth(x,z)-.06;
        if(bottom<-.072)result.push({x,z,w:.09,d:.09,top:-.072,bottom,type:'support'});
      }
    }
    if(s.estate)approaches=[[s.stage===5?-1:1,0]];
  }
  for(const [nx,nz,crossX=0,crossZ=0] of approaches){
    const edge=turnLanding ? turnLanding.w/2 : fitting?-.025:nx?w/2:apron?.outer??h/2,run=.35;
    const offsetX=crossX+(turnLanding?.x ?? (fitting?(s.length??3.2)*.25:floorEntryX));
    const offsetZ=crossZ+(turnLanding?.z ?? (s.estate&&s.stage===5&&nx ? -Math.min(h*.26,2.15):0));
    for(let i=0;i<18;i++){
      const out=edge+(i+.5)*run,x=nx*out+offsetX,z=nz*out+offsetZ,top=deck-.165*(i+1);
      const ground=earth(x,z);
      if(ground>=top+.05)break;
      result.push({x,z,w:nx?run:1.04,d:nz?run:1.04,bottom:top-.064,top,type:'floor'});
      for(const sign of [-1,1]){
        const u=x+nz*.39*sign,v=z+nx*.39*sign,bottom=earth(u,v)-.09;
        if(bottom<top-.068)result.push({x:u,z:v,w:.068,d:.068,bottom,top:top-.064,type:'support'});
      }
      if(top-earth(x+nx*run*.65,z+nz*run*.65)<.17)break;
    }
  }
  cache.set(s,result);return result;
}
export function drawRegionalAccess(b,data){
  for(const [index,v] of data.entries()){
    const leg=v.type==='support',boards=leg?1:Math.max(1,Math.ceil(v.d/.29));
    for(let j=0;j<boards;j++)b.box(v.stone?'quarryStone':'wood',v.stone?'#918473':leg?'#846d52':(index+j)%3?'#b09977':'#c1aa87',
      [v.x,(v.top+v.bottom)/2,v.z+v.d*((j+.5)/boards-.5)],
      [v.w-.002,v.top-v.bottom,v.d/boards-.002],{grain:leg?'y':'x',bevel:leg?.004:.006,seed:j+index});
  }
}
