import {householdPlan,householdEnclosure,householdFurnish,estateRooms} from './p5-house-rooms.js';
import {regionalHomestead} from './p5-homestead-plans.js';
import {roofSockets} from './p5-build-ornaments.js';
import {REGIONAL_MODULES as defs} from './p5-build-catalog.js';

// Grid nodes are shared between bays. Doors occupy a clear half-bay beside a wall panel.
const stride=3.2, span=2.8;
export const wingPlan=[
  [[0,-8,3,3,6,8,3,0,3]],                       // main hall
  [[-8,.4,2,1,5,2,2,1,1],[8,.4,2,1,5,2,2,1,1]],
  [[-3.2,-1,1,2,0,0,0,0,1],[3.2,-1,1,2,0,0,0,0,1]],
  [[0,6.8,1,1,0,0,1,0,1]],
  [[11.2,13.3,2,1,4,2,1,0,0]],
  [[-11.2,13.3,2,1,4,2,1,0,0]],
];
const standard=[[1,1,3,1,1,1,1],[2,1,5,2,2,1,2],[2,2,7,3,3,1,3],[3,2,10,5,4,2,4],[3,3,12,6,6,2,6]];
export const currentPlanEdition=4;
export function packagePlan(def,edition=currentPlanEdition){
  const parts=[],special=def.region==='kyo'&&def.rank===5;
  const add=(part,x,z,yaw=0,floor=null,support=[],extra={})=>{
    const i=parts.length;
    parts.push({kind:def.prefix+part,x,z,yaw,floor,support,...extra});
    return i;
  };
  function pavilion([x,z,nx,nz,walls,doors,seats,beds,ornaments],stage,layout){
    const floors=[],posts=[],edges=[],boundaries=[],roomEdges=[];
    const left=x-nx*stride/2,back=z-nz*span/2;
    for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
      const u=left+(ix+.5)*stride,v=back+(iz+.5)*span;
      floors.push(add('floor',u,v,0,null,[],{stage}));
    }
    const floor=(i,j)=>floors[Math.min(j,nz-1)*nx+Math.min(i,nx-1)];
    const post=(i,j)=>posts[j*(nx+1)+i];
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)
      posts.push(add('post',left+i*stride,back+j*span,0,floor(i,j),[],{stage}));
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const u=left+i*stride,v=back+j*span;
      const edge=(x,z,yaw,to,length,border)=>{
        const anchors=[post(i,j),to],beam=add('beam',x,z,yaw,floor(i,j),anchors,{stage,length});
        if(layout)roomEdges.push({i,j,along:Math.abs(Math.sin(yaw))<.01,x,z,yaw,floor:floor(i,j),length,beam});
        edges.push(beam);if(border)boundaries.push({x,z,yaw,anchors:[beam],floor:floor(i,j),length});
      };
      if(i<nx)edge(u+stride/2,v,j===0?Math.PI:0,post(i+1,j),stride,j===0||j===nz);
      if(j<nz)edge(u,v+span/2,i===0?-Math.PI/2:Math.PI/2,post(i,j+1),span,i===0||i===nx);
    }
    for(const f of floors){
      const {x,z}=parts[f];
      const near=edges.filter(b=>Math.hypot(parts[b].x-x,parts[b].z-z)<1.66);
      add('roof',x,z,0,f,near,{stage,bay:{i:floors.indexOf(f)%nx,j:Math.floor(floors.indexOf(f)/nx),nx,nz}});
    }
    const smallRoom=edition>=3 && def.rank===1;
    // Leave at least the middle of the fore bay free. In halls with several
    // screens, their leaves slide onto fixed panels instead of sealing the aisle.
    if(layout){
      householdEnclosure(layout,roomEdges,parts,add,stage,special);
      householdFurnish(def,layout,floors,parts,add,stage);
    }else{
    boundaries.sort((a,b)=>a.z-b.z || a.x-b.x);
    for(let n=0;n<Math.max(walls,doors);n++){
      const e=boundaries[n%boundaries.length],{x,z,yaw,floor,length}=e;
      let anchors=e.anchors;
      if(n<walls)anchors=[add('wall',x,z,yaw,floor,anchors,{stage,length})];
      if(n<doors)add('fitting',x,z,yaw,floor,anchors,{stage,length});
    }

    for(let i=0;i<beds;i++){
      const f=floors[i%floors.length],{x,z}=parts[f],bedX=x+(smallRoom?.73:-.59),yaw=smallRoom?Math.PI:0,bed=add('bed',bedX,z,yaw,f,[],{stage});
      for(const p of ['linen','pillow','cover'])add(p,bedX,z,yaw,bed,[],{stage});
    }
    for(let i=0;i<seats;i++){
      const f=floors[i%floors.length],{x,z}=parts[f];
      add('furniture',x+(smallRoom?-.80:.87),z+(smallRoom?.72:-.68),0,f,[],{stage});
    }
    }
    const ornament=defs[def.prefix+'ornament'];
    if(edition>=2 && (ornament.mount==='ridge'||ornament.mount==='eave')){
      const roofIds=parts.flatMap((p,i)=>defs[p.kind].part==='roof' && floors.includes(p.floor)?[i]:[]);
      const variants=[ornament,...(defs[ornament.id+'.b']?[defs[ornament.id+'.b']]:[])];
      let count=0;
      for(const item of variants)for(const roofId of roofIds){
        const r=parts[roofId],d=defs[r.kind],sockets=roofSockets(d,r.bay,item.mount,edition<4?d.formerRoofBom??d.bom:d.bom);
        for(const q of sockets){
          if(count>=ornaments)break;
          add(item.id.slice(def.prefix.length),r.x+q.x,r.z+q.z,q.yaw,roofId,[roofId],{stage,lift:q.dy});
          count++;
        }
      }
    }else for(let i=0;i<ornaments;i++){
      const f=floors[i%floors.length],{x,z}=parts[f];
      if(edition>=2 && ornament.mount==='garden'){
        if(i===0&&!parts.some(p=>p.gardenGate))add('ornament',0,0,0,null,[],{stage,gardenGate:true});
        else if(defs[ornament.id+'.b'])add('ornament.b',x+.99,z+.65,0,f,[],{stage});
      }else if(layout){
        const role=layout.rooms.join('')[i%floors.length];
        const bedSign=smallRoom?(def.region==='snow'?-1:1):special&&stage===2?layout.side:-1;
        const side=role==='B'?-bedSign:role==='T'||special&&stage===2?layout.side:-layout.side;
        // The widest traveller turns between the shop door and bed in
        // these single-bay houses. Store the ornament behind the desk.
        if(smallRoom&&layout.yard==='street')add('ornament',x+1.18,z-1.04,0,f,[],{stage});
        else if(special&&stage===2&&role==='B'&&x<0)add('ornament',x+1.18,z-.89,0,f,[],{stage});
        else add('ornament',x+side*1.24,z+.88,0,f,[],{stage});
      }else add('ornament',x+(smallRoom?-1.21:.99),z+(smallRoom?.01:.65),0,f,[],{stage});
    }
    return floors;
  }
  if(special){
    for(let n=1;n<=6;n++){
      if(def.stage && def.stage!==n)continue;
      for(const section of wingPlan[n-1])pavilion(section,n,edition>=4?{rooms:estateRooms(n,section[0]),side:section[0]<0?-1:1,yard:'court'}:null);
      if(n===4){add('basin',0,10.1,0,null,[],{stage:n});add('step',0,8.54,0,null,[],{stage:n});}
      if(n===3)for(const x of [-4.8,4.8])for(const z of [-2.4,.4])add('rail',x,z,Math.PI/2,null,[],{stage:n,length:2.8});
      if(n===1)for(const x of [-3.2,3.2])add('rail',x,-3.8,0,null,[],{stage:n});
      if(n===5)add('kitchen',11.2,7.1,0,null,[],{stage:n});
      if(n===6)add('bath',-11.2,7.1,0,null,[],{stage:n});
    }
  }else{
    const dimensions=standard[def.rank-1], [nx,nz]=dimensions;
    const kitchen=defs[def.prefix+'kitchen'],bath=defs[def.prefix+'bath'];
    if(edition>=4){
      householdPlan(def,kitchen,bath,pavilion,add);
    }else if(edition>=2){
      regionalHomestead(def,dimensions,kitchen,bath,pavilion,add);
    }else{
      const houseZ=-(Math.max(kitchen.depth,bath.depth)+.6)/2;
      pavilion([0,houseZ,...dimensions],1);
      const yard=houseZ+nz*span/2+Math.max(kitchen.depth,bath.depth)/2+.8;
      add('kitchen',-(bath.width+.65)/2,yard);
      add('bath',(kitchen.width+.65)/2,yard);
    }
  }
  for(const gate of parts.filter(p=>p.gardenGate)){
    const [w,h]=[def.width,def.depth];
    const occupied=parts.filter(p=>p!==gate&&p.floor===null);
    // Face the yard from an unoccupied edge. Retain clear ground on both
    // sides of the gate opening and leave the household workstations usable.
    const fits=(x,z,yaw)=>{
      const gw=yaw?.85:2.72,gd=yaw?2.72:.85;
      return occupied.every(p=>{const d=defs[p.kind];return Math.abs(p.x-x)>(gw+d.width)/2+.12 || Math.abs(p.z-z)>(gd+d.depth)/2+.12;});
    };
    const sites=[];
    for(const sign of [1,-1])for(let x=-w/2+1.60;x<=w/2-1.5;x+=.55)sites.push([x,sign*(h/2-.45),0]);
    for(const sign of [1,-1])for(let z=-h/2+1.60;z<=h/2-1.5;z+=.55)sites.push([sign*(w/2-.45),z,Math.PI/2]);
    const [x,z,yaw]=sites.find(([x,z,a])=>fits(x,z,a))??sites[0];
    Object.assign(gate,{x,z,yaw});
  }
  return parts;
}
export const addAmounts=(out,more)=>{for(const [key,n] of Object.entries(more))out[key]=(out[key]??0)+n;return out;};
export const workFee=def=>def.part==='package'?(def.stage?30:[0,10,30,80,180][def.rank-1]):0;
export function packageCost(def){
  const bom={coins:workFee(def)};
  for(const part of packagePlan(def))addAmounts(bom,defs[part.kind].bom);
  return bom;
}
