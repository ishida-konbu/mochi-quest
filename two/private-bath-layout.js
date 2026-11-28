// Design dimensions use half-metre units over the already surveyed installation.
export const bathMaterials={hinoki:'檜',rock:'川石・割石',pottery:'施釉陶器',shell:'大栄螺',iron:'鋳鉄'};
export const bathSupplies={kiln:'風呂釜',spring:'源泉掛け流し'};
export const bathCorners={square:'直角',round:'角丸',cut:'斜め角'};
export function bathLimits(def){
  // Keep the rear screen and the dry service aisle outside the editable basin.
  const legacyRadius=Math.min(def.depth*.455,1.23+def.rank*.13);
  const centreZ=def.rank===1?.016:-Math.min(def.depth*.019,.16);
  const reservedFront=Math.max(def.depth/2,centreZ+legacyRadius+1.5);
  return {width:Math.max(4,Math.floor((def.width-(def.rank>=3?1.65:.55))*2)),
    depth:Math.max(4,Math.floor(Math.min((def.depth-.45)*2,4*(reservedFront-1.5-centreZ))))};
}
export function regionalBathLayout(def){
  const {region,rank,name}=def,limit=bathLimits(def);
  const material=region==='ryugu'&&rank>=3?'shell':/五右衛門|鉄釜/.test(name)?'iron':
    region==='sakai'&&rank>=3?'pottery':/石組|岩縁|石囲|露天/.test(name)&&!['kyo','shrine'].includes(region)?'rock':'hinoki';
  const shape=rank<3||['iron','pottery','shell'].includes(material)?'oval':'edges';
  const corner=material==='rock'?'cut':region==='kyo'?'square':'round';
  return {material,shape,width:Math.min(limit.width,4+rank),depth:Math.min(limit.depth,4+Math.floor(rank/2)),
    corners:[corner,corner,corner,corner],supply:['spring','peach','ryugu'].includes(region)?'spring':'kiln'};
}
export function validBathLayout(d,p){
  if(!p||!d||d.part!=='bath'||typeof p!=='object')return false;
  const lim=bathLimits(d);
  return Object.hasOwn(bathMaterials,p.material)&&Object.hasOwn(bathSupplies,p.supply)&&['oval','edges'].includes(p.shape)&&
    ['width','depth'].every(k=>Number.isInteger(p[k])&&p[k]>=4&&p[k]<=lim[k])&&
    Array.isArray(p.corners)&&p.corners.length===4&&p.corners.every(v=>Object.hasOwn(bathCorners,v));
}
export function bathLayoutKey(p){
  return p?[p.material,p.supply,p.shape,p.width,p.depth,...p.corners].join(':'):'legacy';
}
// Clockwise in plan view from the front right, emitting real straight sides between corners.
export function bathOutline(rx,rz,p,n=48){
  if(!p||p.shape==='oval')return Array.from({length:n},(_,i)=>[rx*Math.sin(i*Math.PI*2/n),rz*Math.cos(i*Math.PI*2/n)]);
  const points=[],r=Math.min(rx,rz)*.42;
  for(let i=0;i<4;i++){
    const sx=i<2?1:-1,sz=i===0||i===3?1:-1,c=p.corners[i];
    if(c==='square'){points.push([sx*rx,sz*rz]);continue;}
    const steps=c==='cut'?1:6;
    for(let j=0;j<=steps;j++){
      const a=(i+j/steps)*Math.PI/2;
      points.push([sx*(rx-r)+r*Math.sin(a),sz*(rz-r)+r*Math.cos(a)]);
    }
  }
  return points;
}
export function bathContains(b,u,v,scale=1){
  u/=scale;v/=scale;
  if(Math.abs(u)>b.rx||Math.abs(v)>b.rz)return false;
  if(!b.layout||b.layout.shape==='oval')return (u/b.rx)**2+(v/b.rz)**2<1;
  return b.outline.every(([x,z],i,poly)=>{
    const [a,c]=poly[(i+1)%poly.length];
    return (a-x)*(v-z)-(c-z)*(u-x)<=0;
  });
}
