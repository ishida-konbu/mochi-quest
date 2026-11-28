import {REGIONAL_MODULES as modules} from './p5-build-catalog.js';
import {validBathLayout} from './private-bath-layout.js';
import {P5_RESOURCES} from './p5-resources.js';
import {BATH_KINDS} from './p5-bath-kinds.js';

const layouts={
  bath:[['tub','浴槽と踏み段','入浴'],['heater','風呂釜','釜まわりのしつらえ'],['inlet','給排水口と手桶','洗い場のしつらえ']],
  kitchen:[['bench','調理台と手水鉢','成形・仕上げ'],['stove','かまどと蒸籠','蒸す・加熱'],['mortar','臼と杵','搗く']],
};
export const equipmentProducts=Object.create(null);
const assemblies=new Map();
for(const d of Object.values(modules)){
  const slots=layouts[d.part];if(!slots)continue;
  const children=slots.map(([slot,name,job])=>({id:d.id+'.'+slot,region:d.region,rank:d.rank,part:'equipment',parent:d.id,slot,name,job,bom:{}}));
  for(const [key,n] of Object.entries(d.bom)){
    if(key==='coins'){
      const share=Math.floor(n/3);
      children.forEach((c,i)=>{c.bom.coins=share+Number(i<n%3);});
    }else{
      const i=d.part==='bath'?(key==='stoveClay'||key==='stone'?1:key==='waterPipe'?2:0):
        (key==='stoveClay'?1:key==='stone'||key==='ceramic'?2:0);
      children[i].bom[key]=n;
    }
  }
  for(const c of children)equipmentProducts[c.id]=c;
  assemblies.set(d.id,children);
}
export const equipmentList=kind=>assemblies.get(kind)??[];
export const equipmentItem=id=>equipmentProducts[id]??(Object.hasOwn(modules,id)?modules[id]:undefined);
export const equipmentOn=(s,slot)=>!s.equipment||!!s.equipment[slot];
export const equipmentKey=s=>s.equipment?Object.values(s.equipment).map(item=>item?.kind??'').join(','):'complete';
export function setBathKind(world, id, kind) {
  const record = world.structures.find(s => s.id === id);
  if (modules[record?.kind]?.part !== 'bath' || !equipmentOn(record, 'tub')) {
    return {ok:false, reason:'据え付けた浴槽を選んでください。'};
  }
  if (typeof kind !== 'string' || !Object.hasOwn(BATH_KINDS, kind)) {
    return {ok:false, reason:'湯の種類を選んでください。'};
  }
  if (record.bathKind !== kind) {
    world.structures = world.structures.map(s => s === record ? {...s, bathKind:kind} : s);
  }
  return {ok:true, message:BATH_KINDS[kind]+'に替えました。'};
}
export function installedParts(s){
  return s.equipment??Object.fromEntries(equipmentList(s.kind).map(c=>[c.slot,{id:s.id+'/'+c.slot,kind:c.id,source:'bundle'}]));
}
export function fitsSocket(host,component){
  const frame=modules[host],original=modules[component?.parent];
  if(!frame||!original||frame.part!==original.part)return false;
  // The freestanding hearths and mortars have the same foot and tool reach.
  // The wooden balconies, intake on the tub rim and surrounding worktops
  // span their prepared sockets and therefore need matching dimensions.
  return ['heater','stove','mortar'].includes(component.slot)||(frame.width===original.width&&frame.depth===original.depth);
}
export function validEquipment(s){
  if(s.bathLayout!==undefined&&!validBathLayout(modules[s.kind],s.bathLayout))return false;
  // Old journals retain their manual fill/heat flags. A fitted tub now holds
  // hot water continuously, independently of these historical booleans.
  for(const flag of [s.waterFilled,s.heaterLit]){
    if(flag!==undefined && (modules[s.kind]?.part!=='bath'||typeof flag!=='boolean'))return false;
  }
  if(s.equipment===undefined)return true;
  const parts=equipmentList(s.kind),map=s.equipment;
  if(!parts.length||!map||typeof map!=='object'||Array.isArray(map)||Object.keys(map).length!==parts.length)return false;
  return parts.every(c=>{
    if(!Object.hasOwn(map,c.slot))return false;
    const item=map[c.slot];
    return item===null||item&&Object.keys(item).length===3&&item.id===s.id+'/'+c.slot&&
      (item.source==='bundle'?item.kind===c.id:item.source==='stock'&&equipmentProducts[item.kind]?.slot===c.slot&&fitsSocket(s.kind,equipmentProducts[item.kind]));
  });
}
export function separated(s){
  return s.equipment&&equipmentList(s.kind).some(c=>s.equipment[c.slot]?.source!=='bundle');
}
export function equipmentPrice(bom){
  return (bom.coins??0)+Math.ceil((bom.wood??0)*1.5)+Object.entries(bom).reduce((n,[id,k])=>n+(P5_RESOURCES[id]?Math.ceil(P5_RESOURCES[id].price*k/P5_RESOURCES[id].amount):0),0);
}
export function missingEquipment(s){
  return equipmentList(s.kind).filter(c=>(modules[s.kind].part!=='bath'||c.slot==='tub')&&!equipmentOn(s,c.slot)).map(c=>c.name);
}
