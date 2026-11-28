// Bed-local metres. A new textile takes the dimensions of the bed it is
// tied to, including a cot already present in an older journey.
const widths=[1.54,1.72,1.98,2.22,2.48],depths=[2.34,2.38,2.43,2.50,2.56];
const fabric=new Set(['bed','linen','pillow','cover']);
const beds=new Map(),indices=new WeakMap();
export function bedEnvelope(rank){
  return {width:widths[rank-1],depth:depths[rank-1]};
}
export function regionalMattress(rank,offset=0,width=widths[rank-1]){
  const key=rank+'/'+offset+'/'+width;
  if(!beds.has(key)){
    const depth=depths[rank-1],sx=width/1.54,sz=depth/2.34;
    beds.set(key,Object.freeze({width,depth,sx,sz,offset,x:-.06*sx+offset,
      head:-1.09*sz,foot:1.25*sz,pillowZ:-.87*sz,pillowWidth:1.08*sx,regional:true}));
  }
  return beds.get(key);
}
export function fittedBedRecord(s,records,defs){
  const def=defs[s.kind];
  if(!def||!fabric.has(def.part))return s;
  let index=indices.get(records);
  if(!index){
    index={byId:new Map(records.map(r=>[r.id,r])),fits:new WeakMap()};
    indices.set(records,index);
  }
  if(index.fits.has(s))return index.fits.get(s);
  const bed=def.part==='bed'?s:index.byId.get(s.parentId),floor=bed&&index.byId.get(bed.parentId);
  const rank=defs[bed?.kind]?.rank??def.rank;
  let m=regionalMattress(rank);
  let offset=0;
  if(floor && defs[floor.kind]?.part==='floor'){
    // Carry a widened bed towards the centre when its old headboard was
    // assembled against a wall. Keep the old record and its joint intact.
    const cosine=Math.cos(bed.yaw),sine=Math.sin(bed.yaw);
    const dx=(floor.x-bed.x)*cosine-(floor.z-bed.z)*sine;
    const along=Math.abs(Math.cos(bed.yaw-floor.yaw))>.7;
    const span=(along?(floor.frame?.width??3.2):(floor.frame?.depth??2.8))/2;
    // In a wall-side sleeping bay, the clear half of an end door must still
    // serve as an aisle. Measure it in bed coordinates for rotated rooms.
    let width=m.width;
    for(const door of records){
      if(door.parentId!==floor.id || defs[door.kind]?.part!=='fitting')continue;
      const parallel=Math.cos(door.yaw-bed.yaw);
      if(Math.abs(parallel)<.99)continue;
      const opening=(door.x-bed.x)*cosine-(door.z-bed.z)*sine
        +parallel*((door.length??3.2)/4-.072);
      const side=Math.sign(opening-dx);
      if(side*dx<=0)continue;
      // Leave space for the full traveller, the gathered curtains and the
      // turning step before the door. Broad rooms retain the full-width bed.
      const available=span+side*(opening-dx)-.10-.48;
      width=Math.min(width,Math.max(widths[0],Math.floor(available*100)/100));
    }
    m=regionalMattress(rank,0,width);
    const margin=span-m.width/2-.10;
    offset=Math.round((Math.min(dx+margin,Math.max(dx-margin,m.x))-m.x)*1000)/1000;
  }
  const fitted={...s,bedFit:regionalMattress(rank,offset,m.width)};
  index.fits.set(s,fitted);
  return fitted;
}
