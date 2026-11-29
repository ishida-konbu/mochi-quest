import {validFrame,frameEdges,frameBounds,frameStairParts} from './p55-free-frame.js';
import {REGIONAL_MODULES as defs, movableGoods} from './p5-build-catalog.js';
import {bathApron} from './p5-bath-profile.js';
import {roofSockets} from './p5-build-ornaments.js';
import {entryFlight,outsideTreads,regionalFloorFlight,regionalFloorFlights,regionalFloorFoundationWood} from './homestead-foundation.js';
import {MAX_FLOOR_LIFT} from './living-build-state.js';
import {packageFootprint,packageConflict} from './p5-package-fit.js';

export const fail=reason=>({ok:false,reason});
export function point(p,x,z){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  return {x:p.x+x*c+z*s,z:p.z-x*s+z*c};
}
export const heading=a=>Math.atan2(Math.sin(a),Math.cos(a));
const partOf=s=>defs[s.kind]?.part??s.kind;
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function relative(p,q){
  const dx=q.x-p.x,dz=q.z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  return [dx*c-dz*s,dx*s+dz*c];
}
export function touches(p,w,d,q,v,h,pad=.04){
  const [x,z]=relative(p,q), [u,t]=relative(q,p);
  const c=Math.abs(Math.cos(q.yaw-p.yaw)),s=Math.abs(Math.sin(q.yaw-p.yaw));
  return Math.abs(x)<(w+c*v+s*h)/2+pad && Math.abs(z)<(d+c*h+s*v)/2+pad &&
    Math.abs(u)<(v+c*w+s*d)/2+pad && Math.abs(t)<(h+c*d+s*w)/2+pad;
}
const smallGoods=['work','furniture','bed','ornament'];
const fabrics=['pillow','cover','linen'];
export function anchors(world,def,pose){
  const part=def.part,records=world.structures;
  const bases=records.filter(s=>partOf(s)==='floor' && dist(pose,s)<(s.frame?Math.hypot(s.frame.width,s.frame.depth)/2+1:3.2) && (!pose.storey || (s.storey??1)===pose.storey));
  const options=[];
  function offer(parent,u,v,y,yaw=0,support=[],length){
    const p={...point(parent,u,v),yaw:heading(parent.yaw+yaw),y:parent.y+y,parentId:parent.id,
      support,regionId:parent.regionId,campId:parent.campId,terrain:parent.terrain,relief:0,foundationWood:0,...(length?{length}:{})};
    if(records.some(s=>partOf(s)===part && dist(s,p)<.2 && Math.abs(s.y-p.y)<.12))return;
    options.push(p);
  }
  if(def.mount==='ridge'||def.mount==='eave'){
    for(const roof of records.filter(s=>partOf(s)==='roof'&&defs[s.kind]&&dist(s,pose)<(s.frame?Math.hypot(s.frame.width,s.frame.depth)/2+s.frame.eave+s.frame.projection+.4:2.65) && (!pose.storey || (s.storey??1)===pose.storey))){
      for(const p of roofSockets(defs[roof.kind],roof.bay,def.mount,undefined,roof))offer(roof,p.x,p.z,p.dy,p.yaw,[roof.id]);
    }
    return options.sort((a,b)=>dist(a,pose)-dist(b,pose))[0];
  }
  if(def.mount==='garden')return null;
  if(fabrics.includes(part)){
    for(const bed of records.filter(s=>partOf(s)==='bed'&&dist(pose,s)<1.7 && (!pose.storey||(records.find(f=>f.id===s.parentId)?.storey??1)===pose.storey)))offer(bed,0,0,0);
  }
  for(const floor of bases){
    if(floor.frame){
      const f=floor.frame;
      const near=(u,v,type)=>records.find(s=>s.parentId===floor.id && partOf(s)===type && dist(s,point(floor,u,v))<.12);
      const framed=(u,v,y=0,yaw=0,support=[],length)=>{
        const n=options.length;offer(floor,u,v,y,yaw,support,length);
        if(options.length>n)Object.assign(options.at(-1),{frame:f,storey:floor.storey});
      };
      if(part==='post')for(const u of [-1,1])for(const v of [-1,1])framed(u*f.width/2,v*f.depth/2);
      for(const [u,v,yaw,length] of frameEdges(f)){
        if(part==='beam'){
          const ends=u===0?[near(-f.width/2,v,'post'),near(f.width/2,v,'post')]:[near(u,-f.depth/2,'post'),near(u,f.depth/2,'post')];
          if(ends.every(Boolean))framed(u,v,0,yaw,ends.map(s=>s.id),length);
        }
        if(part==='wall'||part==='fitting'){
          const host=near(u,v,part==='wall'?'beam':'wall');
          if(host)framed(u,v,0,yaw,[host.id],length);
        }
      }
      if(part==='roof' && f.roof!=='open' && !(f.roof==='full'&&records.some(s=>s.parentId===floor.id&&partOf(s)==='floor'))){
        const beams=frameEdges(f).map(([u,v])=>near(u,v,'beam'));
        if(beams.every(Boolean))framed(0,0,0,0,beams.map(s=>s.id));
      }
      if([...smallGoods,'bath','kitchen'].includes(part)){
        const [u,v]=relative(floor,pose),angle=pose.yaw-floor.yaw;
        const apron=bathApron(def),back=-def.depth/2,front=Math.max(def.depth/2,apron?.outer??0);
        // The cooking rig projects to the right of its mochi mat at every rank.
        const right=part==='kitchen'?Math.max(def.width/2,4.28):def.width/2;
        const corners=[-def.width/2,right].flatMap(x=>[back,front].map(z=>point({x:u,z:v,yaw:angle},x,z)));
        if(corners.every(k=>Math.abs(k.x)<=f.width/2-.22 && Math.abs(k.z)<=f.depth/2-.22))offer(floor,u,v,.18,angle);
      }
      continue;
    }
    const posts=records.filter(s=>partOf(s)==='post'&&dist(s,floor)<2.3);
    const near=(u,v,type)=>records.find(s=>partOf(s)===type&&dist(s,point(floor,u,v))<.18 && Math.abs(s.y-floor.y)<.3);
    if(part==='post')for(const u of [-1.6,1.6])for(const v of [-1.4,1.4])offer(floor,u,v,0);
    if(part==='roof'){
      const edges=[[0,-1.4],[0,1.4],[-1.6,0],[1.6,0]].map(([u,v])=>near(u,v,'beam'));
      if(edges.every(Boolean))offer(floor,0,0,0,0,edges.map(s=>s.id));
    }
    for(const [u,v,yaw,length] of [[0,-1.4,Math.PI,3.2],[0,1.4,0,3.2],[-1.6,0,-Math.PI/2,2.8],[1.6,0,Math.PI/2,2.8]]){
      if(part==='beam'){
        const ends=posts.filter(p=>Math.abs(dist(p,point(floor,u,v))-length/2)<.15);
        if(ends.length===2)offer(floor,u,v,0,yaw,ends.map(s=>s.id),length);
      }
      if(part==='wall'||part==='fitting'){
        const host=near(u,v,part==='wall'?'beam':'wall');
        if(host)offer(floor,u,v,0,yaw,[host.id],length);
      }
    }
    if(smallGoods.includes(part)){
      const [u,v]=relative(floor,pose),swapped=Math.abs(Math.sin(floor.yaw-pose.yaw))>.7;
      const w=swapped?def.depth:def.width,d=swapped?def.width:def.depth;
      if(Math.abs(u)+w/2<=1.61 && Math.abs(v)+d/2<=1.41)offer(floor,u,v,.18,pose.yaw-floor.yaw);
    }
  }
  return options.sort((a,b)=>dist(a,pose)-dist(b,pose))[0];
}
export function bathApronAt(def,p){
  const strip=bathApron(def);
  return strip?{...point(p,strip.x,strip.z),yaw:p.yaw,w:strip.w,d:strip.d}:null;
}
function blocked(world,def,p,modules,exceptions=new Set()){
  const apron=bathApronAt(def,p);
  return world.structures.find(s=>{
    if(exceptions.has(s.id))return false;
    const base=modules[s.kind],other=base?{...base,...frameBounds(base,s)}:null,a=def.part,b=partOf(s);
    if(p.parentId && s.parentId===p.parentId && !['bath','kitchen',...smallGoods].includes(b))return false;
    if(p.parentId && s.parentId!==p.parentId && Number.isFinite(p.y) && (s.y>p.y+2.35 || s.y+2.35<p.y))return false;
    if(!other)return true;
    const adjacent=bathApronAt(other,s);
    if(apron&&touches(apron,apron.w,apron.d,s,other.width,other.depth) ||
      adjacent&&touches(p,def.width,def.depth,adjacent,adjacent.w,adjacent.d) ||
      apron&&adjacent&&touches(apron,apron.w,apron.d,adjacent,adjacent.w,adjacent.d))return true;
    const flight=defs[s.kind]?regionalFloorFlight(s):entryFlight(s.kind,s);
    if(!s.parentId && outsideTreads(s,flight).some(t=>touches(p,def.width,def.depth,t,t.w,t.d,.12)))return true;
    if(a==='floor' && b==='floor')return touches(p,def.width,def.depth,s,other.width,other.depth,-.045);

    if(!p.parentId && s.parentId)return false;
    return touches(p,def.width,def.depth,s,other.width,other.depth,defs[s.kind] ? .08 : .12);
  });
}
export function measureRegional(world,def,pose,options,groundSurvey,modules){
  if(!pose || ![pose.x,pose.z,pose.yaw??0].every(Number.isFinite))return fail('地面を選んでください。');
  const p={x:pose.x,z:pose.z,yaw:heading(pose.yaw??0),...(pose.storey?{storey:pose.storey}:{})};
  if(pose.frame && (!validFrame(pose.frame)||def.part!=='floor' || !Number.isInteger(pose.storey)||pose.storey<1||pose.storey>5))return fail('柱間と階数を選び直してください。');
  if(pose.frame){p.frame={...pose.frame};}
  if(pose.heightSteps)return fail('地域部材は測量した基礎か継ぎ手の高さに合わせます。');
  const lift=pose.floorLift??0;
  if(!Number.isFinite(lift) || lift<0 || lift>MAX_FLOOR_LIFT)
    return fail('床の高さは地面から0〜2.4 mで入力してください。');
  if(lift){
    if(def.part!=='floor' || (p.storey??1)!==1)return fail('高さを指定できるのは地面に据える床だけです。');
    p.floorLift=lift;
  }
  const camp=world.structures.filter(s=>s.kind==='camp' && dist(s,p)<=24).sort((a,b)=>dist(a,p)-dist(b,p))[0];
  if(!camp)return fail('野営地を設け、その周り24 m以内の土地を選んでください。');
  const {part}=def;
  if(p.frame && p.storey>1){
    const below=world.structures.filter(s=>partOf(s)==='floor'&&s.frame&&s.storey===p.storey-1 && dist(s,p)<=2.5 && s.campId===camp.id).sort((a,b)=>dist(a,p)-dist(b,p))[0];
    if(!below)return fail('一つ下の階の自由間取りに枠を重ねてください。');
    if(p.frame.width>below.frame.width || p.frame.depth>below.frame.depth)return fail('上階の間口・奥行は下階の梁が支えられる広さまでです。');
    if(world.structures.some(s=>s.parentId===below.id && (partOf(s)==='floor' || partOf(s)==='roof' && below.frame.roof==='full')))return fail('上階を載せるには、下階の屋根を外してください。');
    const beams=world.structures.filter(s=>s.parentId===below.id && partOf(s)==='beam');
    if(beams.length!==4)return fail('下階の四方の梁をそろえてください。');
    const stairs=frameStairParts(p.frame,below.frame.height,p.storey,below.frame);
    const center={...p,x:below.x,z:below.z,yaw:below.yaw};
    const survey=groundSurvey(world,def.id,center,options.state,false);
    if(!survey.ok)return survey;
    const y=below.y+below.frame.height;
    for(const t of stairs){
      const q={...point(center,t.x,t.z),yaw:center.yaw};
      if(world.structures.some(s=>s.id!==below.id && s.parentId!==below.id && !s.frame && s.y<y+t.top+1.75 && s.y+1.8>y+t.bottom && touches(q,t.w,t.d,s,modules[s.kind].width,modules[s.kind].depth,0)))return fail('階段の踊り場を空けてください。');
    }
    return {ok:true,...center,y,regionId:below.regionId,campId:below.campId,terrain:below.terrain,parentId:below.id,
      support:beams.map(s=>s.id),bearing:{width:below.frame.width,depth:below.frame.depth},stairRise:below.frame.height,relief:0,foundationWood:0};
  }
  if(part==='bath'||part==='kitchen'){
    const anchor=anchors(world,def,p);
    if(anchor){
      const host=world.structures.find(s=>s.id===anchor.parentId);
      const except=new Set([host.id,...world.structures.filter(s=>s.frame && s.y<anchor.y-.01 && s.parentId!==host.id).map(s=>s.id)]);
      if(blocked(world,def,anchor,modules,except))return fail('設備の使い口と通路を空けてください。');
      return {ok:true,...anchor};
    }
    if(p.storey>1)return fail('指定した階の床に、設備と通路が収まる位置を選んでください。');
  }
  if(!['package','bath','kitchen','floor','step','rail','basin'].includes(part)){
    const anchor=anchors(world,def,p);
    if(anchor){
      const except=new Set([anchor.parentId,...anchor.support]);
      const host=world.structures.find(s=>s.id===anchor.parentId);
      if(host?.frame)for(const s of world.structures)if(s.frame && s.y<anchor.y-.01&&s.parentId!==host.id)except.add(s.id);
      if(!def.mount && smallGoods.includes(part)&&blocked(world,def,anchor,modules,except))return fail('家具の前と横に通れる場所を空けてください。');
      return {ok:true,...anchor};
    }
    if(p.storey>1)return fail('指定した階の空いている床か継ぎ手を選んでください。');
    if(def.mount==='ridge'||def.mount==='eave')return fail('瓦屋根の'+(def.mount==='ridge'?'棟の端':'軒先')+'に取り付けてください。');
    if(!movableGoods.includes(part)||fabrics.includes(part))
      return fail(({post:'板床の角',beam:'隣り合う二本の柱',roof:'四辺の梁',wall:'柱に渡した梁',fitting:'壁の戸口',linen:'寝台',pillow:'寝台',cover:'寝台'})[part]+'の空いた継ぎ手を選んでください。');
  }
  const matching=def.stage?world.structures.find(s=>s.estate && s.campId===camp.id):null;
  if(matching)Object.assign(p,matching.estate);
  if(part==='package'){
    if(matching && world.structures.some(s=>s.campId===camp.id && s.estate && s.stage===def.stage))
      return fail('この工区はすでに施工されています。');
    const footprint=packageFootprint(def,p);
    const grounds=def.stage?packageFootprint(defs[def.prefix+'package'],p):footprint;
    const site=groundSurvey(world,def.id,p,options.state,false,grounds);
    if(!site.ok)return site;
    const estate=def.region==='kyo'&&def.rank===5;
    if(estate && site.regionId!=='kyo')return fail('寝殿造は花の京の郊外に広い庭を取ります。');
    const samePlot=new Set(matching?world.structures.filter(s=>s.estate && s.campId===camp.id).map(s=>s.id):[]);
    const issue=packageConflict(world,site,footprint,options.state?.player,samePlot);
    if(issue)return fail(issue);
    if(site.relief>(estate?1.5:1.05))return fail('高低差が大きく踏み段が届きません。なだらかな場所を選んでください。');
    return {...site,campId:camp.id,foundationWood:Math.ceil(Math.max(0,site.relief-.12)*footprint.floors*4/2.4),support:[]};
  }
  const site=groundSurvey(world,def.id,p,options.state,false);
  if(!site.ok)return site;
  if(blocked(world,{...def,...frameBounds(def,p)},p,modules))return fail('別の設備に重なります。通れる余白を空けてください。');
  if(options.state?.player && touches(p,frameBounds(def,p).width,frameBounds(def,p).depth,{...options.state.player,yaw:0},.6,.6))return fail('敷地の外へ出てから着工してください。');
  if(part==='floor' && (p.floorLift || site.relief>.85)){
    const flights=regionalFloorFlights(site).filter(f=>pose.floorEntryBay===undefined || f.bay===pose.floorEntryBay);
    const flight=flights.find(f=>f.treads.every(t=>{
      const q={...point(site,t.x,t.z),yaw:site.yaw};
      const player=options.state?.player;
      return !(player && touches(q,t.w,t.d,{...player,yaw:0},.6,.6)) &&
        !blocked(world,{part:'floor',width:t.w,depth:t.d},q,modules) &&
        options.clearRaisedTread(world,site,t,options.state);
    }));
    if(!flight)return fail(flights.length?'踏み段を掛ける場所を空けるか、枠の向きを変えてください。':'踏み段が地面に届く場所へ枠を動かすか、床の高さを調整してください。');
    return {...site,campId:camp.id,floorEntryBay:flight.bay,foundationWood:regionalFloorFoundationWood(site,flight),support:[]};
  }
  const maxRelief=part==='floor'?.85:.38;
  if(site.relief>maxRelief)return fail('高低差が大きく踏み段が届きません。なだらかな場所を選んでください。');
  return {...site,campId:camp.id,foundationWood:Math.ceil(Math.max(0,site.relief-.12)*4/2.4),support:[]};
}
