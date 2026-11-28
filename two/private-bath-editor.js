import {REGIONAL_MODULES} from './p5-build-catalog.js';
import {bathCorners,bathLimits,bathMaterials,bathSupplies,regionalBathLayout,validBathLayout} from './private-bath-layout.js';
import {occupiedBath} from './p5-installation.js';
import {buildContacts,frameTouchesPlayer} from './living-build-contacts.js';
import {syncBuildTerrain} from './living-build.js';

export function refitBath(world,player,id,layout){
  const record=world.structures.find(s=>s.id===id),d=REGIONAL_MODULES[record?.kind];
  if(!validBathLayout(d,layout))return {ok:false,reason:'浴場に収まる寸法と部材を選んでください。'};
  const next={...record,bathLayout:{...layout,corners:[...layout.corners]}};
  if(occupiedBath(world,player)?.record.id===id||buildContacts([next]).some(c=>frameTouchesPlayer(c,player)))
    return {ok:false,reason:'浴場の外に立ってから湯船を組み替えてください。'};
  world.structures=world.structures.map(s=>s===record?next:s);
  syncBuildTerrain(world);
  return {ok:true,message:'湯船を組み替えました。踏み段から歩いて入れます。'};
}

export function bathDesignPanel(shell,record,apply){
  let details=shell.querySelector('.build-bath-design');
  if(details?.record===record&&details)return;
  details?.remove();
  const d=REGIONAL_MODULES[record?.kind];if(d?.part!=='bath')return;
  details=document.createElement('details');details.className='build-bath-design';details.record=record;
  const summary=document.createElement('summary');summary.textContent='湯船の形と湯口を組む';details.append(summary);
  const current=record.bathLayout??regionalBathLayout(d),layout={...current,corners:[...current.corners]};
  function field(name,choices,value,change){
    const label=document.createElement('label'),select=document.createElement('select');
    label.textContent=name+' ';label.style.display='block';
    for(const [v,n] of Object.entries(choices))select.add(new Option(n,v));
    select.value=value;select.onchange=()=>change(select.value);label.append(select);details.append(label);return label;
  }
  field('浴槽の材',bathMaterials,layout.material,v=>layout.material=v);
  field('湯口',bathSupplies,layout.supply,v=>layout.supply=v);
  const edges=[];
  field('平面',{oval:'円・楕円',edges:'直線と隅の組み合わせ'},layout.shape,v=>{
    layout.shape=v;for(const label of edges)label.hidden=v==='oval';
  });
  const limit=bathLimits(d);
  for(const [key,label] of [['width','間口'],['depth','奥行']]){
    const dims={};for(let n=4;n<=limit[key];n++)dims[n]=(n/2)+' m';
    field(label,dims,layout[key],v=>layout[key]=Number(v));
  }
  ['手前右','奥右','奥左','手前左'].forEach((name,i)=>{
    const label=field(name+'の隅',bathCorners,layout.corners[i],v=>layout.corners[i]=v);
    edges.push(label);label.hidden=layout.shape==='oval';
  });
  const button=document.createElement('button');button.type='button';button.textContent='この形に組み替える';
  button.onclick=()=>apply(layout);details.append(button);shell.querySelector('.build-choice-actions').before(details);
}
