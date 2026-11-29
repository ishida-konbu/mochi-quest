import {frameRows,framedBill,validFrame,frameEdges} from './p55-free-frame.js';
import {equipmentList,equipmentItem,installedParts,validEquipment,separated} from './p5-equipment.js';
import {regionalBathLayout} from './private-bath-layout.js';
import {roofSockets} from './p5-build-ornaments.js';
import {REGIONAL_MODULES as defs,movableGoods} from './p5-build-catalog.js';
import {packagePlan,currentPlanEdition,workFee,addAmounts} from './p5-build-plan.js';
import {REGIONAL} from './p5-catalog.js';
import {learned,localVisible} from './p5-lessons.js';
import {P5_RESOURCES} from './p5-resources.js';
import {point,heading,fail} from './p5-build-survey.js';
import {MAX_FLOOR_LIFT} from './living-build-state.js';

const natural=n=>Number.isSafeInteger(n)&&n>=0;
const object=o=>o!==null && typeof o==='object' && !Array.isArray(o);
const label=id=>id==='wood'?'木材':id==='coins'?'銭':P5_RESOURCES[id]?.name??id;
const unit=id=>id==='wood'?'本':id==='coins'?'文':P5_RESOURCES[id]?.unit??'個';
export function billText(bom){
  return Object.entries(bom).filter(([,n])=>n).map(([id,n])=>label(id)+n+unit(id)).join('・')||'なし';
}
export function available(w,id){return id==='coins'?w.wallet:id==='wood'?w.wood:w.materials?.[id]??0;}
export function shortage(w,bom){
  const missing={};
  for(const [id,n] of Object.entries(bom))if(available(w,id)<n)missing[id]=n-available(w,id);
  return Object.keys(missing).length?billText(missing)+'が不足しています。':'';
}
export function debit(w,bom){
  const costs={};
  for(const [id,n] of Object.entries(bom)){
    if(!n)continue;
    if(id==='wood'){w.wood-=n;continue;}
    if(id==='coins'){w.wallet-=n;continue;}
    const taken=Math.floor((w.materialCosts[id]??0)*n/w.materials[id]);
    w.materials[id]-=n;
    w.materialCosts[id]=(w.materialCosts[id]??0)-taken;
    if(taken)costs[id]=taken;
  }
  return costs;
}
export function allowedBuild(w,def,here){
  return (!REGIONAL[def.region].secret || localVisible(w,def.region,here) && (here===def.region || w.contacts?.[def.region]?.exportPermission)) &&
    (learned(w,def.region,def.rank,'build') || movableGoods.includes(def.part) && w.madeProducts?.[def.id]>0);
}
export function constructionBill(w,def,site){
  const {campId,regionId}=site;
  if(!allowedBuild(w,def,regionId))return fail('その景の建築指南で設計図を習うか、置き家具の完成品を用意してください。');
  const assembly=site.frame && def.part==='floor';
  const planned=assembly?frameRows(def,site.frame):def.part==='package'?packagePlan(def):[{kind:def.id,x:0,z:0,yaw:0}];
  if(w.structures.length+planned.length>512 || w.structures.filter(s=>s.campId===campId).length+planned.length>384 ||
      w.nextStructureId+planned.length>Number.MAX_SAFE_INTEGER)return fail('建築上限は野営地ごとに384点、全体で512点です。');
  const stock={...w.madeProducts},bom={wood:site.foundationWood,coins:workFee(def)},used={};
  const rows=planned.map(part=>{
    const made=!site.frame && (stock[part.kind]??0)>0;
    if(made){stock[part.kind]--;used[part.kind]=(used[part.kind]??0)+1;}
    else addAmounts(bom,site.frame?framedBill(defs[part.kind],site.frame,site.storey>1,part.length??site.length):defs[part.kind].bom);
    return {...part,made};
  });
  const reason=shortage(w,bom);
  return {...site,ok:!reason,reason,bom,used,rows};
}
export function installBill(w,def,site){
  const {rows,campId,regionId,terrain}=site;
  const first=w.nextStructureId,idAt=i=>'build-'+(first+i);
  const project=def.part==='package',estate=project&&def.region==='kyo'&&def.rank===5;
  const structures=rows.map((r,i)=>{
    const framed=!!site.frame,assembly=framed&&def.part==='floor';
    const host=(project||assembly)&&r.floor!=null?r.floor:null,part=defs[r.kind].part;
    const rise=r.lift??(host!==null && movableGoods.includes(part)&&!['linen','cover','pillow'].includes(part)?.18:0);
    const p=point(site,r.x,r.z);
    const parentId=host!==null?idAt(host):site.parentId;
    const supports=project||assembly&&host!==null?(r.support??[]).map(idAt):site.support;
    let costs={};
    if(r.made)w.madeProducts[r.kind]--;
    else costs=debit(w,framed?framedBill(defs[r.kind],site.frame,site.storey>1,r.length??site.length):defs[r.kind].bom);
    const floor=host!==null?rows[host]:null;
    const y=site.y+rise+(floor && ['linen','pillow','cover'].includes(part)&&floor.floor!=null?.18:0);
    return {id:idAt(i),kind:r.kind,...(equipmentList(r.kind).length?{equipment:installedParts({kind:r.kind,id:idAt(i)})}:{}),...p,y,yaw:heading(site.yaw+r.yaw),regionId,terrain,campId,
      ...(part==='bath'?{bathLayout:regionalBathLayout(defs[r.kind])}:{}),
      ...(framed?{frame:{...site.frame},storey:site.storey,...(part==='floor'&&site.stairRise?{stairRise:site.stairRise,bearing:site.bearing}:{})}:{}),
      ...(defs[r.kind].formerRoofBom?{roofReceipt:2}:{}),
      ...(parentId?{parentId}:{}),support:supports??[],...(r.bay?{bay:r.bay}:{}),...(r.surfaceUse?{surfaceUse:r.surfaceUse}:{}),source:r.made?'made':'raw',costsPaid:costs,
      ...((r.length??site.length)?{length:r.length??site.length}:{}),
      ...(project?{project:idAt(0),planEdition:currentPlanEdition,planIndex:i,lotKind:def.id,lotPose:{x:site.x,z:site.z,yaw:site.yaw}}:{}),...(estate?{estate:{x:site.x,z:site.z,yaw:site.yaw},stage:r.stage}:{}),
      ...(i===0&&!parentId&&site.floorEntryBay!==undefined?{floorEntryBay:site.floorEntryBay,...(site.floorLift?{floorLift:site.floorLift}:{})}:{}),
      ...(i===0&&site.foundationWood?{foundationWood:site.foundationWood}:{}),
      ...(i===0&&workFee(def)?{workFee:workFee(def)}:{})};
  });
  w.wood-=site.foundationWood;w.wallet-=workFee(def);
  w.structures=[...w.structures,...structures];w.nextStructureId+=rows.length;
  return {ok:true,message:def.name+'を設けました。',structure:structures[0],structures};
}
// Installed parts keep their original bill, including zero-cost inventory.
function paidMaterials(s,d){
  if(s.frame)return framedBill(d,s.frame,s.storey>1,s.length);
  if(d.formerRoofBom&&s.roofReceipt===undefined)return d.formerRoofBom;
  return s.project&&(s.planEdition??1)===1?d.legacyBom??d.bom:d.bom;
}
export function buildRefund(w,structures){
  const bom={},goods={},costs={};
  for(const s of structures){
    const d=defs[s.kind],bomPaid=paidMaterials(s,d);
    if(separated(s)){
      for(const item of Object.values(s.equipment)){
        if(!item)continue;
        if(item.source==='bundle'&&s.source==='raw'){
          const child=equipmentItem(item.kind);
          addAmounts(bom,child.bom);
          for(const id of Object.keys(child.bom))if(s.costsPaid[id])costs[id]=(costs[id]??0)+s.costsPaid[id];
        }else goods[item.kind]=(goods[item.kind]??0)+1;
      }
    }else if(s.source==='made')goods[s.kind]=(goods[s.kind]??0)+1;
    else {addAmounts(bom,bomPaid);addAmounts(costs,s.costsPaid);}
    addAmounts(bom,{wood:s.foundationWood??0,coins:s.workFee??0});
  }
  for(const [id,n] of Object.entries(bom)){
    const value=available(w,id)+n;
    if(!natural(value)||value>(P5_RESOURCES[id]?.limit??Number.MAX_SAFE_INTEGER))return fail('返却先の材料袋に空きがありません。');
  }
  if(Object.entries(goods).some(([id,n])=>(w.madeProducts[id]??0)+n>100000))return fail('完成品を戻す場所がありません。');
  return {ok:true,bom,goods,costs,structures,woodDelta:-(bom.wood??0),coinsDelta:-(bom.coins??0)};
}
export function returnProducts(w,result){
  for(const [id,n] of Object.entries(result.bom)){
    if(id==='coins')w.wallet+=n;
    else if(id==='wood')w.wood+=n;
    else w.materials[id]=(w.materials[id]??0)+n;
  }
  addAmounts(w.materialCosts,result.costs);
  addAmounts(w.madeProducts,result.goods);
}
export const createMakingState=()=>({madeProducts:{},storedProducts:{},localMadeProducts:{}});
export function exchangeMadeProducts(world,to){
  const stores=world.localMadeProducts??={};
  for(const [id,n] of Object.entries(world.madeProducts)){
    const home=equipmentItem(id)?.region;
    if(!n || !REGIONAL[home]?.secret || world.contacts?.[home]?.exportPermission || to===home)continue;
    const local=stores[home]??={};local[id]=(local[id]??0)+n;delete world.madeProducts[id];
  }
  for(const [home,local] of Object.entries(stores)){
    if(home!==to && !world.contacts?.[home]?.exportPermission)continue;
    addAmounts(world.madeProducts,local);delete stores[home];
  }
}
export function validMakingState(w){
  const goods=bag=>object(bag)&&Object.entries(bag).every(([id,n])=>equipmentItem(id)&&equipmentItem(id).part!=='package'&&natural(n)&&n<=100000);
  if(!goods(w.madeProducts)||!object(w.storedProducts) || !Array.isArray(w.structures))return false;
  if(!object(w.localMadeProducts??{})||!Object.entries(w.localMadeProducts??{}).every(([region,bag])=>
    REGIONAL[region]?.secret&&goods(bag)&&Object.keys(bag).every(id=>equipmentItem(id).region===region)))return false;
  const byId=new Map(w.structures.map(s=>[s.id,s]));
  if(!Object.entries(w.storedProducts).every(([id,bag])=>byId.get(id)?.kind==='chest'&&goods(bag)))return false;
  const roomPlans=new Map();
  for(const s of w.structures){
    if(!validEquipment(s))return false;
    const d=defs[s.kind];if(!d)continue;
    if(s.floorEntryBay!==undefined || s.floorLift!==undefined){
      if(d.part!=='floor'||s.parentId||s.project||(s.storey??1)!==1 ||
        !Number.isInteger(s.floorEntryBay)||s.floorEntryBay<36||s.floorEntryBay>47 ||
        s.floorLift!==undefined&&(!Number.isFinite(s.floorLift)||s.floorLift<=0||s.floorLift>MAX_FLOOR_LIFT))return false;
    }
    if(s.frame!==undefined && (!validFrame(s.frame)||s.project||!['floor','post','beam','roof','wall','fitting'].includes(d.part) || s.source!=='raw' || !Number.isInteger(s.storey)||s.storey<1||s.storey>5))return false;
    if(!s.frame&&(s.storey!==undefined||s.stairRise!==undefined||s.bearing!==undefined))return false;
    const oldLot=s.project&&(s.planEdition??1)===1;
    const paid=paidMaterials(s,d);
    if(s.roofReceipt!==undefined&&(s.roofReceipt!==2||!d.formerRoofBom||(s.project&&s.planEdition!==4)))return false;
    if(d.formerRoofBom&&s.planEdition===4&&s.roofReceipt!==2)return false;
    if(d.part==='package'||!['made','raw'].includes(s.source)||!object(s.costsPaid)||!Object.entries(s.costsPaid).every(([k,n])=>
      s.source==='raw' && P5_RESOURCES[k] && n<=12*(paid[k]??0) && natural(n)) || !Array.isArray(s.support))return false;
    if(s.project && (!defs[s.lotKind] || defs[s.lotKind].part!=='package' || !s.lotPose || ![s.lotPose.x,s.lotPose.z,s.lotPose.yaw].every(Number.isFinite) ||
      !natural(s.planIndex)))return false;
    if(s.planEdition!==undefined && (!s.project || ![1,2,3,4].includes(s.planEdition)))return false;
    if(d.part==='floor'&&s.planEdition===4){
      if(!roomPlans.has(s.lotKind))roomPlans.set(s.lotKind,packagePlan(defs[s.lotKind],4));
      const row=roomPlans.get(s.lotKind)[s.planIndex];
      if(!row||row.kind!==s.kind||row.surfaceUse!==s.surfaceUse)return false;
    }else if(s.surfaceUse!==undefined)return false;
    if(s.workFee!==undefined && (!s.project || ![10,30,80,180].includes(s.workFee)))return false;
    if(s.length!==undefined && (!(s.frame?[s.frame.width,s.frame.depth]:[2.8,3.2]).includes(s.length)|| !['beam','wall','fitting','rail'].includes(d.part)))return false;
    if(s.bay && (d.part!=='roof'||!s.project||!['i','j','nx','nz'].every(k=>Number.isInteger(s.bay[k]))||
      s.bay.nx<1||s.bay.nz<1||s.bay.nx>6||s.bay.nz>3||s.bay.i<0||s.bay.i>=s.bay.nx||s.bay.j<0||s.bay.j>=s.bay.nz))return false;
    if(s.slide!==undefined && (d.part!=='fitting'||typeof s.open!=='boolean'||!Number.isFinite(s.slide)||s.slide<0||s.slide>1))return false;
    if(s.open!==undefined && (d.part!=='fitting'||typeof s.open!=='boolean'))return false;
    if(s.estate && (d.region!=='kyo'||d.rank!==5 || ![s.estate.x,s.estate.z,s.estate.yaw].every(Number.isFinite) || !Number.isInteger(s.stage)||s.stage<1||s.stage>6))return false;
    const camp=byId.get(s.campId);
    if(camp?.kind!=='camp'||Math.hypot(camp.x-s.x,camp.z-s.z)>(s.project?52:s.frame||byId.get(s.parentId)?.frame?34:27))return false;
    if(!oldLot && d.mount==='garden' && s.parentId)return false;
    if(!oldLot && ['ridge','eave'].includes(d.mount)){
      const roof=byId.get(s.parentId),roofDef=defs[roof?.kind];
      if(!roof || roofDef?.part!=='roof' || s.support.length!==1 || s.support[0]!==roof.id)return false;
      // A tile end already installed on the market's former R2 roof stays
      // attached. New placements always use the actual current covering.
      const mounts=roofDef.bom.templeTile||roofDef.bom.roofTile?roofDef.bom:paidMaterials(roof,roofDef);
      const sockets=roofSockets(roofDef,roof.bay,d.mount,mounts,roof);
      if(!sockets.some(q=>{const p=point(roof,q.x,q.z);return Math.hypot(s.x-p.x,s.z-p.z,roof.y+q.dy-s.y)<.002&&Math.abs(heading(s.yaw-roof.yaw-q.yaw))<1e-7;}))return false;
    }
    if(s.support.some(id=>!byId.has(id)||byId.get(id).campId!==s.campId||id===s.id))return false;
    const host=byId.get(s.parentId);
    if(s.parentId&&(!host||host.campId!==s.campId || Number(host.id.slice(6))>=Number(s.id.slice(6))))return false;
    const h=defs[host?.kind]?.part??host?.kind;
    if(['pillow','linen','cover'].includes(d.part) && (h!=='bed'||Math.hypot(host.x-s.x,host.z-s.z,host.y-s.y)>.02))return false;
    if(['post','beam','wall','roof','fitting'].includes(d.part)&&h!=='floor')return false;
    if(host&&Math.hypot(host.x-s.x,host.z-s.z)>(host.frame?Math.hypot(host.frame.width,host.frame.depth)/2+(defs[host.kind].part==='roof'?host.frame.eave+host.frame.projection+.4:.05):2.3))return false;
    if(s.frame){
      const f=s.frame;
      if(d.part==='floor'){
        if(s.storey===1){if(host||s.support.length||s.stairRise!==undefined||s.bearing!==undefined)return false;}
        else{
          if(h!=='floor'||!host.frame||host.storey+1!==s.storey||host.frame.width<f.width||host.frame.depth<f.depth||host.frame.width!==(s.bearing??f).width||host.frame.depth!==(s.bearing??f).depth ||
            s.stairRise!==host.frame.height||Math.hypot(s.x-host.x,s.z-host.z,s.y-host.y-s.stairRise)>.002 || Math.abs(heading(s.yaw-host.yaw))>1e-7 ||
            s.support.length!==4||new Set(s.support).size!==4||s.support.some(id=>byId.get(id).parentId!==host.id||defs[byId.get(id).kind].part!=='beam'))return false;
        }
      }else{
        if(!host?.frame || h!=='floor'||host.storey!==s.storey||Object.keys(f).some(k=>f[k]!==host.frame[k])||Math.abs(host.y-s.y)>.002||s.stairRise!==undefined||s.bearing!==undefined)return false;
        const matches=(x,z,a)=>{const q=point(host,x,z);return Math.hypot(s.x-q.x,s.z-q.z)<.002 && Math.abs(heading(s.yaw-host.yaw-a))<1e-7;};
        if(d.part==='roof'&&(!matches(0,0,0)||f.roof==='open'))return false;
        if(d.part==='post'&&![-1,1].some(u=>[-1,1].some(v=>matches(u*f.width/2,v*f.depth/2,0))))return false;
        if(['beam','wall','fitting'].includes(d.part)&&!frameEdges(f).some(([u,v,a,l])=>l===s.length&&matches(u,v,a)))return false;
      }
    }
    const expected={beam:['post',2],roof:['beam',4],fitting:[null,1],wall:['beam',1]}[d.part];
    if(expected && (s.support.length!==expected[1] || s.support.some(id=>{
      const p=byId.get(id),type=defs[p.kind]?.part;
      return (expected[0]?type!==expected[0]:!['wall','beam'].includes(type))||Math.hypot(s.x-p.x,s.z-p.z)>(s.frame?Math.max(s.frame.width,s.frame.depth)/2+.02:1.67);
    })))return false;
  }
  return true;
}
