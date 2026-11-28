
export function beddingTextile(name){
  if(/藁|むしろ/.test(name))return {finish:'rush',tint:'#b29c6c',loft:.017,grade:0};
  if(/毛織|毛布/.test(name))return {finish:'wool',tint:name.includes('重ね')?'#695a54':'#967b65',loft:name.includes('重ね')?.104:.068,grade:3};
  if(/絹/.test(name))return {finish:'silk',tint:/紅|花|朱/.test(name)?'#bd817f':/緑|蓮/.test(name)?'#8b9e83':'#d2bb91',loft:.042,grade:2};
  if(/麻|端切れ|紐/.test(name))return {finish:'linen',tint:/潮|藍/.test(name)?'#7e9398':'#b1a483',loft:.034,grade:1};
  return {finish:'linen',tint:/藍|波/.test(name)?'#677d8b':'#a49b8a',loft:/厚|布団|重ね/.test(name)?.084:.048,grade:2};
}
export function drawRegionalBedding(b,d,surface){
  const {finish,tint,loft:filledLoft}=beddingTextile(d.name);
  // A filled quilt and a compressed sleeping pad use different sections.
  // Keep the pad below the folded hem and the seated pillow contact plane.
  const loft=d.part==='linen'?Math.min(filledLoft*.55,finish==='wool'?.036:.021):filledLoft;
  if(d.part==='pillow'){
    const half=.076+loft*.65,straw=finish==='rush';
    // A long filled bolster narrows beneath the two cords; its circular end
    // panels are sewn into the sleeve. The original crown and bed mark stay fixed.
    function profile(u,a,offset=0) {
      const t=2*u-1,neck=Math.exp(-((Math.abs(t)-.79)**2)/.0023);
      const end=Math.min(1,(1-Math.abs(t))/.075);
      const radius=(.82+.18*Math.sqrt(Math.max(0,1-t*t))-.114*neck)*(.91+.09*end)+offset;
      const scallop=1+(straw?.017:.029)*Math.cos(7*a+u*2)*(1-end*.66);
      return [-.06+t*.54,.232+half*radius*Math.cos(a)*scallop,-.87+.152*radius*Math.sin(a)*scallop];
    }
    // One continuous sleeve shares tangent-derived normals at every ring.
    function sleeveNormal(u,a){
      const step=.0002,lo=profile(Math.max(0,u-step),a),hi=profile(Math.min(1,u+step),a);
      const left=profile(u,a-step),right=profile(u,a+step);
      const [x,y,z]=right.map((n,i)=>n-left[i]),[dx,dy,dz]=hi.map((n,i)=>n-lo[i]);
      const n=[y*dz-z*dy,z*dx-x*dz,x*dy-y*dx],len=Math.hypot(...n);
      return n.map(v=>v/len);
    }
    const segments=32,rings=[0,.036,.067,.085,.105,.124,.18,.28,.40,.50,.60,.72,.82,.876,.895,.915,.933,.964,1];
    for(let j=1;j<rings.length;j++)for(let i=0;i<segments;i++){
      const a=i*Math.PI*2/segments,c=(i+1)*Math.PI*2/segments,u=rings[j-1],v=rings[j];
      b.face(finish,tint,[profile(u,a),profile(u,c),profile(v,c),profile(v,a)],{uvs:[[u,i/segments],[u,(i+1)/segments],[v,(i+1)/segments],[v,i/segments]]},null,[sleeveNormal(u,a),sleeveNormal(u,c),sleeveNormal(v,c),sleeveNormal(v,a)]);
    }
    for(const u of [0,1]){
      // The closure gathers inwards around a recessed sewn button. Match the
      // sleeve boundary exactly and turn both end disks toward the exterior.
      const side=u===0?-1:1;
      const pull=(a,r)=>{
        const rim=profile(u,a),dip=.018*(1-r)**2;
        return [rim[0]-side*dip,.232+(rim[1]-.232)*r,-.87+(rim[2]+.87)*r];
      };
      for(let i=0;i<segments;i++){
        const a=i*2*Math.PI/segments,c=(i+1)*2*Math.PI/segments;
        for(const [lo,hi] of [[0,.13],[.13,.34],[.34,.84],[.84,1]]){
          const cells=lo===0?[[a,0],[a,hi],[c,hi]]:[[a,lo],[a,hi],[c,hi],[c,lo]];
          if(side<0)cells.reverse();
          b.face(finish,lo===0?'#908271':tint,cells.map(([angle,r])=>pull(angle,r)),
            {uvs:cells.map(([angle,r])=>[.5+.47*r*Math.cos(angle),.5+.47*r*Math.sin(angle)])});
        }
        b.beam(finish,straw?'#ad9c74':'#baa48d',profile(u,a),profile(u,c),.006,.007);
      }
    }
    for(const u of [.105,.895])for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments,c=(i+1)*2*Math.PI/segments;
      const cord=(t,sign)=>profile(u+sign*.006+.002*Math.sin(t*3),t,.013);
      for(const sign of [-1,1])b.beam(straw?'rope':'linen',straw?'#b3a576':'#bdac93',cord(a,sign),cord(c,sign),.009,.008);
    }
    return;
  }
  const cover=d.part==='cover',layers=/重ね/.test(d.name)?2:1;
  for(let layer=0;layer<layers;layer++){
    const width=(cover?1.53:1.48)-layer*.044,length=cover?1.58:2.22;
    const straw=finish==='rush',base=(cover?.177:.131)+layer*loft*.51;
    const stitches=cover&&!straw&&loft>=.045;
    const point=(u,v)=>{
      const cornerX=Math.min(1,Math.min(v,1-v)*17),cornerZ=Math.min(1,Math.min(u,1-u)*16);
      const roundX=.034*(1-cornerX)**2,roundZ=.034*(1-cornerZ)**2;
      const x=-.06+(u-.5)*(width-2*roundX),z=(cover?-.44:-1.06)+v*length+(1-2*v)*roundZ;
      const rim=Math.min(1,Math.min(u,1-u,v,1-v)*15);
      const turn=.31+.69*Math.sin(rim*Math.PI/2);
      const billow=Math.sin(u*Math.PI)*Math.sin(v*Math.PI);
      const wave=cover&&!straw ? .18*Math.cos(v*16+u*5)*Math.sin(u*Math.PI) : 0;
      let tuck=0;
      if(stitches)for(const a of [.28,.72])for(const c of [.29,.66])
        tuck+=.34*Math.exp(-((u-a)**2+(v-c)**2)/.0032);
      return [x,base+loft*turn*(.66+.72*billow+wave-tuck),z];
    };
    const border=straw?'#777b60':finish==='wool'?'#8c796b':finish==='silk'?'#ac9274':'#837f70';
    const bottom=(u,v)=>{
      const p=point(u,v);
      // The lower shell sits against the bed or the preceding cover. Its
      // side wall rolls back under the piping at one consistent thickness.
      p[1]=base-loft*.18;
      return p;
    };
    const columns=[0,.015,.038,...Array.from({length:23},(_,i)=>(i+1)/24),.962,.985,1];
    const edgeUv=[t=>[t,0],t=>[1,t],t=>[1-t,1],t=>[0,1-t]];
    for(const edge of edgeUv)for(let i=1;i<columns.length;i++){
      const a=edge(columns[i-1]),c=edge(columns[i]);
      const topA=point(...a),topC=point(...c);
      b.face(finish,border,[topA,topC,bottom(...c),bottom(...a)]);
    }
    for(let i=1;i<columns.length;i++)for(let j=1;j<columns.length;j++){
      const a=columns[i-1],c=columns[i],v=columns[j-1],w=columns[j];
      const uv=[[a,v],[a,w],[c,w],[c,v]],near=Math.min(i,j,columns.length-i,columns.length-j);
      const tape=near===2;
      const woven=finish==='wool'&&(j===5||j===columns.length-5);
      b.face(finish,tape?border:woven?'#a28f7f':tint,uv.map(([x,z])=>point(x,z)),{uvs:uv.map(([x,z])=>[x*2,z*3])});
    }
    // The bottom lies in one plane. Reuse all outline vertices, including
    // the rounded corners, so underside views reveal a closed envelope.
    const center=bottom(.5,.5);
    for(const edge of edgeUv)for(let i=1;i<columns.length;i++){
      const a=edge(columns[i-1]),c=edge(columns[i]);
      b.face(finish,border,[center,bottom(...a),bottom(...c)]);
    }
    if(stitches)for(const a of [.28,.72])for(const c of [.29,.66]){
      const mid=point(a,c);
      for(const s of [-1,1]){
        const tip=point(a+s*.017,c+.006);mid[1]+=.0004;tip[1]+=.002;
        b.beam('linen',border,mid,tip,.004,.006);
      }
    }
    if(finish==='rush')for(let i=0;i<18;i++)for(const v of [0,1]){
      const [x,y,z]=point((i+.5)/18,v);
      b.beam('rope','#a59367',[x,y-.004,z],[x+.008,y-.014,z+(v?1:-1)*.04],.010,.009);
    }
  }
}

