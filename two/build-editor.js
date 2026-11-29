import {frameControls} from './p55-free-frame-panel.js';
import {frameDefaults,frameRows} from './p55-free-frame.js';
import {point,heading} from './p5-build-survey.js';
import {bathDesignPanel,refitBath} from './private-bath-editor.js';
import {REGIONAL_MODULES as regional} from './p5-build-catalog.js';
import {REGIONAL} from './p5-catalog.js';
import {knownBlueprints} from './build-editor-catalog.js';
import {available} from './p5-build-account.js';
import {MAX_FLOOR_LIFT} from './living-build-state.js';
import {packageCost} from './p5-build-plan.js';
// An edit is a draft until its explicit commit. The preview and the journey
// share the survey, including its terrain-dependent material receipt.
import {BUILD_MODULES,surveySite,constructionSite,finishConstruction,HEIGHT_STEP,MAX_HEIGHT_STEPS,
  getMoveRoots,surveyMoveGroup,moveStructureGroup,surveyRemoveGroup,removeStructureGroup,timberTree} from './living-build.js';
import {wrapCoord,wrapDelta,terrainContactHeight} from './terrain.js';
import {marketLocation} from './living-market.js';
import {buildName,createBuildPanel} from './build-editor-panel.js';

const stepAngle=Math.PI/12;
const snapTurn=a=>Math.atan2(Math.sin(Math.round(a/stepAngle)*stepAngle),Math.cos(Math.round(a/stepAngle)*stepAngle));
const level=n=>Math.round(n*100)/100;
const orderedAngle=a=>(Math.round(a*180/Math.PI)%360+360)%360;
const neutral=()=>({dx:0,dz:0,yaw:0,heightSteps:0});
const onFoot=p=>p.grounded && !p.activity && !p.mount && !p.vessel && !p.skiff && !p.inWater && (p.h??0)<.2;
const isFloor=kind=>kind==='floor'||regional[kind]?.part==='floor';

