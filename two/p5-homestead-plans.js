// A bay is 3.2 by 2.8 metres. Keep the shared joints while changing the
// distribution of sleeping, working and open floor area around each yard.
const homes={
  river:['long',1,'rail'], shrine:['gallery',-1,'work'], market:['lane',1,'work'],
  spring:['entry',1,'step'], terraces:['long',-1,'work'], coast:['gallery',1,'rail'],
  snow:['entry',-1,'step'], autumn:['annex',1,'work'], moon:['gallery',-1,'rail'],
  dawn:['long',1,'step'], kyo:['lane',-1,'rail'], peach:['annex',-1,'work'],
  ryugu:['gallery',1,'step'], todaiji:['annex',-1,'step'], inari:['lane',1,'step'],
  tsuruga:['long',-1,'rail'], sakai:['lane',-1,'work'],
};
export function regionalHomestead(def,counts,kitchen,bath,pavilion,add){
  const [form,hand,detail]=homes[def.region],rank=def.rank;
  const [nx,nz,walls,doors,seats,beds,objects]=counts;
  const z=-(Math.max(kitchen.depth,bath.depth)+.64)/2;
  const yardZ=z+nz*1.4+Math.max(kitchen.depth,bath.depth)/2+.8;
  if(rank>=3&&['lane','annex','gallery','entry'].includes(form)){
    // A workshop across an open lane, or a narrow receiving/sleeping wing.
    const left=nx-1, gap=form==='lane'?1.9:form==='gallery'?2.55:1.45;
    const a=-(3.2+gap)/2,b=(left*3.2+gap)/2;
    const offset=form==='annex'?.72:form==='entry'?-.65:0;
    const shopSeats=Math.max(1,Math.floor(seats/2));
    const shopWalls=Math.max(2,Math.round(walls/3)),shopDoors=Math.max(1,Math.floor(doors/3));
    const shopObjects=Math.floor(objects/2);
    pavilion([a*hand,z,left,nz,walls-shopWalls,doors-shopDoors,seats-shopSeats,beds,objects-shopObjects],1);
    pavilion([b*hand,z+offset,1,nz,shopWalls,shopDoors,shopSeats,0,shopObjects],1);
  }else if(form==='long'&&rank>=3&&rank<=4){
    pavilion([0,z,nx*nz,1,walls,doors,seats,beds,objects],1);
  }else if(form==='long'&&rank===5){
    pavilion([-1.75*hand,z,4,2,walls-3,doors-1,seats-1,beds,objects-1],1);
    pavilion([8.65*hand,z+.65,1,1,3,1,1,0,1],1);
  }else{
    pavilion([rank===1?hand*.42:0,z,nx,nz,walls,doors,seats,beds,objects],1);
  }
  const bathSide=form==='entry'||form==='annex'?-hand:hand;
  add('kitchen',-bathSide*(bath.width+.65)/2,yardZ,bathSide<0?Math.PI:0);
  add('bath',bathSide*(kitchen.width+.65)/2,yardZ,form==='entry'?Math.PI:0);
  // The loading rail, tool display or entrance stone sits beside the building,
  // leaving a continuous aisle from the street to the cooking mat and bath.
  const corner=def.width/2-.72;
  add(detail,hand*corner,z-.10,detail==='rail'?Math.PI/2:0,null,[],{stage:1,...(detail==='rail'?{length:2.8}:{})});
}