// Freestanding screen leaves follow a shallow zigzag behind the pillow.
// The canopy has an unobstructed foot and open sides for the sleep approach.
const screenLeaves=Array.from({length:4},(_,i)=>({
  x:-.75+i*.37,z:-1.04,nextX:-.38+i*.37,nextZ:-.91,
})).map((leaf,i)=>i%2?{...leaf,z:-.91,nextZ:-1.04}:leaf);
const canopyX=[-.79,.70],canopyZ=[-1.04,1.06],canopyRail=2.06;
export function bedFrameContacts(d,add){
  if(d.name.includes('屏風付き')){
    for(const leaf of screenLeaves)add((leaf.x+leaf.nextX)/2,(leaf.z+leaf.nextZ)/2,.38,.16,.12,1.14);
  }else if(d.name.includes('御帳台')){
    for(const x of canopyX)for(const z of canopyZ)add(x,z,.086,.086,.07,canopyRail);
    add(-.045,.01,1.61,2.23,canopyRail-.04,canopyRail+.09,'slab',true);
  }
}
export function drawBedFrame(b,d,surface){
  const ink='#684c40',trim='#997a52';
  if(d.name.includes('屏風付き')){
    for(const [i,s] of screenLeaves.entries()){
      const dx=s.nextX-s.x,dz=s.nextZ-s.z;
      const at=(u,y)=>[s.x+u*dx,y,s.z+u*dz];
      b.box('washi',i%2?'#c5ac7d':'#d8c9a5',at(.5,.64),[Math.hypot(dx,dz),.96,.027],{rotation:[0,-Math.atan2(dz,dx),0]});
      for(const y of [.15,.36,1.13])b.beam('wood',ink,at(0,y),at(1,y),.032,.034);
      for(const u of [0,1])b.beam('wood',trim,at(u,.11),at(u,1.14),.029,.032);
      // A grassy bank continues across the inner face of all four leaves.
      for(let k=0;k<7;k++){
        const u=(k+.46)/8,y=.40+.068*Math.sin((i+u)*2.4);
        const a=at(u,y),c=at(u+.085,y+.08+.056*Math.sin(k));a[2]+=.020;c[2]+=.020;
        b.beam('rush','#918259',a,c,.009,.008);
      }
    }
    return true;
  }
  if(!d.name.includes('御帳台'))return false;
  for(const x of canopyX)for(const z of canopyZ){
    b.box('wood',ink,[x,1.07,z],[.077,2,.077],{grain:'y',bevel:.008});
    for(const y of [.23,1.88,2.06])b.box('metal',trim,[x,y,z],[.087,.028,.087]);
    // The lower curtain is tied to the corner pillar, clear of the sleeper.
    surface(b,'silk','#bc8f81',12,12,(u,v)=>{
      const a=2*Math.PI*u,loose=Math.abs(v-.38),pleat=1+.12*Math.cos(7*a+.6*v);
      const width=(.071+.30*loose)*pleat,depth=(.071+.043*loose)*pleat;
      const inward=(x<0?1:-1)*.17*loose;
      return [x+inward+width*Math.cos(a),.52+1.48*v,z+depth*Math.sin(a)];
    });
    b.box('rope',trim,[x,1.08,z],[.162,.031,.155],{bevel:.012});
  }
  for(const x of canopyX)b.box('wood',ink,[x,canopyRail,.01],[.068,.076,2.22],{grain:'z'});
  for(const z of canopyZ)b.box('wood',ink,[-.045,canopyRail,z],[1.62,.076,.067]);
  surface(b,'silk','#caad91',22,28,(u,v)=>[-.85+1.61*u,2.13-.052*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),-1.10+2.23*v]);
  for(const z of [-1.10,1.13])surface(b,'silk','#ac8479',32,6,(u,v)=>[-.85+1.61*u,2.13-v*(.12+.024*Math.sin(Math.PI*u)),z+.008*Math.sin(18*Math.PI*u)*v]);
  return true;
}
