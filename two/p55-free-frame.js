// Metres in the local coordinate system of one independently buildable bay.
export const frameDefaults=Object.freeze({width:6,depth:5,height:3,eave:.5,rise:1,projection:0,roof:'full'});
const ranges={width:[3,12,.5],depth:[3,12,.5],height:[2.5,4,.25],eave:[.25,2,.25],rise:[.5,3,.25],projection:[0,2,.25]};
export function validFrame(f){
  return !!f && Object.keys(f).length===7 && ['full','open','skirt'].includes(f.roof) &&
    Object.entries(ranges).every(([k,[min,max,step]])=>Number.isFinite(f[k]) && f[k]>=min && f[k]<=max && Number.isInteger((f[k]-min)/step));
}
export function frameEdges(f){
  return [[0,-f.depth/2,Math.PI,f.width],[0,f.depth/2,0,f.width],
    [-f.width/2,0,-Math.PI/2,f.depth],[f.width/2,0,Math.PI/2,f.depth]];
}
export function frameRows(d,f){
  const rows=[{kind:d.id,x:0,z:0,yaw:0}];
  const post=(u,v)=>1+(u>0?2:0)+(v>0?1:0);
  for(const x of [-f.width/2,f.width/2])for(const z of [-f.depth/2,f.depth/2])
    rows.push({kind:d.prefix+'post',x,z,yaw:0,floor:0});
  for(const [x,z,yaw,length] of frameEdges(f)){
    const support=x===0?[post(-1,z),post(1,z)]:[post(x,-1),post(x,1)];
    rows.push({kind:d.prefix+'beam',x,z,yaw,length,floor:0,support});
  }
  if(f.roof!=='open')rows.push({kind:d.prefix+'roof',x:0,z:0,yaw:0,floor:0,support:[5,6,7,8]});
  return rows;
}
export function framedBill(d,f,upper=false,length=0){
  let ratio=1;
  if(d.part==='floor')ratio=f.width*f.depth/(3.2*2.8)+(upper?f.height*.32:0);
  if(d.part==='post')ratio=f.height/2.5;
  if(['wall','fitting','beam'].includes(d.part))ratio=(length||f.width)/3.2*(d.part==='beam'?1:f.height/2.5);
  if(d.part==='roof'){
    const area=(f.width+2*f.eave)*(f.depth+2*f.eave+f.projection);
    ratio=(area-(f.roof==='skirt'?f.width*f.depth:0))/12.2;
  }
  return Object.fromEntries(Object.entries(d.bom).map(([id,n])=>[id,Math.max(1,Math.ceil(n*ratio-1e-9))]));
}
export function frameStairs(f,lowerHeight,bearing=f){
  // Both landings open sideways onto their own deck. Flights alternate sides
  // to keep the headroom of consecutive climbs independent.
  const width=1.32,x=bearing.width/2+width/2,count=Math.ceil(lowerHeight/.165);
  const length=Math.max(bearing.depth+2.65,count*.29+1.4),run=(length-1.4)/count,rows=[];
  const tread=(z,d,top)=>({x,z,w:width,d,top,bottom:top-.083,type:'floor'});
  rows.push(tread(-length/2+.35,.7,.18-lowerHeight));
  for(let i=1;i<=count;i++)rows.push(tread(-length/2+.7+(i-.5)*run,run,.18-lowerHeight+i*lowerHeight/count));
  rows.push(tread(length/2-.35,.7,.18));
  return rows;
}
export function frameStairParts(f,lowerHeight,storey,bearing=f){
  const treads=frameStairs(f,lowerHeight,bearing),side=storey%2===0?1:-1;
  const rows=treads.map(t=>({...t,x:t.x*side}));
  for(const end of [-1,1]){
    const landing=end>0?treads.at(-1):treads[0],deck=end>0?f:bearing;
    const over=Math.max(0,Math.abs(landing.z)-deck.depth/2+.65);
    if(over>0)rows.push({x:side*(deck.width/2-.68),z:end*(deck.depth/2+over/2),w:1.36,d:over,top:landing.top,bottom:landing.bottom,type:'floor'});
    const span=(bearing.width-deck.width)/2;
    if(span>0)rows.push({x:side*(deck.width/2+span/2),z:landing.z,w:span,d:landing.d,top:landing.top,bottom:landing.bottom,type:'floor'});
  }
  return rows;
}
export function frameBounds(d,s){
  const f=s.frame;
  if(!f)return d;
  if(d.part==='floor')return {width:f.width,depth:f.depth};
  if(d.part==='roof')return {width:f.width+f.eave*2,depth:f.depth+f.eave*2+f.projection};
  if(d.part==='beam'||d.part==='wall'||d.part==='fitting')return {width:s.length??d.width,depth:d.depth};
  return d;
}
export function stairTimbers(f,rise,storey,bearing=f){
  const t=frameStairs(f,rise,bearing),side=storey%2===0?1:-1,low=t[0],high=t.at(-1);
  const x=low.x*side,rows=[];
  const beam=(a,b,w,h,rail=false)=>rows.push({a,b,w,h,rail});
  for(const off of [-.5,.5]){
    const u=x+off;
    beam([u,low.top-.16,low.z+.21],[u,high.top-.16,high.z-.21],.105,.17);
    for(const end of [low,high])beam([u,end.top-.16,end.z-.34],[u,end.top-.16,end.z+.34],.11,.15);
  }
  const u=x+side*.603,posts=[low,...t.slice(2,-2).filter((_,i)=>i%5===0),high];
  for(const p of posts)beam([u,p.top-.10,p.z],[u,p.top+.78,p.z],.075,.075,true);
  for(let k=1;k<posts.length;k++){
    const a=posts[k-1],b=posts[k];
    for(const h of [.38,.79])beam([u,a.top+h,a.z],[u,b.top+h,b.z],.082,.072,true);
  }
  return rows;
}

export function frameGeometryKey(part,s){
  const f=s.frame;if(!f)return '';
  if(part==='roof')return [f.width,f.depth,f.height,f.roof,f.rise,f.eave,f.projection,f.roof==='skirt'?s.storey%2:''].join(',');
  if(part==='floor')return [f.width,f.depth,s.stairRise??0,s.stairRise?s.storey%2:'',s.bearing?.width??'',s.bearing?.depth??''].join(',');
  return String(f.height);
}
