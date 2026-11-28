import {REGIONAL_MODULES as defs} from './p5-build-catalog.js';
import {roofSockets} from './p5-build-ornaments.js';
import {heading,point} from './p5-build-survey.js';

// The pre-regional roof used a .245 m overhang on every side. Evaluate the
// former surface only at its two attachment types. Its ridge was level and
// its eave rose only at the four corners of a hipped roof.
function formerSocket(def,bay,mount,yaw){
  const {nx=1,nz=1,i=0,j=0}=bay??{};
  const halfX=nx*1.6+.245,halfZ=nz*1.4+.245;
  const cx=(i+.5-nx/2)*3.2,cz=(j+.5-nz/2)*2.8;
  const hipped=def.rank>=4||/反り|寺|檜皮/.test(def.name);
  if(mount==='eave'){
    const front=yaw===0;
    if(front?j!==nz-1:j!==0)return null;
    const corner=hipped?.16*(Math.abs(cx)/halfX)**4:0;
    return {x:0,z:(front?halfZ:-halfZ)-cz,dy:2.50+corner-.028};
  }
  const half=halfX*(hipped?.54:1)-.14;
  const x=Math.sign(yaw)*half-cx,z=-cz;
  if(x< -1.6-(i===0?.245:0)||x>1.6+(i===nx-1?.245:0)||
     z< -1.4-(j===0?.245:0)||z>=1.4+(j===nz-1?.245:0))return null;
  return {x,z,dy:2.61+(def.rank>3?1.05:.82)*Math.sqrt(nz)};
}

export function migrateRoofOrnaments(world){
  const records=world?.structures;
  if(!Array.isArray(records)||records.length>512)return world;
  const byId=new Map(records.filter(Boolean).map(s=>[s.id,s]));
  let migrated;
  for(let i=0;i<records.length;i++){
    const s=records[i],mount=defs[s?.kind]?.mount;
    if((mount!=='ridge'&&mount!=='eave')||(s.project&&(s.planEdition??1)===1))continue;
    const roof=byId.get(s.parentId),def=defs[roof?.kind];
    if(def?.part!=='roof'||roof.campId!==s.campId||s.support?.length!==1||s.support[0]!==roof.id)continue;
    for(const socket of roofSockets(def,roof.bay,mount,def.formerRoofBom??def.bom)){
      if(Math.abs(heading(s.yaw-roof.yaw-socket.yaw))>1e-7)continue;
      const old=formerSocket(def,roof.bay,mount,socket.yaw);
      if(!old)continue;
      const at=point(roof,old.x,old.z);
      if(!(Math.hypot(s.x-at.x,s.z-at.z,s.y-roof.y-old.dy)<.002))continue;
      const dest=point(roof,socket.x,socket.z);
      if(Math.hypot(dest.x-s.x,dest.z-s.z,roof.y+socket.dy-s.y)<1e-9)break;
      migrated??=records.slice();
      migrated[i]={...s,...dest,y:roof.y+socket.dy};
      break;
    }
  }
  return migrated?{...world,structures:migrated}:world;
}
