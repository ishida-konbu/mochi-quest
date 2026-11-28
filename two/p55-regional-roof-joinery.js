// Roof-end joinery sits on the building's outer post lines. All pieces are
// generated from the same world-space slopes as the covering and walk surface.
const wood='planedWood',brown='#85674c',red='#ac523c';
const gableRegions=new Set(['snow','market','spring','coast','tsuruga','sakai','inari','river']);
const mix=(a,b,t)=>a+(b-a)*t;
function gableEnds(d,r){
  if(!gableRegions.has(d.region))return [];
  return [-1,1].filter(s=>Math.abs((s<0?r.left:r.right)+r.cx)-r.halfX>-.001).map(s=>s*1.6);
}
function gableBoards(d,r,visit){
  for(const x of gableEnds(d,r)){
    const count=12,unit=2.8/count;
    for(let k=0;k<count;k++){
      const a=-1.4+k*unit,c=a+unit,air=['spring','sakai','tsuruga','river'].includes(d.region);
      const cap=z=>r.height(x,z)-.11;
      const vent=z=>air&&Math.abs(z+r.cz)<r.halfZ*.45;
      const lower=2.485,upper=z=>vent((a+c)/2)?Math.min(cap(z),lower+.16):cap(z);
      if(Math.min(upper(a),upper(c))>lower+.015)visit(x,a,c,lower,upper(a),upper(c));
    }
  }
}
export function gableContacts(d,r,add){
  gableBoards(d,r,(x,a,c,low,ya,yc)=>add(x,(a+c)/2,.072,c-a,low,Math.min(ya,yc),'wall'));
}
function drawGables(b,d,r,ink){
  const white=['market','sakai'].includes(d.region);
  gableBoards(d,r,(x,a,c,low,ya,yc)=>{
    const finish=white?'limeWall':wood,color=white?'#ded4b7':ink;
    for(const side of [-1,1]){
      const xx=x+side*.034,face=[[xx,low,a+.002],[xx,low,c-.002],[xx,yc,c-.002],[xx,ya,a+.002]];
      b.face(finish,color,side<0?face:face.reverse(),{grain:'y'});
    }
    b.face(wood,brown,[[x-.034,ya,a],[x-.034,yc,c],[x+.034,yc,c],[x+.034,ya,a]]);
  });
  for(const x of gableEnds(d,r)){
    const side=Math.sign(x),shot=(z,dy)=>[x+side*.045,r.height(x,z)+dy,z];
    const stops=[-1.4,...(-r.cz>-1.4&&-r.cz<1.4?[-r.cz]:[]),1.4];
    for(let j=1;j<stops.length;j++)for(let i=0;i<3;i++){
      const a=mix(stops[j-1],stops[j],i/3),c=mix(stops[j-1],stops[j],(i+1)/3);
      b.beam(wood,ink,shot(a,-.12),shot(c,-.12),.095,.118);
    }
    for(const z of [-1.38,0,1.38]){
      const at=shot(z,-.13);
      if(at[1]>2.55)b.beam(wood,ink,[at[0],2.48,z],at,.105,.105);
    }
    if(d.region==='snow'){
      b.beam(wood,brown,[x+side*.061,2.50,-1.36],shot(0,-.15),.104,.12);
      b.beam(wood,brown,[x+side*.061,2.50,1.36],shot(0,-.15),.104,.12);
    }
    if(d.region==='spring'||d.region==='sakai'){
      // Horizontal louvres keep driving rain out of a warm workroom; the
      // smith's narrower opening has a plaster sill and crossed iron straps.
      const ventMin=Math.max(-1.4,-r.cz-r.halfZ*.45),ventMax=Math.min(1.4,-r.cz+r.halfZ*.45);
      for(let y=2.68;y<r.height(x,-r.cz)-.12;y+=d.region==='spring'?.15:.22){
        let a=ventMin,c=ventMax;
        while(a<c&&r.height(x,a)<y+.14)a+=.035;
        while(a<c&&r.height(x,c)<y+.14)c-=.035;
        if(c-a>.12)b.box(wood,d.region==='spring'?'#a48b6a':'#736452',
          [x+side*.038,y,(a+c)/2],[.113,.057,c-a],{grain:'z',rotation:[0,0,side*-.30]});
      }
    }
    if(d.region==='tsuruga'){
      for(const s of [-1,1]){
        const p=shot(s*.25,-.17);
        b.beam(wood,'#836c52',[p[0],2.51,s*1.31],p,.11,.11);
        const mid=[p[0]+side*.064,mix(2.51,p[1],.45),mix(s*1.31,s*.25,.45)];
        b.box('forgedIron','#666660',mid,[.022,.12,.17],{bevel:.008});
      }
    }
    if(d.region==='river'){
      for(let i=0;i<15;i++){
        const z=(i-7)*.18,yp=r.height(x,z)-.17;
        if(Math.abs(z+r.cz)<r.halfZ*.45&&yp>2.66)
          b.beam(wood,ink,[x,2.63,z],[x,yp,z],.061,d.region==='tsuruga'?.093:.049);
      }
    }
  }
}

