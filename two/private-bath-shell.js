// Separate profiles for the vessel body, inner wet wall and returned lip.
// Each interval follows the user's perimeter, including its straight runs.
const forms={
  hinoki:{finish:'planedWood',wet:'dampWood',colors:['#cda978','#c6a275','#d0b084'],profile:[[.95,.04],[.98,.55],[1,.695],[.99,.714],[.945,.713],[.94,.68],[.91,.104]]},
  rock:{finish:'quarryStone',wet:'dampStone',colors:['#82887e','#999b8d','#91968a','#a19d90'],profile:[[.89,.025],[.97,.17],[1,.49],[.99,.62],[.955,.728],[.90,.716],[.87,.63],[.89,.48],[.84,.107]]},
  pottery:{finish:'kilnGlaze',wet:'kilnGlaze',colors:['#728d82'],profile:[[.59,.03],[.61,.08],[.75,.14],[.94,.29],[1,.43],[.984,.53],[.945,.64],[.948,.675],[.98,.693],[.97,.717],[.91,.722],[.90,.689],[.91,.641],[.95,.49],[.92,.34],[.74,.17],[.57,.106]]},
  iron:{finish:'forgedIron',wet:'forgedIron',colors:['#645f54'],profile:[[.59,.03],[.75,.12],[.92,.29],[.985,.50],[.985,.633],[1,.654],[1,.701],[.968,.717],[.926,.704],[.919,.656],[.916,.56],[.88,.31],[.67,.105]]},
  shell:{finish:'nacre',wet:'nacre',colors:['#c3b59c','#c8b999','#cfbfac'],profile:[[.65,.023],[.80,.12],[.94,.22],[1,.46],[.985,.57],[.955,.62],[.99,.685],[1,.719],[.95,.735],[.913,.69],[.90,.615],[.92,.52],[.88,.31],[.67,.106]]}
};
export function shellWaterScale(material){
  return {hinoki:.937,rock:.872,pottery:.912,iron:.917,shell:.904}[material];
}
export function drawCustomBath(b,d){
  const {material}=d.layout,form=forms[material];
  const ring=[];
  for(let i=0;i<d.outline.length;i++){
    const a=d.outline[i],c=d.outline[(i+1)%d.outline.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const n=Math.max(1,Math.ceil(len/(material==='rock'?.48:.23)));
    for(let j=0;j<n;j++)ring.push([a[0]+(c[0]-a[0])*j/n,a[1]+(c[1]-a[1])*j/n]);
  }
  for(let i=0;i<ring.length;i++){
    const a=ring[i],c=ring[(i+1)%ring.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const point=(at,r,y)=>[d.x+at[0]*r,y,d.z+at[1]*r];
    const strip=(lo,hi,kind,tint,ins=0)=>{
      const f=Math.min(.12,ins/Math.max(.001,len)),one=a.map((v,k)=>v+(c[k]-v)*f),two=c.map((v,k)=>v+(a[k]-v)*f);
      b.face(kind,tint,[point(one,...lo),point(two,...lo),point(two,...hi),point(one,...hi)],{uvs:[[0,lo[1]],[len,lo[1]],[len,hi[1]+.02],[0,hi[1]+.02]],seed:material==='pottery'?0:i});
    };
    const tint=form.colors[(i*7+Math.floor(i/3))%form.colors.length];
    for(let j=1;j<form.profile.length;j++){
      const lo=form.profile[j-1],hi=form.profile[j],wet=hi[1]<lo[1]&&hi[1]<d.waterY;
      if(material==='rock'&&j<=5){
        strip(lo,hi,'dampStone','#777a6e');
        const lift=.017*Math.sin(i*4.27);
        strip([lo[0]+.003,lo[1]+lift],[hi[0]+.003,hi[1]+lift],form.finish,tint,.009);
      }else strip(lo,hi,wet?form.wet:form.finish,tint);
    }
    if(material==='hinoki'){
      strip([.979,.385],[.983,.413],'forgedIron','#716854');
      strip([.993,.601],[.996,.628],'forgedIron','#786d58');
      const start=point(a,.971,.18),end=point(a,.99,.64);
      b.beam('dampWood','#af8b61',start,end,.006,.006);
    }
  }
  if(material==='hinoki'&&d.layout.shape==='edges'){
    // Long faces are built in horizontal courses. Square corners expose
    // interlocked end grain, and rounded corners retain their short staves.
    for(let i=0;i<d.outline.length;i++){
      const [ax,az]=d.outline[i],[cx,cz]=d.outline[(i+1)%d.outline.length];
      const length=Math.hypot(ax-cx,az-cz);if(length<.65)continue;
      for(let course=0;course<3;course++){
        const h=.118+.205*course,f=.962+.044*h,angle=Math.atan2(az-cz,cx-ax);
        const extra=d.layout.corners.some(v=>v==='square')?(i+course)%2*.064:0;
        b.box('planedWood',form.colors[course],[d.x+(ax+cx)*f/2,h,d.z+(az+cz)*f/2],
          [length*f+extra,.196,.045],{grain:'x',rotation:[0,angle,0],bevel:.009,seed:i+course});
      }
    }
  }
  const foot=form.profile.at(-1);
  for(let i=0;i<ring.length;i++){
    const edge=[ring[i],ring[(i+1)%ring.length]].map(([x,z])=>[d.x+x*foot[0],d.bottom,d.z+z*foot[0]]);
    b.face(form.wet,form.colors[0],[[d.x,d.bottom,d.z],...edge]);
  }
  if(material==='shell'){
    // The tapering whorls of the turban shell curl out of the back wall.
    const loops=100,segments=14,base=Math.min(d.rx,d.rz);
    const at=(i,j)=>{
      const t=i/loops,a=t*5.25*Math.PI,r=(1-t)*base*.37,w=(1-t)*base*.21+.012,v=j*2*Math.PI/segments;
      const ribs=1+.07*Math.cos(a*8+.5*Math.sin(v)),bulge=w*ribs*Math.cos(v);
      return [d.x-d.rx*.41+(r+bulge)*Math.sin(a),.53+base*.96*t+w*Math.sin(v),d.z-d.rz*.51+(r+bulge)*Math.cos(a)];

    };
    for(let i=0;i<loops;i++)for(let j=0;j<segments;j++)
      b.face('nacre',i%11<3?'#a2a787':i%11<5?'#c8b698':'#9b8c76',[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]);
  }
}
