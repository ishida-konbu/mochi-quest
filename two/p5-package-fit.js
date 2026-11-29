// The same component contacts that serve movement describe the occupied
// pieces of a construction kit. The house catalogue's rectangle is only a
// framing guide and can include a large garden or gaps between wings.
import {REGIONAL_MODULES as defs,movableGoods} from './p5-build-catalog.js';
import {packagePlan,currentPlanEdition} from './p5-build-plan.js';
import {regionalBathLayout} from './private-bath-layout.js';
import {fittedBedRecord} from './p5-bed-layout.js';
import {installationContacts} from './p5-build-contacts.js';
import {regionalAccess} from './p5-access.js';
import {buildContacts,frameTouchesPlayer} from './living-build-contacts.js';
import {point,heading,touches} from './p5-build-survey.js';

const fabrics=['linen','cover','pillow'];
const plans=new Map();
const radiusOf=box=>Math.hypot(box.w,box.d)/2;
const probeSpacing=.44;

function contact(s,u,v,w,d,bottom,top,kind){
  return {...point(s,u,v),yaw:s.yaw,w,d,bottom:s.y+bottom,top:s.y+top,kind};
}

function cachedPlan(def,edition){
  const key=def.id+'/'+edition;
  if(plans.has(key))return plans.get(key);
  const estate=def.region==='kyo'&&def.rank===5;
  const rows=packagePlan(def,edition);
  const records=rows.map((r,i)=>{
    const part=defs[r.kind].part,host=r.floor!=null;
    const y=r.lift??(host && movableGoods.includes(part) && !fabrics.includes(part)?.18:0);
    return {...r,y:y+(host&&rows[r.floor].floor!=null&&fabrics.includes(part)?.18:0),id:'part-'+i,
      parentId:host?'part-'+r.floor:undefined,project:'preview',planIndex:i,
      planEdition:edition,lotKind:def.id,estate:estate?{}:undefined,
      ...(part==='bath'&&edition===currentPlanEdition?{bathLayout:regionalBathLayout(defs[r.kind])}:{})};
  });
  const contacts=[];
  for(const record of records){
    const add=(...args)=>contacts.push(contact(record,...args));
    installationContacts(fittedBedRecord(record,records,defs),add,contacts);
  }

  // Deduplicate adjacent parts' probes at a finer scale than the terrain
  // sample interval. Keep the height range needed by each occupied spot.
  const grid=new Map();
  for(const box of contacts){
    const nx=Math.ceil(box.w/probeSpacing),nz=Math.ceil(box.d/probeSpacing);
    if(nx===0||nz===0)continue;
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const u=i/nx*2-1,v=j/nz*2-1;
      if(box.kind==='oval' && u*u+v*v>1)continue;
      const at=point(box,u*box.w/2,v*box.d/2);
      const cell=Math.round(at.x*20)+','+Math.round(at.z*20);
      const previous=grid.get(cell);
      if(previous){
        previous.bottom=Math.min(previous.bottom,box.bottom);
        previous.top=Math.max(previous.top,box.top);
      }else grid.set(cell,{...at,bottom:box.bottom,top:box.top});
    }
  }
  const radius=Math.max(...contacts.map(box=>Math.hypot(box.x,box.z)+radiusOf(box)));
  const plan={records,contacts,radius,probes:[...grid.values()],floors:records.filter(r=>defs[r.kind].part==='floor').length};
  plans.set(key,plan);
  return plan;
}

// Changing the lot's yaw rotates offsets, the contact axes and probes.
export function packageFootprint(def,pose,edition=currentPlanEdition){
  const plan=cachedPlan(def,edition);
  const turn=box=>({...box,...point(pose,box.x,box.z),yaw:heading(pose.yaw+box.yaw)});
  const contacts=plan.contacts.map(turn),probes=plan.probes.map(q=>({...q,...point(pose,q.x,q.z)}));
  let accessHeight,accessContacts;
  return {radius:plan.radius,floors:plan.floors,contacts,probes,
    partLift(index){return plan.records[index].y;},
    access(y){
      if(accessHeight===y)return accessContacts;
      accessHeight=y;
      accessContacts=plan.records.flatMap(r=>{
        const s={...turn(r),y:y+r.y};
        return regionalAccess(s).map(t=>contact(s,t.x,t.z,t.w,t.d,t.bottom,t.top,t.type));
      });
      return accessContacts;
    }};
}

export function packageDistance(contacts,p){
  let distance=Infinity;
  for(const b of contacts){
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw),dx=p.x-b.x,dz=p.z-b.z;
    const a=Math.max(0,Math.abs(dx*c-dz*s)-b.w/2),v=Math.max(0,Math.abs(dx*s+dz*c)-b.d/2);
    distance=Math.min(distance,Math.hypot(a,v));
  }
  return distance;
}

export function packageConflict(world,site,footprint,player,excluded=new Set()){
  const occupied=footprint.contacts.map(b=>({...b,bottom:b.bottom+site.y,top:b.top+site.y})).concat(footprint.access(site.y));
  return packageContactConflict(world,site,footprint.radius,occupied,player,excluded);
}

export function packageContactConflict(world,site,radius,occupied,player,excluded=new Set()){
  if(player && occupied.some(b=>frameTouchesPlayer(b,player)))return '建物が体にかかります。部材の外へ出てから着工してください。';
  const nearby=world.structures.filter(s=>!excluded.has(s.id) && Math.hypot(s.x-site.x,s.z-site.z)<radius+15);
  const existing=buildContacts(nearby);
  const collides=(a,b)=>a.bottom<b.top-.028 && b.bottom<a.top-.028 && touches(a,a.w,a.d,b,b.w,b.d,-.018);
  if(occupied.some(a=>existing.some(b=>collides(a,b))))return '建物の部材が別の設備に重なります。少し離して置いてください。';
  return '';
}