export function createBuildEditor({dialog,game,makeViewport,bearing,save,construct,guideTree,openMaterials,openBook}){
  const p=game.state.player,world=game.state.livingWorld;
  const panel=createBuildPanel(action);
  const controls=frameControls((frame,storey,error)=>{
    frameError=error||'';
    if(!frameError){
      draft={...draft,frame,storey};
      if(frame && storey>1){delete draft.floorLift;liftError='';}
    }
    notice='';refresh();
  });
  panel.shell.querySelector('.build-ticket h3').after(controls.ui);
  const liftLabel=document.createElement('label');liftLabel.className='build-floor-lift';
  const liftField=document.createElement('input');liftField.type='number';liftField.min=0;
  liftField.max=MAX_FLOOR_LIFT;liftField.step='any';liftField.required=true;liftField.inputMode='decimal';
  const liftNumber=document.createElement('span');liftNumber.className='build-frame-number';
  const liftUnit=document.createElement('span');liftUnit.textContent='m';liftUnit.setAttribute('aria-hidden','true');
  liftNumber.append(liftField,liftUnit);liftLabel.append('床の持ち上げ',liftNumber);
  controls.ui.after(liftLabel);
  const levelSelect=document.createElement('label');levelSelect.className='build-frame-level';levelSelect.append('取り付ける階 ');
  const targetLevel=document.createElement('select');
  for(let i=1;i<=5;i++)targetLevel.add(new Option(i+'階',i));
  levelSelect.append(targetLevel);liftLabel.after(levelSelect);
  targetLevel.onchange=()=>{draft={...draft,storey:Number(targetLevel.value)};notice='';refresh();};
  function placement(){
    if(!draft.frame||!grid)return draft;
    return {...draft,x:Math.round(draft.x*4)/4,z:Math.round(draft.z*4)/4};
  }
  let opened=false, busy=false, tool='new', kind='camp', ids=[], range=false, grid=true;
  let diagrams=[],hideRoof=false;
  let freeSize=false,frameError='',liftError='';
  let viewport,draft,delta=neutral(),pivot,center,viewYaw,quote=null,ghosts=[],notice='',activeTree=null,epoch=0;
  const liftingFloor=()=>tool==='new' && isFloor(kind) && (!draft.frame || draft.storey<=1);
  function checkLift(){
    liftError=liftField.validity.valid?'':'床の持ち上げは 0〜'+MAX_FLOOR_LIFT+' m で入力してください。';
    liftField.setAttribute('aria-invalid',String(Boolean(liftError)));
  }
  liftField.oninput=()=>{if(!liftField.validity.valid){checkLift();notice='';refresh();}};
  liftField.onblur=()=>{
    if(busy || !liftingFloor())return;
    checkLift();
    if(!liftError)draft={...draft,floorLift:liftField.valueAsNumber};
    notice='';refresh();
  };
  liftField.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();liftField.blur();}};
  function initialPose(){
    const a=bearing();return {x:wrapCoord(p.x-3.7*Math.sin(a)),z:wrapCoord(p.z-3.7*Math.cos(a)),yaw:snapTurn(a),heightSteps:0};
  }
  function detach(){
    if(!opened)return;
    epoch++;opened=false;busy=false;panel.hideHelp();viewport?.close();panel.shell.remove();
    delete dialog.dataset.builder;dialog.setAttribute('aria-labelledby','dialog-title');
  }
  function mount(){
    if(!dialog.open)return;
    opened=true;delete dialog.dataset.living;dialog.dataset.builder='';
    panel.shell.dataset.tool=tool;panel.catalog.page.hidden=tool!=='catalog';
    const title=tool==='catalog'?panel.catalog.page.querySelector('h2'):panel.shell.querySelector('#build-mode-title');
    if(tool==='catalog')title.id='blueprint-title';
    dialog.setAttribute('aria-labelledby',title.id);dialog.append(panel.shell);
    if(tool==='catalog'){panel.catalog.focus();return;}
    viewport??=makeViewport();
    const plan=tool==='new'?regional[kind]:null;
    const span=plan?.part==='package'?Math.hypot(plan.width,plan.depth)*1.11:0;
    viewport.open({surface:panel.surface,center,yaw:viewYaw,span,onMove:moveBy,onTurn:turnBy,
      onSelect:(items,opts={})=>{if(tool==='select'||(items.length && tool==='new'))select(items,opts.additive);},
      onMoveStart:()=>{if(tool==='select' && ids.length)startMove();}});
    refresh();panel.surface.focus({preventScroll:true});
  }
  function open(preset){
    detach();hideRoof=false;diagrams=knownBlueprints(world,game.state.holdingsRegion ?? game.state.regionId);panel.catalog.setPlans(diagrams);
    const validPreset=diagrams.some(d=>d.id===preset);
    tool=validPreset?'new':'catalog';kind=validPreset?preset:'camp';ids=[];range=false;
    controls.reset();freeSize=false;frameError='';liftError='';targetLevel.value=1;draft=initialPose();delta=neutral();center={...draft,y:terrainContactHeight(draft.x,draft.z)};viewYaw=bearing();notice='';
    mount();
  }
  function select(items,additive=false){
    if(busy)return;
    if(additive){const next=new Set(ids);for(const id of items)next.has(id)?next.delete(id):next.add(id);ids=[...next];}
    else ids=[...new Set(items)];
    tool='select';notice='';refresh();
  }
  function startMove(){
    if(!ids.length)return;
    const roots=getMoveRoots(world,ids);if(!roots.length)return;
    pivot={x:roots[0].x+roots.reduce((s,r)=>s+wrapDelta(r.x-roots[0].x),0)/roots.length,
      z:roots[0].z+roots.reduce((s,r)=>s+wrapDelta(r.z-roots[0].z),0)/roots.length};
    delta={...neutral(),pivot};range=false;tool='move';notice='';refresh();
  }
  function moveBy(dx,dz){
    if(busy || !Number.isFinite(dx+dz))return;
    if(tool==='new'){
      draft={...draft,x:wrapCoord(draft.x+dx),z:wrapCoord(draft.z+dz)};
    }else if(tool==='move')delta={...delta,dx:delta.dx+dx,dz:delta.dz+dz};
    else return;
    notice='';refresh();
  }
  function turnBy(steps){
    if(busy || !Number.isFinite(steps))return;
    if(tool==='new')draft={...draft,yaw:snapTurn(draft.yaw+stepAngle*steps)};
    else if(tool==='move')delta={...delta,yaw:snapTurn(delta.yaw+stepAngle*steps)};
    else return;
    notice='';refresh();
  }
  function rootsForHeight(){
    if(tool==='new')return regional[kind]||quote?.parentId || ['posts','wall','roof'].includes(kind)?[]:[draft];
    const picked=world.structures.filter(s=>ids.includes(s.id));
    if(!picked.some(s=>regional[s.kind]))return getMoveRoots(world,ids).filter(s=>!ghosts.find(g=>g.id===s.id)?.parentId);
    const roots=new Set(picked.map(s=>{
      while(s.frame && s.parentId){
        const parent=world.structures.find(row=>row.id===s.parentId);
        if(!parent?.frame)break;
        s=parent;
      }
      return s;
    }));
    return [...roots].every(s=>regional[s.kind]?.part==='floor'&&!s.parentId&&!s.project)?[...roots]:[];
  }
  const heightInSteps=s=>s.floorLift!==undefined?s.floorLift/HEIGHT_STEP:(s.heightSteps??0);
  function canShiftHeight(roots,offset,n){
    if(!roots.length || Math.abs(offset+n)>MAX_HEIGHT_STEPS)return false;
    return roots.every(s=>{
      const steps=heightInSteps(s)+offset;
      if(isFloor(s.kind))return n>0?steps<MAX_HEIGHT_STEPS-1e-8:steps>1e-8;
      return steps+n>=0 && steps+n<=MAX_HEIGHT_STEPS;
    });
  }
  function shiftHeight(n){
    if(busy || !['new','move'].includes(tool))return;
    if(liftingFloor()){
      const lift=(draft.floorLift??0)+n*HEIGHT_STEP;
      draft={...draft,floorLift:Math.max(0,Math.min(MAX_FLOOR_LIFT,Number(lift.toFixed(10))))};
      liftError='';notice='';refresh();return;
    }
    const roots=rootsForHeight(),offset=tool==='move'?delta.heightSteps:0;
    if(!canShiftHeight(roots,offset,n))return;
    if(tool==='new')draft={...draft,heightSteps:draft.heightSteps+n};
    else delta={...delta,heightSteps:delta.heightSteps+n};
    notice='';refresh();
  }
  function refresh(){
    if(!opened||tool==='catalog')return;
    const options={state:game.state};
    let materialBill=null,needWood=0,needCoins=0,title='',status='',grounds='',angle=0,height='0 m',allow=false,unpriced=false;
    activeTree=null;quote=null;ghosts=[];
    if(tool==='new'){
      const pose=placement(),d=BUILD_MODULES[kind],site=surveySite(world,kind,pose,options);
      quote=site;
      const preflight=site.ok?constructionSite(world,kind,pose,options):site;
      needWood=d.wood+(site.foundationWood??0);needCoins=d.coins;
      allow=!frameError && !liftError && preflight.ok && onFoot(p);activeTree=site.treeId?timberTree(site.treeId):null;
      title=freeSize?'フリーサイズ':buildName(kind);
      status=preflight.reason || (onFoot(p)?'この位置に建てられます。':'地面に降りると着工できます。');
      if(site.parentId)grounds=kind==='camp'?'板床に寝床を敷きます。高さは板床に合わせます。':'板床に取り付けます。高さは板床で調整します。';
      else if(site.ok){
        grounds='高低差 '+site.relief.toFixed(2)+' m ／ うち基礎材 '+site.foundationWood+'本';
        if(kind==='stand')grounds+=' ／ '+marketLocation(site,world).footfall;
        if(kind==='camp')grounds+='。小屋に敷くには、枠を板床に重ねてください。';
      }else grounds='本体の費用です。土地が決まると基礎材を加えます。';
      if(regional[kind]){
        const def=regional[kind],bom=preflight.bom??(def.part==='package'?packageCost(def):def.bom);
        materialBill=bom;needWood=bom.wood??0;needCoins=bom.coins??0;
        const used=Object.values(preflight.used??{}).reduce((n,v)=>n+v,0);
        const notes=[];
        if(used)notes.push('手持ちの完成品を'+used+'点使います。');
        if(!preflight.bom)notes.push('材料は目安です。場所が決まると見積もりが出ます。');
        if(site.parentId)notes.push('下の部材につないで取り付けます。');
        grounds=notes.join(' ');
      }
      ghosts=[{...pose,y:terrainContactHeight(pose.x,pose.z)+pose.heightSteps*HEIGHT_STEP+(pose.floorLift??0),...site,kind,ok:allow}];
      if(draft.frame && d.part==='floor'){
        const base=ghosts[0],rise=base.stairRise;
        ghosts=frameRows(d,draft.frame).map((r,i)=>({...base,...point(base,r.x,r.z),yaw:heading(base.yaw+r.yaw),kind:r.kind,length:r.length,
          stairRise:i?undefined:rise,parentId:i?'preview-floor':base.parentId}));
        const dimensions=draft.storey+'階 ／ 間口 '+draft.frame.width+' m × 奥行 '+draft.frame.depth+' m ／ 階高 '+draft.frame.height+' m。';
        grounds=freeSize?REGIONAL[d.region].name+'・第'+d.rank+'段の部材 ／ '+dimensions:dimensions;
        if(freeSize && !diagrams.some(plan=>plan.id===kind))
          status='施工するには、景の建築指南で床の設計図を習ってください。';
        unpriced=!preflight.bom;
        if(frameError){grounds='最後に有効だった寸法を表示しています。';status=frameError;unpriced=true;}
      }
      if(liftError){status=liftError;unpriced=true;}
      angle=orderedAngle(ghosts[0].yaw);height=site.parentId?'板床と同じ':level(draft.floorLift??draft.heightSteps*HEIGHT_STEP)+' m';
    }else{
      const members=world.structures.filter(s=>ids.includes(s.id)),one=members[0];
      title=members.length===1?buildName(one.kind):members.length?members.length+'点を選択':'建物を選ぶ';
      if(tool==='select'){
        status=range?'画面をドラッグして、建物を囲んでください。':ids.length?'移動・回転か、撤去を選んでください。':!world.structures.length?'まだ建物がありません。「設計図一覧」から最初の一軒を選べます。':'画面の建物か、一覧から選んでください。';
      }else{
        const moving=tool==='move';
        quote=moving?surveyMoveGroup(world,ids,delta,options):surveyRemoveGroup(world,ids,options);
        ghosts=moving?(quote.structures??[]).map(s=>({...s,ok:quote.ok})):[];
        needWood=quote.woodDelta??0;needCoins=quote.coinsDelta??0;allow=quote.ok;
        if(!moving&&quote.bom)materialBill=quote.bom;
        const count=quote.structures?.length??members.length;
        unpriced=moving && !quote.ok && needWood===0;
        const included=[...new Set((quote.structures??[]).filter(s=>!ids.includes(s.id)).map(s=>buildName(s.kind)))];
        if(moving){
          grounds=included.length?'支え合う部材も一緒に移します（計'+count+'点）。':unpriced?'移せる場所で基礎材を見積もります。':'基礎材の増減分を精算します。';
        }else{
          grounds=included.length?included.join('・')+'も含めて、計'+count+'点を撤去します。':count+'点を撤去します。';
        }
        status=quote.reason || (moving?'この位置に移せます。':'対象と、戻ってくる木材・銭を確かめてください。');
        const heightRoots=rootsForHeight();
        const single=heightRoots.length?heightRoots:getMoveRoots(world,ids);
        const destination=single.length===1?ghosts.find(g=>g.id===single[0].id):null;
        angle=orderedAngle(destination?.yaw??((single.length===1?single[0].yaw:0)+delta.yaw));
        const offset=single.length===1?heightInSteps(single[0])+delta.heightSteps:delta.heightSteps;
        const groundFloor=single.length===1&&isFloor(single[0].kind)&&!single[0].parentId;
        height=destination?.parentId?'板床と同じ':groundFloor?level(Math.max(0,Math.min(MAX_FLOOR_LIFT,offset*HEIGHT_STEP)))+' m':
          (single.length>1 && offset>=0?(offset>0?'+':'±'):'')+level(offset*HEIGHT_STEP)+' m';
      }
    }
    const roots=['new','move'].includes(tool)?rootsForHeight():[],offset=tool==='move'?delta.heightSteps:0;
    const bill=materialBill??{wood:needWood,coins:needCoins};
    const materials=Object.entries(bill).filter(([,n])=>!materialBill||n).map(([id,n])=>({id,need:Math.abs(n),have:available(world,id)}));
    controls.setEnabled(tool==='new'&&regional[kind]?.part==='floor');
    const floorLift=liftingFloor();
    liftLabel.hidden=!floorLift;
    liftField.disabled=busy;
    if(floorLift && liftField!==document.activeElement && !liftError)liftField.value=draft.floorLift??0;
    liftField.setAttribute('aria-invalid',String(Boolean(liftError)));
    levelSelect.hidden=!(tool==='new' && regional[kind] && ['wall','fitting','post','beam','roof','bath','kitchen','bed','ornament','work','furniture','cover','pillow','linen'].includes(regional[kind].part)&&world.structures.some(s=>s.frame&&s.storey>1));
    panel.update({tool,kind,hideRoof,ids,structures:world.structures,materials,needWood,title,
      status:notice||status,grounds,unpriced,allowed:allow,grid,range,angle,height,busy,blockingTree:activeTree,
      canLower:floorLift?(draft.floorLift??0)>0:canShiftHeight(roots,offset,-1),
      canRaise:floorLift?(draft.floorLift??0)<MAX_FLOOR_LIFT:canShiftHeight(roots,offset,1)});
    const bath=tool==='select'&&ids.length===1?world.structures.find(s=>s.id===ids[0]):null;
    bathDesignPanel(panel.shell,bath,layout=>{
      const result=refitBath(world,p,bath.id,layout);
      notice=result.message??result.reason;if(result.ok)save();refresh();
    });
    viewport.update({ghosts,hiddenIds:hideRoof?world.structures.filter(s=>s.kind==='roof'||regional[s.kind]?.part==='roof').map(s=>s.id):[],selectedIds:tool==='remove' && quote?.structures?quote.structures.map(s=>s.id):ids,range,grid});
  }
  function suspend(){
    center=ghosts[0]??center;viewYaw=viewport.bearing();detach();
  }
  function confirm(){
    if(busy || !quote?.ok || (tool==='new' && (frameError||liftError)))return;
    if(tool==='new'){
      const pose=placement();
      const site=constructionSite(world,kind,pose,{state:game.state});
      if(!site.ok || !onFoot(p)){refresh();return;}
      busy=true;notice='普請の支度をしています。';refresh();
      const key=epoch;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(!opened || epoch!==key || !dialog.open)return;
        const where={...pose,entryBay:site.entryBay,floorEntryBay:site.floorEntryBay},which=kind;
        suspend();
        const display=regional[which]?workSample(regional[which],site):{...site,kind:which,structures:world.structures};
        construct(display,exit=>{
          const result=regional[which] ? finishConstruction(world,which,where,game.state,
            {x:p.x,y:p.y,z:p.z,heading:p.heading}) : finishConstruction(world,which,where,game.state,exit);
          if(result.ok)save();
          return result;
        },result=>{
          notice=result.message||result.reason;
          if(result.ok){
            tool='select';center=result.structure;
            ids=which==='hut'?world.structures.filter(s=>s.id===center.id || s.parentId===center.id).map(s=>s.id):[center.id];
          }
          mount();
        });
      }));
      return;
    }
    const result=tool==='move'?moveStructureGroup(world,ids,delta,{state:game.state}):removeStructureGroup(world,ids,{state:game.state});
    notice=result.message||result.reason;
    if(result.ok){save();if(tool==='remove')ids=[];tool='select';delta=neutral();}
    refresh();
  }
  function action(name,value){
    if(!opened || busy && name!=='close')return;
    if(name==='new'){
      detach();tool='catalog';diagrams=knownBlueprints(world,game.state.holdingsRegion ?? game.state.regionId);panel.catalog.setPlans(diagrams,true);mount();return;
    }
    if(name==='book'){detach();openBook();return;}
    if(name==='kind'||name==='free-size'){
      const from=tool;
      if(name==='kind' && !diagrams.some(d=>d.id===value))return;
      freeSize=name==='free-size';
      if(freeSize){
        const here=game.state.holdingsRegion ?? game.state.regionId;
        const floors=diagrams.filter(d=>d.part==='floor' && !d.fromStock);
        const floor=floors.find(d=>d.region===here)??floors[0];
        value=floor?.id??'p5.river.r1.floor';
      }
      if(from==='catalog')detach();
      tool='new';ids=[];range=false;kind=value;
      if(from!=='new')draft=initialPose();
      controls.reset();frameError='';liftError='';targetLevel.value=1;
      draft={...draft,frame:freeSize?{...frameDefaults}:undefined,storey:1,floorLift:undefined};
      if(freeSize)controls.start();
      if(regional[kind]||['floor','posts','roof','wall'].includes(kind))draft.heightSteps=0;
      notice='';
      if(from==='catalog'){center={...draft,y:terrainContactHeight(draft.x,draft.z)};mount();}
      else refresh();
      return;
    }
    if(name==='manage'){
      if(tool==='catalog'){detach();tool='select';ids=[];range=false;notice='';mount();}
      else{range=false;select(ids);}
      return;
    }
    if(name==='pick'){
      const target=world.structures.find(s=>s.id===value);if(!target)return;
      select([value]);center=target;viewport.focus(target);return;
    }
    if(name==='close'){detach();dialog.close();return;}
    if(name==='materials'){detach();openMaterials();return;}
    if(name==='move'){startMove();return;}
    if(name==='remove' && ids.length){tool='remove';range=false;notice='';refresh();return;}
    if(name==='cancel'){tool='select';range=false;delta=neutral();notice='';refresh();return;}
    if(name==='confirm'){confirm();return;}
    if(name==='roof'){hideRoof=!hideRoof;refresh();return;}
    if(name==='grid'){grid=!grid;refresh();return;}
    if(name==='range'){range=!range;notice='';refresh();return;}
    if(name==='lower'||name==='raise'){shiftHeight(name==='raise'?1:-1);return;}
    if(name==='turn-left'||name==='turn-right'){turnBy(name==='turn-right'?1:-1);return;}
    if(name==='mark-tree' && activeTree){
      const tree=activeTree;
      detach();guideTree(tree);
    }
  }
  function keydown(e){
    if(!opened || e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('select,input,textarea'))return;
    const key=e.key;
    if(tool==='catalog'){
      if(key==='Escape'){e.preventDefault();e.stopPropagation();action('book');}
      return;
    }
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','q','Q','e','E','Escape','Delete'].includes(key))return;
    e.preventDefault();e.stopPropagation();
    if(busy)return;
    if(key==='Escape'){if(panel.hideHelp())return;action(['move','remove'].includes(tool)?'cancel':tool==='new'?'new':'close');return;}
    if(key==='Delete'){if(tool==='select')action('remove');return;}
    if(tool==='select' && ids.length)startMove();
    if(key.toLowerCase()==='q'||key.toLowerCase()==='e'){turnBy(key.toLowerCase()==='e'?1:-1);return;}
    if(e.shiftKey&&(key==='ArrowUp'||key==='ArrowDown')){shiftHeight(key==='ArrowUp'?1:-1);return;}
    const stride=tool==='new'&&draft.frame?.25:.5;
    const a=viewport.bearing(),side=key==='ArrowRight'?stride:key==='ArrowLeft'?-stride:0,forward=key==='ArrowUp'?stride:key==='ArrowDown'?-stride:0;
    moveBy(side*Math.cos(a)-forward*Math.sin(a),-side*Math.sin(a)-forward*Math.cos(a));
  }
  panel.shell.addEventListener('keydown',keydown);
  function workSample(def,site){
    return {...site,yaw:site.yaw??0,terrain:site.terrain??'plain',kind:def.id,regionalName:def.name,
      foundationWood:site.foundationWood??0,structures:world.structures};
  }
  function performMaking(def,site,commit,done){
    const sample=workSample(def,{...site,making:true,y:terrainContactHeight(site.x,site.z)});
    construct(sample,commit,done);
  }
  return {open,performMaking,close:detach,resize:()=>{if(opened&&tool!=='catalog')viewport?.resize();},get active(){return opened;}};
}
