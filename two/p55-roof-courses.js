// All covering parts are laid out in slope coordinates: metres along the
// eave, ridge-to-eave fraction, and height above the carpenters' roof line.
const mix=(a,b,t)=>a+(b-a)*t;
const palette={
  board:['#b29272','#a08568','#b49b7b','#9e8064','#b0997d'],
  seaBoard:['#8f9085','#969688','#797e77','#a2a196','#85877a'],
  snowBoard:['#978171','#ab9480','#958273','#ac9986','#a18b77'],
  shake:['#a1866d','#aa8b6a','#a68c72','#92775e','#b49c7f'],
  bark:['#705142','#795747','#825e4b','#765544','#805a47'],
  thatch:['#ad935f','#b69e6d','#b19a68','#a78e60','#bea675'],
  kawara:['#586165','#60686b','#535d62','#646d6f'],
  templeKawara:['#565c60','#61656a','#5b5e64','#686b6b'],
  gardenTile:['#587a71','#617f75','#4c7069','#5c7975'],
  shell:['#b1beb2','#a4b5a9','#bac1b4','#a9b6ac'],
};
export function coverAppearance(type,d){
  const tile=['kawara','templeKawara','gardenTile'].includes(type),grass=type==='thatch',bark=type==='bark',shell=type==='shell';
  const finish=tile?'firedTile':grass?'thatchStem':bark?'cypressBark':shell?'nacre':'splitBoard';
  const tones=grass&&d.region==='moon'?['#b4a27a','#b9ac84','#b4a47c','#ab9c78']:palette[type];
  return {type,tile,grass,bark,shell,finish,tones,hipRadius:tile?.081:grass?.104:bark?.060:.045,thickness:grass?.225:bark?.105:tile?.055:.047,
    width:grass?.29:bark?.34:tile?.34:shell?.36:type==='shake'?.21:.28,
    exposure:grass?.49:bark?.080:tile?.37:shell?.34:type==='shake'?.245:type==='snowBoard'?1.25:.89};
}