// Split stone weights bear directly on the board fasteners. The tapered
// six-sided stones seat into the slope and leave the channels free to drain.
export function roofWeights(d,r){
  if(d.region!=='coast')return [];
  const weights=[];
  for(const side of [-1,1])for(const v of [.43,.79]){
    const z=side*r.halfZ*v-r.cz;
    if(z<r.back+.06||z>r.front-.06)continue;
    for(const x of [-1.14,0,1.14]){
      const shift=.024*Math.sin((x+r.cx)*6+z);
      weights.push({x:x+shift,z,w:.16+.02*Math.cos(x+v),depth:.114,h:.13+.015*Math.sin(z+x)});
    }
  }
  return weights;
}
function stone(b,r,s){
  const ring=(size,h)=>Array.from({length:7},(_,i)=>{
    const a=i*Math.PI*2/7+.21,x=s.x+Math.cos(a)*s.w*size,z=s.z+Math.sin(a)*s.depth*size;
    return [x,r.height(x,z)+h,z];
  });
  const rings=[ring(.78,.046),ring(1,.078),ring(.72,s.h)];
  for(let j=0;j<2;j++)for(let i=0;i<7;i++){
    const n=(i+1)%7;
    b.face('quarryStone',i%3?'#93968b':'#a29f8e',[rings[j][i],rings[j+1][i],rings[j+1][n],rings[j][n]]);
  }
  b.face('quarryStone','#a7a597',[...rings[2]].reverse());
}
function row(b,r,z,offset,width,depth,kind,tone){
  if(z<r.back||z>r.front)return;
  for(let i=0;i<8;i++){
    const a=mix(r.left,r.right,i/8),c=mix(r.left,r.right,(i+1)/8);
    b.beam(kind,tone,[a,r.height(a,z)+offset,z],[c,r.height(c,z)+offset,z],width,depth);
  }
}
function eaveBrackets(b,d,r,z,side){
  const seat=side*1.40,over=z-seat;
  for(const x of [-1.6,1.6]){
    // Every post carries one bracket, including shared internal grid lines.
    if(x<0&&r.left===-1.6)continue;
    const end=seat+over*.86,h=r.height(x,end)-.16;
    if(d.region==='todaiji'){
      const tiers=d.rank>=3?3:2;
      for(let j=0;j<tiers;j++){
        const y=mix(2.46,h,(j+.5)/tiers),ext=over*(j+1)/tiers;
        b.box('urushi',red,[x,y,seat+ext*.45],[.215,.101,Math.abs(ext)+.22],{grain:'z',bevel:.009});
        b.box(wood,'#c3946c',[x,y+.047,seat+ext*.81],[.312+j*.055,.092,.158],{grain:'x',bevel:.012});
      }
    }else{
      b.beam(wood,d.region==='peach'?'#985b45':brown,[x,2.45,seat],[x,h,end],.093,.099);
    }
  }
}
// The verge closes the short roof edge. A storehouse has a plaster fire
// break here, a court pavilion has a slim fascia returning around the hip.
function verge(b,d,r){
  const treatment={
    peach:['urushi','#81503c',.087],todaiji:['urushi','#894b38',.11],
    market:['limeWall','#d8d0ba',.182],sakai:[wood,'#705846',.134],
    tsuruga:[wood,'#78634e',.14],spring:[wood,'#ac9676',.112],
    inari:['urushi','#9c4d39',.17],snow:[wood,'#9f8e74',.158],
    moon:['thatchStem','#ac9c76',.14],terraces:['thatchStem','#a18d62',.18],
  };
  const [kind,color,depth]=treatment[d.region]??[wood,'#a18868',.088];
  for(const side of [-1,1]){
    const x=(side<0?r.left:r.right)-side*.023;
    if(Math.abs(Math.abs(x+r.cx)-r.halfX)>.03)continue;
    const stops=[r.back,...(-r.cz>r.back&&-r.cz<r.front?[-r.cz]:[]),r.front];
    for(let j=1;j<stops.length;j++)for(let i=0;i<8;i++){
      const p=t=>{const z=mix(stops[j-1],stops[j],t);return [x,r.height(x,z)-depth*.48,z];};
      b.beam(kind,color,p(i/8),p((i+1)/8),.069,depth);
    }
  }
}
function thatchSaddles(b,d,r){
  const grass=d.region==='terraces',end=r.ridgeHalf;
  const spacing=grass?.69:.48,count=Math.max(2,Math.ceil(end*2/spacing));
  // Short crossed staves lock the straw against the ridge on a farm roof.
  // The grassland house uses light hoops over its rounded grass ridge.
  for(let i=0;i<count;i++){
    const x=mix(-end,end,(i+.5)/count)-r.cx;
    if(x<r.left||x>r.right)continue;
    for(const sign of [-1,1]){
      const length=grass?.30:.205,at=t=>{
        const z=sign*length*t-r.cz;
        return [x+(grass?sign*.044*t:0),r.height(x,z)+.05+.076*(1-t)**2,z];
      };
      const segments=grass?1:4;
      for(let j=0;j<segments;j++){
        const a=at(j/segments),c=at((j+1)/segments);
        if(a[2]<r.back-.001||a[2]>r.front+.001||c[2]<r.back-.001||c[2]>r.front+.001)continue;
        b.beam(grass?wood:'rope',grass?'#897451':'#9d8b62',a,c,grass?.044:.035,grass?.055:.039);
      }
    }
  }
}
function cornerRafters(b,d,r,z,sz){
  const n=d.rank<3?2:4;
  for(const sx of [-1,1]){
    const edge=sx<0?r.left:r.right;
    if(Math.abs(Math.abs(edge+r.cx)-r.halfX)>.001)continue;
    const post=sx*1.6,seat=sz*1.4;
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,x=post+(edge-post)*Math.min(1,2*t),end=seat+(z-seat)*Math.min(1,2*(1-t));
      const p=v=>{const xx=mix(post,x,v),zz=mix(seat,end,v);return [xx,r.height(xx,zz)-.147,zz];};
      for(let k=0;k<3;k++)b.beam(wood,d.region==='peach'?'#926850':'#a27a58',p(k/3),p((k+1)/3),.076,.088);
    }
  }
}
function bambooGutter(b,r,z,side){
  // Hollow culm split lengthwise. The inside, rims, outer skin and exposed
  // ends meet, and projecting rafter ties cradle it at each support.
  const path=(x,i,radius)=>{
    const a=Math.PI*i/8;
    return [x,r.height(x,z)-.087-radius*Math.sin(a),z+side*(.003+radius*Math.cos(a))];
  };
  for(let j=0;j<8;j++){
    const a=mix(r.left,r.right,j/8),c=mix(r.left,r.right,(j+1)/8);
    for(let i=0;i<8;i++){
      for(const [radius,material,col] of [[.061,'culmSkin','#8e8d62'],[.051,'culmCut','#bdad82']]){
        const points=[path(a,i,radius),path(c,i,radius),path(c,i+1,radius),path(a,i+1,radius)];
        if((side>0)===(material==='culmSkin'))points.reverse();
        b.face(material,col,points,{grain:'x'});
      }
      for(const x of [a,c])if(x===r.left||x===r.right)b.face('culmCut','#b2a17a',[path(x,i,.051),path(x,i,.061),path(x,i+1,.061),path(x,i+1,.051)]);
    }
    for(const i of [0,8])b.face('culmCut','#b7a97e',[path(a,i,.051),path(c,i,.051),path(c,i,.061),path(a,i,.061)]);
  }
  for(const x of [-1.3,0,1.3]){
    const y=r.height(x,z)-.15;
    b.beam('culmSkin','#8b8462',[x,y+.03,z-side*.2],[x,y,z+side*.064],.048,.045);
  }
}
export function regionalRoofJoinery(b,d,r,ink){
  drawGables(b,d,r,ink);
  verge(b,d,r);
  if(d.region==='terraces'||d.region==='moon')thatchSaddles(b,d,r);
  for(const s of roofWeights(d,r))stone(b,r,s);
  for(const side of [-1,1]){
    const z=side*r.halfZ-r.cz;
    if(d.region==='coast')for(const v of [.43,.79])row(b,r,side*r.halfZ*v-r.cz,.047,.062,.075,wood,'#736e5b');
    if(d.region==='tsuruga')row(b,r,side*r.halfZ*.69-r.cz,.032,.050,.062,wood,'#88715a');
    if(d.region==='snow'&&d.rank===4)row(b,r,side*r.halfZ*.80-r.cz,.052,.084,.089,wood,brown);
    if(z<r.back-.001||z>r.front+.001)continue;
    if(['todaiji','peach','river','autumn','kyo','tsuruga'].includes(d.region))eaveBrackets(b,d,r,z,side);
    if(['peach','todaiji'].includes(d.region))cornerRafters(b,d,r,z,side);
    const lip=(v,h,w,t,kind,tone)=>row(b,r,z-side*v,h,w,t,kind,tone);
    switch(d.region){
      case 'peach':
        lip(.014,-.078,.102,.09,'urushi','#734939');
        lip(.10,-.157,.082,.074,'urushi','#a55842');
        break;
      case 'todaiji':
        lip(.045,-.105,.115,.16,'urushi','#864637');
        lip(.11,-.176,.065,.105,wood,'#d2b792');
        break;
      case 'ryugu':
        lip(.018,-.098,.108,.095,wood,'#69867d');
        lip(.093,-.132,.056,.079,d.rank>=2?'nacre':wood,'#b3beab');
        break;
      case 'terraces':case 'moon':
        lip(.17,-.256,d.region==='terraces'?.12:.09,.08,'thatchStem','#a08b59');
        lip(.29,-.255,.065,.08,'thatchStem',d.region==='moon'?'#aea37d':'#bcaa75');
        break;
      case 'inari':
        lip(.017,-.093,.114,.10,'urushi','#964934');
        break;
      case 'shrine':
        bambooGutter(b,r,z,side);
        break;
      case 'market':case 'sakai':
        lip(.018,-.102,.108,.106,wood,d.region==='market'?'#675548':'#675950');
        break;
      case 'dawn':
        for(const x of [-1.30,-.64,0,.64,1.30]){
          const end=[x,r.height(x,z)-.11,z];
          b.beam(wood,brown,[x+.19,2.49,side*1.34],end,.065,.075);
        }
        break;
      case 'autumn':case 'kyo':
        lip(.09,-.145,.074,.095,wood,d.region==='kyo'?'#a88966':'#906c4f');
        break;
    }
  }
}
