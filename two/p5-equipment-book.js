import {equipmentList,equipmentProducts,equipmentOn,installedParts,fitsSocket,equipmentPrice,setBathKind} from './p5-equipment.js';
import {BATH_KINDS,bathKindOf} from './p5-bath-kinds.js';
import {debit,shortage,billText} from './p5-build-account.js';
import {learned,localVisible} from './p5-lessons.js';
import {nearbyInstallation} from './p5-installation.js';
import {nearestRegionalSite,nearestRegionalTradeSite,regionalTradeSiteFor} from './p5-sites.js';
import {P5_RESOURCES} from './p5-resources.js';
import {REGIONAL} from './p5-catalog.js';
import {buildContacts} from './living-build-contacts.js';
import {syncBuildTerrain} from './living-build.js';

const fail=reason=>({ok:false,reason}),ok=message=>({ok:true,message});
function canCarry(world,d,here){
  return !REGIONAL[d.region].secret || localVisible(world,d.region,here)&&(here===d.region||world.contacts?.[d.region]?.exportPermission);
}
export function tradeEquipment(world,player,here,id,action){
  const d=equipmentProducts[id];
  const working=action==='make';
  const site=working?nearestRegionalSite(player,here,world):nearestRegionalTradeSite(player,here,world);
  if(!d||!site||!canCarry(world,d,here))return fail(!working?'部品を扱う市の店先まで歩いてください。':'部品を扱う職人の作業台に近づいてください。');
  const n=world.madeProducts[id]??0;
  if(action==='sell'){
    if(!n)return fail('手持ちの部品がありません。');
    const payment=d.bom.coins;
    if(!Number.isSafeInteger(world.wallet+payment))return fail('銭入れが一杯です。');
    world.madeProducts[id]=n-1;world.wallet+=payment;return ok(d.name+'を'+payment+'文で売りました。');
  }
  if(!['buy','make'].includes(action)||!learned(world,d.region,d.rank,action==='buy'?'build':'make'))return fail('先に対応する建築または製作の指南を受けてください。');
  if(n>=100000)return fail('部品袋が一杯です。');
  const bom=action==='buy'?{coins:equipmentPrice(d.bom)}:d.bom;
  const reason=shortage(world,bom);if(reason)return fail(reason);
  debit(world,bom);world.madeProducts[id]=n+1;return ok(d.name+'を部品袋に収めました。');
}
export function fitEquipment(world,player,installation,id,attach){
  const d=equipmentProducts[id],s=world.structures.find(r=>r.id===installation);
  if(!d||!s||!fitsSocket(s.kind,d)||typeof attach!=='boolean')return fail('対応する据付先と部品を選んでください。');
  const family=s.kind.endsWith('.bath')?'bath':'kitchen';
  const near=nearbyInstallation(world,player,family);
  if(near?.record.id!==s.id||world.cookingStation===s.id||!canCarry(world,d,s.regionId))return fail('設備の手前で、作業を終えてから交換してください。');
  const n=world.madeProducts[id]??0,parts=installedParts(s);
  if(attach?parts[d.slot]||n<=0:parts[d.slot]?.kind!==id||n>=100000)return fail('据付口か手持ちの部品数が変わりました。');
  const equipment={...parts,[d.slot]:attach?{id:s.id+'/'+d.slot,kind:id,source:'stock'}:null};
  const next={...s,equipment};
  const omitted=attach?s:next,present=attach?next:s;
  const baseline=new Set(buildContacts([omitted]).map(c=>JSON.stringify(c)));
  for(const c of buildContacts([present])){
    if(baseline.has(JSON.stringify(c)))continue;
    const dx=player.x-c.x,dz=player.z-c.z,yaw=c.yaw??0;
    if(Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<c.w/2+.28&&
       Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))<c.d/2+.28&&player.y<c.top+.06&&player.y+1.48>c.bottom)
      return fail('部品から一歩離れてください。');
  }
  world.madeProducts[id]=n+(attach?-1:1);
  world.structures=world.structures.map(r=>r===s?next:r);syncBuildTerrain(world);
  return ok(d.name+(attach?'を据え付けました。':'を取り外し、部品袋に収めました。'));
}
// Optional preparation at individual installed tools. Ingredient basis follows
// the same grams into the finished ingredient.
export function operateEquipment(world,player,id,action){
  const s=world.structures.find(r=>r.id===id),family=s?.kind.split('.').at(-1);
  if(!['bath','kitchen'].includes(family)||nearbyInstallation(world,player,family)?.record.id!==id)return fail('設備の前で操作してください。');
  if(family==='bath')return fail(equipmentOn(s,'tub')?'浴槽にはいつでも温かい湯が張ってあります。':'浴槽を据え付けてください。');
  const needs={roast:'stove',grind:'mortar'};
  if(!Object.hasOwn(needs,action))return fail('台所で行える作業を選んでください。');
  if(!equipmentOn(s,needs[action]))return fail('その内部設備が必要です。');
  const [from,to]=action==='roast'?['marketSoy','soy']:['soy','kinako'];
  const grams=20,input=world.inventory[from]??0,output=world.inventory[to]??0;
  if(input<grams||output+grams>P5_RESOURCES[to].limit)return fail(P5_RESOURCES[from].name+'20gと、食材袋の空きが必要です。');
  const basis=Math.floor((world.costs[from]??0)*grams/input);
  world.inventory[from]=input-grams;world.costs[from]=(world.costs[from]??0)-basis;
  world.inventory[to]=output+grams;world.costs[to]=(world.costs[to]??0)+basis;
  return ok(P5_RESOURCES[to].name+'を20g仕上げました。');
}
export function renderBathKind(shared,parent,record) {
  if (!equipmentOn(record,'tub')) return;
  const {world,el,updateReceipt} = shared;
  const group = el('fieldset',undefined,'life-bath-kinds');
  const options = el('div',undefined,'life-bath-options');
  const selected = bathKindOf(record);
  for (const [kind,name] of Object.entries(BATH_KINDS)) {
    const choice = el('input');
    choice.type = 'radio';
    choice.name = 'bath-kind';
    choice.value = kind;
    choice.checked = selected === kind;
    choice.onchange = () => {
      const result = setBathKind(world,record.id,kind);
      if (!result.ok) {
        const current = bathKindOf(world.structures.find(s=>s.id===record.id));
        options.querySelector('[value="'+current+'"]').checked = true;
      }
      updateReceipt(result);
    };
    const label = el('label');
    label.append(choice,el('span',name));
    options.append(label);
  }
  group.append(el('legend','湯の種類'),options);
  parent.append(group);
}
export function renderEquipment(shared,site,selected){
  const {world,area,el,game,button,section,choose,save}=shared,here=game.state.regionId,player=game.state.player;
  const finish=result=>{if(result.ok)save();choose('making',result.message??result.reason);};
  const local=['bath','kitchen'].map(k=>nearbyInstallation(world,player,k)?.record).filter(Boolean);
  for(const s of local){
    const panel=section('据え付けた内部設備',area);
    if(s.kind.endsWith('.bath')){
      panel.append(el('p',equipmentOn(s,'tub')?'浴槽にはいつでも入れるよう、温かい湯が張ってあります。':'浴槽を据え付けると入浴できます。'));
      renderBathKind(shared,panel,s);
    }
    for(const socket of equipmentList(s.kind)){
      const current=installedParts(s)[socket.slot],on=!!current;
      const d=current?equipmentProducts[current.kind]:socket,n=world.madeProducts[d.id]??0;
      const origin=c=>REGIONAL[c.region].name+'・第'+c.rank+'段';
      const b=button(d.name+(on?'を取り外す':'を据え付ける'),()=>finish(fitEquipment(world,player,s.id,d.id,!on)));
      b.disabled=!on&&!n;
      panel.append(el('p',d.name+'　'+d.job+' ／ '+(on?'据付済み／'+origin(d):'空き')+' ／ 手持ち'+n+'点'),b);
      if(!on){
        for(const [id,count] of Object.entries(world.madeProducts)){
          const alt=equipmentProducts[id];
          if(count>0&&id!==d.id&&alt?.slot===d.slot&&fitsSocket(s.kind,alt)&&canCarry(world,alt,here))
            panel.append(button(origin(alt)+'の'+alt.name+'を据え付ける',()=>finish(fitEquipment(world,player,s.id,id,true))));
        }
        continue;
      }
      const actions={stove:[['roast','大豆を20 g 炒る']],mortar:[['grind','炒り大豆20gをきなこに挽く']]}[d.slot]??[];
      for(const [action,label] of actions){
        panel.append(button(label,()=>finish(operateEquipment(world,player,s.id,action))));
      }
    }
  }
  const parts=equipmentList(selected.id);if(!parts.length)return;
  const panel=section('一式の内訳・部品づくり',area),shop=nearestRegionalTradeSite(player,here,world);
  if(shop)panel.append(button('市で部品を取引する',()=>shared.openWares(parts[0]),'living-route'));
  if(!shop&&localVisible(world,here,here)&&(!REGIONAL[here].secret||world.contacts[here]?.tradePermission))panel.append(shared.route(regionalTradeSiteFor(here,world),'部品を扱う市へ'));
  for(const d of parts){
    const n=world.madeProducts[d.id]??0;
    panel.append(el('p',d.name+'　'+d.job+' ／ '+billText(d.bom)+' ／ 手持ち'+n+'点'));
    if(!canCarry(world,d,here) || !site)continue;
    const make=button(d.name+'を製作',()=>finish(tradeEquipment(world,player,game.state.regionId,d.id,'make')));
    make.disabled=!learned(world,d.region,d.rank,'make')||Boolean(shortage(world,d.bom));
    panel.append(make);
  }
}
