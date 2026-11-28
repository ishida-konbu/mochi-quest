// Installed head ties bear at 2.36 m on each of the two module axes. The
// shaped arms belong to the post, so a loose pillar still has a complete head.
const stone = '#a49d8f', endWood = '#866a4d';
const styles = {
  river:    ['willow',  '#a28a68', .185],
  shrine:   ['bamboo',  '#9a885e', .198],
  market:   ['store',   '#856c55', .178],
  spring:   ['spring',  '#b1956e', .248],
  terraces: ['barn',    '#9e815a', .225],
  coast:    ['boat',    '#8c765e', .205],
  snow:     ['snow',    '#9d896c', .270],
  autumn:   ['maple',   '#a47654', .177],
  moon:     ['reed',    '#ac9571', .178],
  dawn:     ['shore',   '#a18868', .208],
  kyo:      ['palace',  '#c0a37b', .198],
  peach:    ['pavilion','#976b57', .214],
  ryugu:    ['shell',   '#788b81', .230],
  todaiji:  ['hall',    '#a64d36', .230],
  inari:    ['inari',   '#b04c34', .215],
  tsuruga:  ['shipyard','#826e5c', .216],
  sakai:    ['merchant','#795f4c', .200],
};

function block(b, finish, tint, x, bottom, z, width, top, depth, grain='x', bevel=0) {
  b.box(finish,tint,[x,(top+bottom)/2,z],[width,top-bottom,depth],{grain,bevel});
}

// Ring radii are measured to the outside face or corner in metres. Flat
// square sections use four corners and keep precisely the collision width.
function turning(b, finish, tint, sides, rings, x=0, z=0) {
  const layer=([y,r])=>Array.from({length:sides},(_,i)=>{
    const a=(i+.5)*Math.PI*2/sides;
    return [x+Math.sin(a)*r,y,z+Math.cos(a)*r];
  });
  let last=layer(rings[0]);
  for (const ring of rings.slice(1)) {
    const next=layer(ring);
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      b.face(finish,tint,[last[i],last[j],next[j],next[i]],{grain:'y',seed:i});
    }
    last=next;
  }
  b.face(finish,tint,last);
}

// A real curved or stepped underside cut out of one timber, with continuous
// longitudinal grain and end grain on the exposed ends.
function arm(b, axis, tint, depth, sections, finish='planedWood') {
  const point=(u,y,v)=>axis==='x'?[u,y,v]:[-v,y,u];
  const cross=([u,under,over])=>[point(u,under,-depth/2),point(u,under,depth/2),
                                  point(u,over,depth/2),point(u,over,-depth/2)];
  let prev=cross(sections[0]);
  b.face('cutTimber',tint,prev,{grain:axis});
  for(const section of sections.slice(1)){
    const curr=cross(section);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      b.face(finish,tint,[prev[i],curr[i],curr[j],prev[j]],{grain:axis});
    }
    prev=curr;
  }
  b.face('cutTimber',tint,prev.reverse(),{grain:axis});
}

function saddle(b, axis, color, radius, bottom, top, depth) {
  const h=top-bottom;
  arm(b,axis,color,depth,[[-radius,bottom+h*.65,top],[-radius*.76,bottom+h*.52,top],
    [-radius*.49,bottom+h*.13,top],[-radius*.31,bottom,top],[radius*.31,bottom,top],
    [radius*.49,bottom+h*.13,top],[radius*.76,bottom+h*.52,top],[radius,bottom+h*.65,top]]);
}

function bracket(b, style, rank, w, tint) {
  const xSpan=(style==='pavilion'?.25:.235)+rank*.026;
  const red=style==='hall'?tint:'#a47a60';
  const highlight=style==='hall'?'#bd8967':'#af8866';
  // Each block sits on the arm beneath. The three upper bearing blocks
  // bring the tie to its common height, including the tips on the x axis.
  const bottom=rank<=2?2.14:2.035;
  const potTop=bottom+.099;
  turning(b,'planedWood',red,4,[[bottom,w*.54],[bottom+.038,w*.76],[potTop,w*.76]]);
  const armTop=rank<=2?2.294:2.214;
  saddle(b,'x',red,xSpan,potTop,armTop,w*.68);
  if(rank>=3) {
    saddle(b,'z',style==='pavilion'?'#8c7662':red,xSpan*.82,armTop,2.29,w*.61);
    for(const sign of [-1,1])
      block(b,'planedWood',highlight,0,2.29,sign*xSpan*.64,w*.65,2.36,w*.55,'z');
  }
  for(const offset of [-.74,0,.74]){
    // The centre block is already occupied by the second arm where they cross.
    const start=rank>=3&&offset===0?2.29:armTop;
    block(b,'planedWood',highlight,offset*xSpan,start,0,w*.57,2.36,w*.67);
  }
  return bottom;
}

function knees(b, axes, tint, width, reach, from, to) {
  for(const axis of axes)for(const s of [-1,1]){
    const a=axis==='x'?[s*width*.35,from,0]:[0,from,s*width*.35];
    const c=axis==='x'?[s*reach,to,0]:[0,to,s*reach];
    b.beam('planedWood',tint,a,c,width*.45,width*.48);
  }
}

function bamboo(b,rank,w,foot,top) {
  const r=w*.252;
  // Four split culms enclose the core. The shoulder and the binding shoes
  // clasp their outside faces without enlarging the free-standing footprint.
  for(const x of [-r,r])for(const z of [-r,r]){
    turning(b,'culmSkin','#998c5f',7,[[foot,r],[top,r*.91]],x,z);
    for(const y of [.49,1.19,1.84])turning(b,'culmSkin','#ada073',7,[[y,r*.96],[y+.016,r*1.065],[y+.035,r*.97]],x,z);
  }
  for(const y of [foot+.08,top-.105])
    turning(b,'rope','#897759',8,[[y,w*.620],[y+.035,w*.620]]);
  if(rank===2)block(b,'planedWood','#a48a64',0,foot,0,w*.55,top,w*.55,'y');
}