function drawTile(face,c){
  const {l,w,a,z,seed,j,rows,tones,type}=c;
  const tone=tones[seed%tones.length],cover=tones[(seed+1)%tones.length];
  const glazed=type==='gardenTile',body=glazed?'gardenCeramic':'firedTile';
  const profile=[.035,.009,0,.009,.035],lip=.018;
  const drain=k=>j===rows-1?z-(k===0||k===4?.043:.007)/c.run:z;
  for(let k=0;k<4;k++){
    const x=l+w*k/4,y=x+w/4,h=profile[k],n=profile[k+1];
    face([[x,a,h],[x,drain(k),h+lip],[y,drain(k+1),n+lip],[y,a,n]],tone,seed,body);
    face([[x,drain(k),h+lip],[x,drain(k),h-.003],[y,drain(k+1),n-.003],[y,drain(k+1),n+lip]],tone,seed,body);
  }
  // A barrel straddles two concave pans. Its widened bell makes each lap
  // read in grazing light. The lowest barrel ends in a circular eave tile.
  const radius=w*.18;
  const toe=j===rows-1?z-.034/c.run:z;
  const arch=(k,t,f)=>{
    const theta=Math.PI*(1-k/6),r=radius*f;
    return [l+r*Math.cos(theta),t,.028+.87*r*Math.sin(theta)];
  };
  for(let k=0;k<6;k++){
    const collar=z-(z-a)*.09;
    face([arch(k,a,.87),arch(k,collar,.97),arch(k+1,collar,.97),arch(k+1,a,.87)],cover,seed,body);
    face([arch(k,collar,1.04),arch(k,toe,1.08),arch(k+1,toe,1.08),arch(k+1,collar,1.04)],cover,seed,body);
    face([arch(k,collar,1.04),arch(k,collar,.97),arch(k+1,collar,.97),arch(k+1,collar,1.04)],cover,seed,body);
  }
  if(j!==rows-1)return;
  const point=(k,scale,depth)=>{
    const angle=2*Math.PI*k/12;
    const y=radius*1.10*scale*Math.sin(angle);
    return [l+radius*1.10*scale*Math.cos(angle),z-(.013+y*.12+depth)/c.run,.022+y];
  };
  const shade=type==='gardenTile'?'#46645a':'#4a4d50';
  for(let k=0;k<12;k++){
    face([point(k,1,0),point(k+1,1,0),point(k+1,.79,.007),point(k,.79,.007)],cover,seed,body);
    face([point(k,.79,.007),point(k+1,.79,.007),[l,z-.021/c.run,.022]],shade,seed,body);
    // The ceramic stamp is a low six-petal rosette inside the annular rim.
    if(k%2===0)face([[l,z-.017/c.run,.022],point(k-.6,.36,.003),point(k,.7,.003),point(k+.6,.36,.003)],cover,seed,body);
  }
}
function drawThatch(face,c){
  const {l,w,a,z,seed,j,rows,tones}=c,last=j===rows-1;
  const noise=(k,f)=>Math.sin(seed*1.77+k*9.13+f);
  // Coarse handfuls spread at the bottom. Intermediate edges blend into
  // the course below. The clipped eave reveals the full depth of the reed mat.
  for(let k=0;k<4;k++){
    const point=(i,t)=>{
      const sway=noise(i,3),offset=last?0:.015*sway;
      return [l+i*w/4,mix(a,z,t)+offset*(z-a)*t,
        .007+.016*(1-Math.abs(i-2)/2)+(.035+.012*sway)*t];
    };
    const p=point(k,1),q=point(k+1,1);
    face([point(k,0),p,q,point(k+1,0)],tones[(seed+(k===0?1:0))%tones.length],seed,'thatchStem');
    const bottom=v=>[v[0],v[1],last?-.205-.023*noise(k,6):.002];
    face([p,bottom(p),bottom(q),q],last?'#ab9362':'#998357',seed,'strawButt','butt');
  }
  // Sun-bleached stems emerge from the darker underlay. Each has its own
  // lean, split tip and cut length; the lowest ends break up the eave outline.
  for(let k=0;k<10;k++){
    const n=noise(k,2),m=noise(k,8),u=(k+.5)/10,x=l+w*u;
    const top=Math.max(.009,.023-.016*Math.abs(2*u-1));
    const v=mix(a,z,.15+.17*(1+n)),mid=mix(a,z,.76);
    const tip=last?z:z-(z-a)*(.035+.029*m);
    const h=top+.057+.008*n;
    const stalk=(xx,t,y,size)=>[xx+size,t,y];
    const base=x+.014*m,turn=x+.004*n,wide=.0015+.0012*(1+n);
    const tone=tones[(seed+k+1)%tones.length];
    face([stalk(base,v,top+.026,-wide*.3),stalk(turn,mid,h-.012,-wide),
      stalk(turn,mid,h-.012,wide),stalk(base,v,top+.026,wide*.3)],tone,seed+k,'thatchStem');
    face([stalk(turn,mid,h-.012,-wide),stalk(x,tip,h+.005*n,-wide),
      stalk(x,tip,h+.005*n,wide*.3),stalk(turn,mid,h-.012,wide)],k%3?tone:'#cfb57d',seed+k,'thatchStem');
    if(last)face([stalk(x,z,h,-wide),stalk(x+.009*n,z,-.09-.07*(1+m),-wide*.35),
      stalk(x+.009*n,z,-.09-.07*(1+m),wide*.35),stalk(x,z,h,wide)],tone,seed+k,'thatchStem');
  }
  if(j===1||last){
    // Stitched seams run across the lay; a crossing loop bites into each bundle.
    const t=mix(a,z,last?.27:.39),d=.0046/c.run,y=.041;
    face([[l,t-d,y],[l,t+d,y],[l+w,t+d,y+.007],[l+w,t-d,y+.007]],'#756044',seed,'rope');
    face([[l+w*.42,t-d*3,y+.002],[l+w*.49,t+d*5,y+.009],[l+w*.55,t+d*5,y+.009],[l+w*.48,t-d*3,y+.002]],'#a08c61',seed,'rope');
  }
}
function drawBark(face,c){
  const {l,w,a,z,j,seed,tones,rows,run}=c,last=j===rows-1;
  const edge=(x,v)=>{
    const wave=.0046*Math.sin(x*9+j*.48)+.0026*Math.sin(x*22+j);
    return v+(last&&v===z?0:wave/run);
  };
  const tone=tones[seed%tones.length];
  // At street distance the internal laminations are subpixel. Retain every
  // horizontal course, its exposed lip, and three bands at the eave.
  const strips=c.distant?1:2;
  for(let k=0;k<strips;k++){
    const x=l+k*w/strips,y=x+w/strips;
    const p=(u,t,h)=>[u,edge(u,t),h];
    const top=[p(x,a,.004),p(x,z,.023),p(y,z,.023),p(y,a,.004)];
    face(top,tone,seed,'cypressBark');
    const layers=last?(c.distant?3:6):(c.distant?1:2),depth=last?.127:.021;
    for(let n=0;n<layers;n++){
      const h=.023-n*depth/layers,low=h-depth/layers;
      face([p(x,z,h),p(x,z,low),p(y,z,low),p(y,z,h)],
        n%2?'#614538':'#966d52',seed+n,'barkEdge','butt');
    }
  }
  // Small bamboo pegs pin the upper edge of each course under the next lap.
  if(!c.distant&&j%4===2&&seed%3===0){
    const x=l+w*.63,t=mix(a,z,.31),e=.007/run;
    face([[x-.008,t,.015],[x,t+e,.015],[x+.008,t,.015],[x,t-e,.015]],'#ac8b60',seed,'culmCut');
  }
}
function drawBoard(face,c){
  const {l,w,a,z,j,seed,tones,type,rows,run}=c;
  const gap=.004,y=.012+.006*Math.sin(seed),exposed=.020+(seed%3)*.003;
  const x=l+gap,edge=l+w-gap,top=tones[seed%tones.length];
  const p=(u,t,h)=>[u,t,h+(u-x)/w*y];
  face([p(x,a,0),p(x,z,exposed),p(edge,z,exposed),p(edge,a,0)],top,seed,'splitBoard');
  face([p(x,z,exposed),p(x,z,-.018),p(edge,z,-.018),p(edge,z,exposed)],top,seed,'cutTimber','butt');
  face([p(x,a,0),p(x,a,-.008),p(x,z,-.008),p(x,z,exposed)],'#776551',seed,'splitBoard');
  // A split from the exposed end tapers into the riven face. The cut varies
  // in length by plank and is contained in the board that carries it.
  if(seed%3!==0){
    const m=x+w*(.20+.15*(seed%4)),t=mix(a,z,.60+.05*(seed%5));
    face([p(m+.006,t,mix(0,exposed,(t-a)/(z-a))+.002),p(m-.008,z,exposed+.002),p(m+.004,z,exposed+.002)],'#746753',seed,'splitBoard');
  }
  if(type==='shake'||['seaBoard','snowBoard'].includes(type))return;
  if(j===rows-1||j%2===1){
    const v=mix(a,z,.42),h=mix(0,exposed,.42)+.027;
    face([[l,v-.023/run,h],[l,v+.024/run,h],[l+w,v+.024/run,h],[l+w,v-.023/run,h]],'#8b7358',seed,'planedWood');
    face([[l,v+.024/run,h],[l,v+.024/run,h-.028],[l+w,v+.024/run,h-.028],[l+w,v+.024/run,h]],'#78644e',seed,'planedWood');
  }
}
function drawShell(face,c){
  const {l,w,a,z,seed,tones}=c;
  // Broad overlapping heel plates back the scalloped toes. The grain fans
  // from each hinge and a raised growth check follows the curved free edge.
  const tone=tones[seed%tones.length],pitch=z-a;
  face([[l,a,-.006],[l,z,-.004],[l+w,z,-.004],[l+w,a,-.006]],tones[(seed+2)%tones.length],seed,'nacre');
  const plate=(u,t)=>{
    const fan=Math.sin(t*Math.PI/2),ridge=.5+.5*Math.cos(u*Math.PI*6);
    const spread=.55+.51*fan,edge=.92+.14*(1-u*u)+.014*ridge;
    return [l+w*.5+w*.5*spread*u,a+pitch*(-.17+t*(edge+.17)),
      .007+.028*t+.017*(1-u*u)*fan+.0065*ridge*fan];
  };
  for(let n=0;n<12;n++){
    const u=n/6-1,v=(n+1)/6-1;
    for(const [start,end] of [[0,.65],[.65,1]])
      face([plate(u,start),plate(u,end),plate(v,end),plate(v,start)],tone,seed,'nacre');
    const rim=(v,t)=>{const p=plate(v,t);p[2]+=.0018;return p;};
    face([rim(u,.78),rim(u,.802),rim(v,.802),rim(v,.78)],'#b0baae',seed,'nacre');
    const p=plate(u,1),q=plate(v,1);
    face([p,[p[0],p[1],p[2]-.012],[q[0],q[1],q[2]-.012],q],'#899b90',seed,'nacre');
  }
}
export function drawCourse(face,c){
  if(c.tile)drawTile(face,c);
  else if(c.grass)drawThatch(face,c);
  else if(c.bark)drawBark(face,c);
  else if(c.shell)drawShell(face,c);
  else drawBoard(face,c);
}

