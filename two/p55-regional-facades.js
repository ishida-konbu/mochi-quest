// A fixed half-bay sits beside every sliding leaf. All the regional screens
// use that same sill and lintel, leaving the door pocket and travel plane clear.
import {moulding,ellipse} from './p55-joinery.js';

function halfBay(builder,length,ink) {
  const width=length/2-.115, center=-length/4;
  const x=u=>center+(u-.5)*width;
  function board(u0,u1,lo,hi,z,depth,finish='planedWood',tint=ink,grain='x') {
    builder.box(finish,tint,[(x(u0)+x(u1))/2,(lo+hi)/2,z],
      [(u1-u0)*width,hi-lo,depth],{grain,bevel:Math.min(.005,depth*.10)});
  }
  function bar(a,b,thickness,depth,finish='planedWood',tint=ink){
    builder.beam(finish,tint,[x(a[0]),a[1],a[2]],[x(b[0]),b[1],b[2]],thickness,depth);
  }
  function stiles(lo,hi,count,thickness,depth,z,finish='planedWood',tint=ink) {
    const half=thickness/(2*width);
    for(let i=1;i<=count;i++){
      const u=i/(count+1);board(u-half,u+half,lo,hi,z,depth,finish,tint,'y');
    }
  }
  function lap(lo,hi,rows,finish,tints,offset=0) {
    const pitch=(hi-lo)/rows;
    for(let i=0;i<rows;i++){
      const bottom=lo+i*pitch,top=bottom+pitch+.008;
      // Each board overlaps the one below, exposing its lower drip edge.
      const contour=[[-.054+offset,bottom],[-.026+offset,top],[.018+offset,top],[.018+offset,bottom]];
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        builder.face(finish,tints[i%tints.length],[
          [x(0),contour[j][1],contour[j][0]],[x(1),contour[j][1],contour[j][0]],
          [x(1),contour[k][1],contour[k][0]],[x(0),contour[k][1],contour[k][0]]]);
      }
    }
  }
  function grille(lo,hi,count,rails,finish,tint) {
    stiles(lo,hi,count,.027,.037,-.018,finish,tint);
    for(let j=0;j<=rails;j++){
      const h=lo+(hi-lo)*j/rails;
      board(0,1,h-.018,h+.018,-.032,.034,finish,tint);
    }
  }
  return {builder,width,center,x,board,bar,lap,stiles,grille};
}