export function regionalPost(b,d,ink) {
  const settings=styles[d.region];
  if(!settings)return false;
  const [style,tint,foot]=settings, rank=d.rank, w=.14+.016*rank;
  const round=/丸/.test(d.name);
  // Previously placed pillars may stand directly on a deck or on exposed
  // ground. Their dressed pads seat on the original zero plane in both cases.
  const flatBase=['snow','boat','shipyard','merchant','store','barn'].includes(style);
  const plinthRadius=w*.5+(flatBase?.025:.043);
  const sides=flatBase?4:style==='pavilion'||style==='shell'?12:8;
  const rad=plinthRadius/Math.cos(Math.PI/sides);
  turning(b,'quarryStone',style==='snow'?'#8f8e80':stone,sides,
    [[0,rad],[foot*.45,rad],[foot*.76,rad*.96],[foot,rad*.86]]);
  const headReach=.175+.024*rank;
  let shaftTop=2.36;
  if(style==='pavilion'||style==='hall'){
    shaftTop=bracket(b,style,rank,w,tint);
  }else if(style==='boat'||style==='snow'||style==='shipyard'||style==='barn'){
    const snow=style==='snow',boat=style==='boat',ship=style==='shipyard';
    const radius=headReach+(boat?.065:snow?.042:0);
    const under=snow?2.112:ship?2.175:2.193;
    shaftTop=under+.004;
    if(boat||ship) {
      // A grown ship's knee sits on the windward side of the transverse
      // bearer. Its curved haunch replaces the common temple capital.
      const sections=[[-radius,under+.092,2.36],[-radius*.62,under+.062,2.36],
        [-w*.6,under,2.36],[w*.50,under,2.36],[radius*.67,under+.049,2.36],[radius,under+.085,2.36]];
      arm(b,'x',tint,w*.86,sections);
    }else block(b,'planedWood',tint,0,under,0,radius*2,2.36,snow?w:w*.77,'x',.006);
    if(snow||rank>=3)knees(b,ship?'z':'x',tint,w,radius*.86,snow?1.995:2.025,under+.066);
    if(ship&&rank>=3) {
      // A second ship timber across the post provides the Z-braces' seat.
      saddle(b,'z',tint,radius,2.175,2.358,w*.68);
    }
  }else if(style==='palace'||style==='shell'||style==='maple'||style==='willow'||style==='shore'){
    const axis=style==='shore'?'z':'x';
    const under=style==='shell'?2.123:style==='palace'?2.177:2.224;
    shaftTop=under+.001;
    const reach=headReach+(style==='palace'&&rank>=3?.066:0);
    saddle(b,axis,tint,reach,under,2.36,w*.82);
    if((style==='shell'||style==='maple')&&rank>=3)
      saddle(b,axis==='x'?'z':'x',style==='shell'?'#91a095':ink,reach*.73,under+.032,2.358,w*.57);
  }else if(style==='merchant'||style==='store'||style==='inari'){
    shaftTop=style==='inari'?2.266:2.203;
    const finish=style==='inari'?'urushi':'planedWood';
    block(b,finish,tint,0,shaftTop,0,headReach*2,2.36,w*.79,'x',.005);
    if(style==='merchant'&&rank>=3){
      // Kashime wedges pin the merchant's deep tenoned cross head.
      for(const s of [-1,1])block(b,'cutTimber',endWood,s*w*.62,2.224,s*w*.40,.025,2.296,.016);
    }
    if(style==='inari') {
      block(b,'urushi','#6b5041',0,2.323,0,w*1.17,2.358,w*1.12,'z',.005);
    }
  }else{
    shaftTop=2.276;
    const reach=style==='reed'?w*.67:style==='bamboo'?headReach*.93:headReach*.83;
    saddle(b,style==='spring'?'z':'x',tint,reach,shaftTop,2.36,w*.80);
  }
  if(style==='bamboo'&&rank<=3) {
    bamboo(b,rank,w,foot,shaftTop);
  }else if(round||(style==='hall'&&rank>=3)||(style==='pavilion'&&rank>=3)||style==='shell'&&rank>=3){
    const bulge=style==='hall'?1.07:1;
    turning(b,style==='hall'||style==='inari'?'urushi':'planedWood',tint,12,
      [[foot,w*.494],[foot+.43,w*.5*bulge],[shaftTop,w*.471]]);
  }else{
    const finish=style==='inari'||style==='hall'?'urushi':'planedWood';
    block(b,finish,tint,0,foot,0,w,shaftTop,w,'y',style==='merchant'?.013:.007);
  }
  if(style==='inari'){
    const height=foot+.095+.015*rank;
    turning(b,'urushi','#50463e',round?12:4,[[foot,w*(round?.515:.724)],[height,w*(round?.515:.724)]]);
  }
  if((style==='store'||style==='shipyard'||style==='willow')&&rank>=3){
    // Only the cut end and its wedging key protrude through the through-post.
    for(const s of [-1,1]){
      block(b,'cutTimber',endWood,0,2.103,s*w*.50,w*.38,2.163,.014,'z');
      block(b,'planedWood',ink,0,2.147,s*(w*.5+.009),w*.46,2.168,.014);
    }
  }
  return true;
}