const earthRidge=[[1,.014],[.69,.79],[.34,.94],[0,1],[-.34,.94],[-.69,.79],[-1,.014]];
const steppedRidge=[[1,0],[1,.30],[.75,.31],[.73,.60],[.53,.67],[.35,.90],[0,1],[-.35,.90],[-.53,.67],[-.73,.60],[-.75,.31],[-1,.30],[-1,0]];
const gardenCheek=[[-.26,.101],[-.16,.128],[-.075,.159],[-.02,.205],[.024,.236],
  [.005,.162],[.019,.101],[-.06,.076],[-.20,.082]];
function crownProfile({grass,bark,tile,type}){
  const garden=type==='gardenTile';
  return {width:grass?.245:bark?.115:garden?.153:tile?.125:.085,
    rise:grass?.132:garden?.143:bark?.092:.104,shape:grass?earthRidge:steppedRidge};
}
// Intersect the vertical line at u with the upper outline of a closed or
// open section. A returned height of -Infinity leaves the course below free.
function upperOutline(points,u){
  let height=-Infinity;
  for(let k=1;k<points.length;k++){
    const [a,h]=points[k-1],[v,y]=points[k];
    if(u<Math.min(a,v)-1e-9||u>Math.max(a,v)+1e-9)continue;
    height=Math.max(height,Math.abs(a-v)<1e-9?Math.max(h,y):mix(h,y,(u-a)/(v-a)));
  }
  return height;
}
export function crownAt(cover,r,x,z){
  const across=Math.abs(z+r.cz),X=x+r.cx,end=r.ridgeHalf,ridge=-r.cz;
  const {width,rise,shape}=crownProfile(cover);
  let height=-Infinity;
  if(Math.abs(X)<=end&&across<=width){
    if(!cover.tile&&!cover.grass&&!cover.shell&&!cover.bark){
      height=r.height(x,ridge)+.077*(1-across/width);
    }else{
      const left=Math.max(r.left,-end-r.cx),right=Math.min(r.right,end-r.cx);
      const n=Math.max(1,Math.ceil((right-left)/(cover.grass?.22:cover.tile?.30:.42)));
      const f=(x-left)/(right-left)*n,frac=f>=n?1:f-Math.floor(f);
      const bell=.97+.03*frac;
      const ratio=upperOutline(shape,across/(width*bell));
      if(Number.isFinite(ratio))height=r.height(x,ridge)+.009+rise*ratio*bell;
    }
  }
  if(cover.type==='gardenTile'&&across<=.025){
    const sign=X<0?-1:1,endX=sign*end-r.cx,u=Math.abs(X)-end;
    if(u>=-.26&&u<=.024)
      height=Math.max(height,upperOutline(gardenCheek.map(([s,h])=>[s,r.height(endX+sign*s,ridge)+h]),u));
  }
  return height;
}