function roundOpening(p,d) {
  const bottom=.24,top=2.32,h=(top+bottom)/2+.10;
  const radius=Math.min(.53,p.width*(d.rank===1?.29:.38));
  const ring=ellipse(p.center,h,radius,radius,48);
  // Intersect the radial spokes with all four edges, including the corners.
  const angles=Array.from({length:48},(_,i)=>Math.PI*2*i/48);
  for(const xx of [-1,1])for(const yy of [bottom,top])angles.push((Math.atan2(yy-h,xx*p.width/2)+2*Math.PI)%(2*Math.PI));
  angles.sort((a,b)=>a-b);
  function edge(a,inner,z){
    const dx=Math.cos(a),dy=Math.sin(a);
    const reach=inner?radius:Math.min(p.width/(2*Math.max(1e-9,Math.abs(dx))),(dy>0?top-h:h-bottom)/Math.max(1e-9,Math.abs(dy)));
    return [p.center+reach*dx,h+reach*dy,z];
  }
  for(let i=0;i<angles.length;i++){
    const a=angles[i],b=angles[(i+1)%angles.length];
    for(const z of [-.045,.034]){
      const face=[edge(a,false,z),edge(b,false,z),edge(b,true,z),edge(a,true,z)];
      p.builder.face('limeWall','#e1d7be',z<0?face.reverse():face);
    }
    p.builder.face('planedWood','#866541',[edge(a,true,-.045),edge(b,true,-.045),edge(b,true,.034),edge(a,true,.034)]);
  }
  for(const z of [-.046,.034])moulding(p.builder,'planedWood','#9c7653',ring,z,.033,.018,true);
  // A diagonal lattice is clipped to the circle. No plaster exists behind it.
  for(const sign of [-1,1])for(let j=-1;j<=1;j++){
    const shift=j*radius*.52,span=Math.sqrt(radius**2-shift**2),s=Math.SQRT1_2;
    const at=t=>[p.center+(shift+t)*s,h+sign*(shift-t)*s,-.010+sign*.006];
    p.builder.beam('planedWood','#a17b55',at(-span),at(span),.020,.018);
  }
}
function palace(p,d){
  p.board(0,1,.21,1.40,0,.089,'limeWall','#dfd3b9');
  p.board(0,1,2.07,2.33,0,.089,'limeWall','#dfd3b9');
  p.grille(1.43,2.04,5+d.rank,1,'urushi','#9f5641');
  for(const h of [.34,1.41,2.07,2.25])p.board(0,1,h-.038,h+.038,-.010,.121,'urushi','#a8543d');
  for(const [a,b] of [[.04,.078],[.922,.96]])p.board(a,b,.21,2.33,0,.118,'urushi','#a75440','y');
}
function snow(p,d){
  p.lap(.22,1.27,5,'planedWood',['#957e65','#87745e','#a18a70'],-.090);
  p.board(0,1,1.27,2.28,-.067,.033,'washi','#d4c8a8');
  p.grille(1.26,2.30,2+(d.rank>2?1:0),2,'planedWood','#715f4d');
  for(const u of [.09,.91])p.bar([u,1.19,-.045],[u,.26,-.027],.052,.052,'planedWood','#816c53');
  // Taper the removable snow boards inward at the top of the guard.
  for(let i=0;i<3+d.rank;i++){
    const t=(i+.5)/(3+d.rank),h=.27+.82*t,z=.009-.017*t;
    p.board(.04,.96,h-.040,h+.040,z,.030,'planedWood',i%2?'#ab9271':'#958169');
  }
}
function coast(p,d){
  p.lap(.21,.97,4,'planedWood',['#a69779','#9c8e71','#b1a189']);
  for(const h of [.99,1.98,2.27])p.board(0,1,h-.032,h+.032,-.016,.096,'planedWood','#827356');
  p.stiles(.98,2.30,3,.05,.06,.008,'planedWood','#988569');
  // A drying net between two rails, with slack in the centre of the headline.
  const cols=7+d.rank,rows=6;
  const at=(i,j)=>{const u=i/cols,v=j/rows;
    return [.035+.93*u,1.01+.94*v-.105*Math.sin(Math.PI*u)*v,-.050-.032*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)];};
  for(let j=0;j<rows;j++)for(let i=0;i<=cols;i++){
    if((i+j)%2===0)for(const shift of [-1,1]){
      if(i+shift<0||i+shift>cols)continue;
      p.bar(at(i,j),at(i+shift,j+1),.012,.013,'rope','#867956');
    }
  }
  for(let i=0;i<cols;i++)p.bar(at(i,rows),at(i+1,rows),.022,.022,'rope','#9a885d');
  for(const i of [0,cols]){
    const u=at(i,rows)[0];
    p.bar(at(i,rows),[u,1.989,-.029],.022,.024,'rope','#9a885d');
    p.bar(at(i,0),[u,.986,-.035],.015,.016,'rope','#867956');
    // Both selvedges bind the outermost mesh to the corner lashing.
    for(let j=0;j<rows;j++)p.bar(at(i,j),at(i,j+1),.016,.018,'rope','#91805a');
  }
}
function storehouse(p,fireproof){
  const low=fireproof?.98:1.18;
  p.lap(.22,low,5,'planedWood',['#544e43','#686052','#5e574d']);
  p.board(0,1,low,1.56,0,.105,'limeWall','#ddd6c1');p.board(0,1,2.15,2.33,0,.105,'limeWall','#ddd6c1');
  for(const [a,b] of [[0,.14],[.86,1]])p.board(a,b,1.55,2.16,0,.105,'limeWall','#ddd6c1');
  const n=fireproof?7:4;
  for(let i=1;i<=n;i++){
    const u=.14+.72*i/(n+1),w=fireproof?.024:.018;
    p.board(u-w,u+w,1.55,2.16,0,.115,fireproof?'limeWall':'planedWood',fireproof?'#d1cab7':'#736352','y');
  }
  p.board(.11,.89,1.52,1.57,-.025,.12,'quarryStone','#909188');
}
function reedScreen(p,d,blind){
  const low=blind?.83:.70;
  p.lap(.21,low,3,'planedWood',['#b09871','#b7a17b']);
  const top=blind?1.94:2.21,rows=blind?13+d.rank:6+d.rank;
  for(let i=0;i<rows;i++){
    const h=low+(top-low)*(i+.5)/rows;
    p.board(.035,.965,h-.016,h+.016,-.012,.028,'culmSkin',i%3?'#baab7c':'#a8996d');
  }
  for(const u of [.085,.5,.915])p.bar([u,low,-.035],[u,2.28,-.035],.019,.018,'rope','#887756');
  p.board(0,1,2.22,2.29,0,.098,'planedWood','#917757');
}
function ferryRail(p,d){
  p.lap(.21,.66,3,'planedWood',['#ab977a','#a28f71']);
  p.grille(.67,1.04,6+d.rank,1,'planedWood','#917c60');
  // Keep a sightline from the ferry landing, below the light reed transom.
  for(let i=0;i<5;i++)p.board(0,1,1.91+i*.065,1.94+i*.065,0,.026,'rush','#b7a478');
  for(const u of [.09,.51,.91])p.bar([u,1.90,-.024],[u,2.26,-.024],.022,.029,'rope','#8b7854');
}
function shrineWeave(p,d){
  p.lap(.21,.56,2,'culmSkin',['#b6a67b','#9e926c']);
  const cols=6+d.rank,rows=9;
  for(let i=0;i<=cols;i++)for(let j=0;j<rows;j++){
    const u=i/cols,y=.57+1.69*j/rows,h=1.69/rows;
    if((i+j)%2===0)for(const k of [-1,1]){
      if(i+k<0||i+k>cols)continue;
      p.bar([u,y,-.011*k],[(i+k)/cols,y+h,-.011*k],.044,.016,'culmSkin',k>0?'#a39767':'#b5a878');
    }
  }
  p.board(0,1,2.24,2.31,0,.078,'culmSkin','#998961');
}
function farmhouse(p){
  p.board(0,1,.21,1.32,0,.102,'limeWall','#beac83');
  // Exposed split-bamboo laths under a vented daub gable panel.
  p.grille(1.32,2.29,8,4,'culmSkin','#aa9564');
  p.bar([.025,1.33,-.054],[.975,2.23,-.054],.052,.05,'planedWood','#8c7355');
}
function steamHouse(p){
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)p.board(i/4+.002,(i+1)/4-.002,.22+j*.15,.36+j*.15,0,.118,'quarryStone',(i+j)%2?'#98988a':'#aaa696');
  p.lap(.67,1.60,4,'planedWood',['#b79e79','#b7a283']);
  p.grille(1.60,2.30,4,3,'planedWood','#a58f70');
}
function framedOpening(p,d,region){
  const wood=region==='inari'?'urushi':'planedWood';
  const tone={inari:'#b35b43',autumn:'#937055',dawn:'#a18461',tsuruga:'#776747',ryugu:'#86a399',moon:'#a79772'}[region];
  p.lap(.21,region==='tsuruga'?1.39:.82,4,wood,[tone,tone]);
  if(region==='tsuruga'){
    p.grille(1.40,2.29,3,2,wood,tone);
    p.bar([.03,.25,-.063],[.96,1.33,-.063],.095,.043,wood,'#937959');
  }else if(region==='ryugu'){
    for(let i=0;i<9;i++){
      const a=i*Math.PI/8;
      p.bar([.5,.84,-.013],[.5+.47*Math.cos(a),1.04+1.05*Math.sin(a),-.013],.027,.031,'nacre','#c1c5ac');
    }
    p.board(0,1,2.16,2.29,0,.080,wood,tone);
  }else if(region==='moon'){
    p.board(0,.19,.82,2.30,0,.083,'limeWall','#b8a682');p.board(.81,1,.82,2.30,0,.083,'limeWall','#b8a682');
    p.grille(.82,2.29,3,3,'culmSkin','#b4a076');
  }else if(region==='autumn'){
    for(let i=0;i<4;i++){
      const u=i/4;
      p.bar([u,.83,-.009],[u+.25,1.5,-.009],.028,.024,wood,tone);
      p.bar([u+.25,1.5,-.009],[u,2.20,-.009],.028,.024,wood,tone);
      p.bar([u+.25,.83,.009],[u,1.5,.009],.028,.024,wood,tone);
      p.bar([u,1.5,.009],[u+.25,2.20,.009],.028,.024,wood,tone);
    }
    p.board(0,1,2.20,2.29,0,.082,wood,tone);
  }else if(region==='inari'){
    p.grille(.83,2.29,6+d.rank,2,wood,tone);
    p.board(0,1,1.64,1.74,0,.096,wood,'#9f4937');
  }else{
    p.grille(.83,2.29,3,1,wood,tone);
    for(const [u0,u1] of [[.03,.44],[.56,.97]])p.board(u0,u1,1.78,2.22,-.037,.045,'rush','#c6b280');
  }
}

export function regionalWallPanel(b,d,length,ink){
  const p=halfBay(b,length,ink);
  switch(d.region){
    case 'peach':roundOpening(p,d);break;
    case 'todaiji':palace(p,d);break;
    case 'snow':snow(p,d);break;
    case 'coast':coast(p,d);break;
    case 'market':case 'sakai':storehouse(p,d.region==='sakai');break;
    case 'river':ferryRail(p,d);break;
    case 'shrine':shrineWeave(p,d);break;
    case 'kyo':reedScreen(p,d,true);break;
    case 'terraces':farmhouse(p);break;
    case 'spring':steamHouse(p);break;
    case 'autumn':case 'inari':case 'dawn':case 'ryugu':case 'moon':case 'tsuruga':framedOpening(p,d,d.region);break;
    default:return false;
  }
  return true;
}