export function drawCrown(b,r,cover){
  const ridge=-r.cz;
  if(ridge<r.back||ridge>=r.front)return;
  const start=Math.max(r.left,-r.ridgeHalf-r.cx),end=Math.min(r.right,r.ridgeHalf-r.cx);
  if(end<=start)return;
  const {type,tile,grass,bark,shell,tones,finish}=cover, garden=type==='gardenTile';
  const {width,rise,shape}=crownProfile(cover);
  const n=Math.ceil((end-start)/(grass?.22:tile?.30:.42));
  for(let j=0;j<n;j++){
    const x=mix(start,end,j/n),v=mix(start,end,(j+1)/n);
    if(grass||tile||shell||bark){
      const tone=grass?'#746045':tones[j%tones.length],kind=grass?'quarryStone':garden?'gardenCeramic':finish;
      const point=(xx,k,f)=>{const [s,t]=shape[k];return [xx,r.height(xx,ridge)+.009+rise*t*f,ridge+width*s*f];};
      for(let k=1;k<shape.length;k++)b.face(kind,tone,[point(x,k-1,.97),point(v,k-1,1),point(v,k,1),point(x,k,.97)],{grain:'x',seed:j});
      for(const [xx,f] of [[x,.97],[v,1]])if(Math.abs(Math.abs(xx+r.cx)-r.ridgeHalf)<1e-5)
        b.face(kind,tone,shape.map((_,i)=>point(xx,i,f)));
      if(grass&&j%2===0)for(const s of [-1,1]){
        const p=t=>[x+.018,r.height(x,ridge)+.016+rise*t[1]+.01,ridge+s*width*t[0]];
        for(const seg of [[[.99,.03],[.69,.80]],[[.69,.80],[0,1]]])b.beam('rope','#928059',p(seg[0]),p(seg[1]),.019,.019);
      }
    }else for(const s of [-1,1]){
      const p=(xx,t)=>[xx,r.height(xx,ridge)+.077*(1-t),ridge+s*width*t];
      b.face('splitBoard',tones[j%tones.length],[p(x,0),p(x,1),p(v,1),p(v,0)],{grain:'x'});
    }
  }
  if(garden)for(const sign of [-1,1]){
    // A rising clay ridge cheek curls back towards the garden. The projection
    // is anchored in the stacked ridge; its profile is visible in silhouette.
    const endX=sign*r.ridgeHalf-r.cx;
    if(endX<r.left||endX>r.right)continue;
    const profile=gardenCheek;
    const point=(i,s)=>{const [u,h]=profile[i],x=endX+sign*u;return [x,r.height(x,ridge)+h,ridge+s*.025];};
    const panels=[[0,1,7,8],[1,2,5,6,7],[2,3,4,5]];
    for(const side of [-1,1])for(const panel of panels)
      b.face('gardenCeramic',side>0?'#5c8278':'#536f68',panel.map(i=>point(i,side)),{grain:'x'});
    for(let i=0;i<profile.length;i++){
      const next=(i+1)%profile.length;
      b.face('gardenCeramic','#6e9080',[point(i,-1),point(i,1),point(next,1),point(next,-1)]);
    }
  }
}
