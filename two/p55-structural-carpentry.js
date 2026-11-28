import {gardenBasinRadius} from './p5-build-catalog.js';
// Construction pieces in local metres. Walking planes and roof bearings use
// the dimensions shared with installationContacts and packagePlan.
const timber='#a38260', end='#b99771', stone='#98978a', tau=Math.PI*2;

function prism(b,section,y0,y1,finish,tint) {
  // Section is clockwise viewed from above (positive x toward positive z).
  const ring=y=>section.map(([x,z])=>[x,y,z]);
  const lower=ring(y0),upper=ring(y1);
  b.face(finish,tint,[...upper].reverse());
  b.face(finish,tint,lower);
  for(let i=0;i<section.length;i++){
    const j=(i+1)%section.length;
    b.face(finish,tint,[lower[i],upper[i],upper[j],lower[j]]);
  }
}
export function drawFloor(b,d,ink){
  const box=(p,s,mat,tint,grain='x',seed=0)=>b.box(mat,tint,p,s,{grain,seed,bevel:.004});
  for(const z of [-1.23,0,1.23])box([0,.043,z],[3.19,.118,.13],'planedWood',timber);
  for(const x of [-1.45,1.45])box([x,.071,0],[.12,.11,2.79],'planedWood',timber,'z');
  const clay=d.name.includes('土間'), mixed=d.name.includes('と');
  if(clay){
    const width=mixed?1.51:3.12,left=-1.56;
    box([left+width/2,.104,0],[width,.146,2.72],'limeWall','#b09a7d','z');
  }
  if(/畳|筵/.test(d.name)){
    // A staggered tatami bond keeps four adjoining corners from meeting.
    const mats=[[0,-.697,1.59,1.39],[-1.196,0,.792,2.786],[1.196,0,.792,2.786],[0,.697,1.59,1.39]];
    for(const [x,z,w,depth] of mats){
      const rotated=w>depth;
      box([x,.142,z],[w,.072,depth],'rush','#baa977',rotated?'x':'z');
      for(const sign of [-1,1]){
        const cx=rotated?x:x+sign*(w-.044)/2,cz=rotated?z+sign*(depth-.044)/2:z;
        box([cx,.175,cz],rotated?[w,.010,.043]:[.043,.010,depth],'noren','#787b61',rotated?'x':'z');
      }
    }
  }else if(!clay||mixed){
    const left=clay?-.049:-1.55,right=1.55,width=right-left,c=(right+left)/2;
    const bamboo=d.name.includes('竹'),slatted=bamboo||/すのこ/.test(d.name);
    const n=slatted?25:/広板/.test(d.name)?9:15,depth=2.72/n;
    for(let i=0;i<n;i++){
      const z=(i+.5)*depth-1.36,col=i%5===1?'#b39673':ink;
      if(bamboo){
        // Split culms expose the curved rind; both flattened halves sit on joists.
        const ends=[left,right],profile=[[-.49,-.018],[-.43,.006],[-.25,.022],[0,.027],[.25,.022],[.43,.006],[.49,-.018]];
        for(let k=1;k<profile.length;k++){
          const at=(x,j)=>[x,.15+profile[j][1],z+depth*profile[j][0]];
          b.face('culmSkin',i%3?'#aaa275':'#beae7b',[at(ends[0],k-1),at(ends[0],k),at(ends[1],k),at(ends[1],k-1)]);
        }
        for(const x of [-1.09,.18,1.21])box([x,.164,z],[.025,.030,depth*.86],'culmSkin','#979261','z');
      }else box([c,.145,z],[width,.07,depth-(slatted?.015:.003)],'planedWood',col,'x',i);
    }
  }
  for(const x of [-1.573,1.573])box([x,.132,0],[.05,.096,2.79],'planedWood',ink,'z');
  for(const z of [-1.378,1.378])box([0,.132,z],[3.108,.096,.042],'planedWood',ink);
}
export function drawBeam(b,d,L,ink){
  const depth=.16,endX=L*.5+.0225;
  // A housed scarf crosses the bearing away from the centre of the span.
  // Outline the two complementary cuts in the actual face, with grain running
  // independently down each piece. No coplanar overlay is required.
  const joint=L*.32,cut=[[joint-.15,2.36],[joint-.15,2.405],[joint+.13,2.445],[joint+.13,2.49]];
  // Triangulate convex trapezoidal strips rather than a concave scarf polygon.
  const panels=[
    [[-endX,2.36],cut[0],cut[1],[-endX,2.405]], [[-endX,2.405],cut[1],cut[2],[-endX,2.445]],
    [[-endX,2.445],cut[2],cut[3],[-endX,2.49]],
    [cut[0],[endX,2.36],[endX,2.405],cut[1]], [cut[1],[endX,2.405],[endX,2.445],cut[2]],
    [cut[2],[endX,2.445],[endX,2.49],cut[3]]];
  for(const sign of [-1,1])for(const [i,p] of panels.entries()){
    const q=p.map(([x,y])=>[x,y,sign*depth/2]);
    b.face('planedWood',i<3?ink:timber,sign>0?q:q.reverse(),{seed:i<3?0:1});
  }
  for(const [y,split] of [[2.36,cut[0][0]],[2.49,cut[3][0]]]){
    for(const [a,c,col] of [[-endX,split,ink],[split,endX,timber]]){
      const q=[[a,y,-.08],[a,y,.08],[c,y,.08],[c,y,-.08]];
      b.face('planedWood',col,y>2.4?q:q.reverse());
    }
  }
  for(const s of [-1,1]){
    const x=s*endX,face=[[x,2.36,-.08],[x,2.49,-.08],[x,2.49,.08],[x,2.36,.08]];
    b.face('cutTimber',end,s>0?face:face.reverse());
    b.box('planedWood',ink,[s*(L/2-.062),2.359,0],[.17,.043,.175],{bevel:.005});
  }
  for(const x of [joint-.079,joint+.057])for(const z of [-.081,.081])
    b.box('cutTimber','#735f45',[x,2.427,z],[.028,.030,.008],{bevel:.002});
}
export function drawRail(b,d,L,ink){
  const posts=[-L*.48,0,L*.48],box=(p,s,col=ink,grain='x')=>b.box('planedWood',col,p,s,{grain,bevel:.006});
  for(const x of posts){
    box([x,.438,0],[.100,.876,.10],ink,'y');
    box([x,.054,0],[.109,.104,.109],timber,'y');
  }
  for(const y of [.20,.76])box([0,y,0],[L-.045,.061,.058]);
  for(let i=0;i<2;i++){
    for(let k=1;k<5;k++){
      const x=posts[i]+(posts[i+1]-posts[i])*k/5;
      box([x,.477,0],[.037,.52,.037],ink,'y');
    }
  }
  // A continuous crowned handrail sheds rain and caps both post tenons.
  const section=[[-.058,.845],[-.058,.878],[-.035,.895],[0,.901],[.035,.895],[.058,.878],[.058,.845]];
  for(let k=0;k<section.length;k++){
    const j=(k+1)%section.length;
    const p=(x,i)=>[x,section[i][1],section[i][0]];
    b.face('planedWood',ink,[p(-L/2,k),p(-L/2,j),p(L/2,j),p(L/2,k)]);
  }
  for(const s of [-1,1]){
    const p=section.map(([z,y])=>[s*L/2,y,z]);
    b.face('cutTimber',end,s>0?p:p.reverse());
  }
}
export function drawSteps(b,d){
  for(let i=0;i<3;i++){
    const h=.08+(2-i)*.09,z=(i-1)*.24;
    b.box('quarryStone','#837e70',[0,(h-.03)/2,z],[1.105,h-.03,.223],{bevel:.009});
    const cuts=i%2?[-.57,-.24,.18,.57]:[-.57,-.12,.28,.57];
    for(let k=1;k<cuts.length;k++){
      const x=cuts[k-1]+.003,r=cuts[k]-.003;
      const corners=[[x+.02,z-.119],[r-.02,z-.119],[r,z-.10],[r,z+.095],[r-.030,z+.12],[x+.034,z+.12],[x,z+.092],[x,z-.10]];
      prism(b,corners,h-.037,h,'quarryStone',[stone,'#a8a397','#aca99c'][(i+k)%3]);
    }
  }
}
export function drawBasin(b,d){
  // Masonry is laid on a stepped foot. An inner wet band meets the water
  // plane exactly at its cut edge. The centre is closed under the water.
  const n=40,section=[[.028,.01],[.85,.01],[.90,.034],[.916,.086],[1.044,.107],[1.141,.205],[gardenBasinRadius,.317],[1.170,.346],[1.105,.350],[1.074,.314],[1.053,.270],[.96,.159],[.79,.096],[.028,.096]];
  const p=(i,j)=>[Math.sin(tau*i/n)*section[j][0],section[j][1],Math.cos(tau*i/n)*section[j][0]];
  for(let j=1;j<section.length;j++)for(let i=0;i<n;i++){
    const shade=j>=11?'#78817b':j<5?'#89887b':j===8?'#b6b2a4':stone;
    b.face(j>=11?'dampStone':'quarryStone',shade,[p(i,j-1),p(i+1,j-1),p(i+1,j),p(i,j)],{seed:i%3});
  }
  b.face('dampStone','#76807a',Array.from({length:n},(_,i)=>p(i,13)));
  const rim=Array.from({length:n},(_,i)=>[1.053*Math.sin(tau*i/n),.270,1.053*Math.cos(tau*i/n)]);
  for(let i=0;i<n;i++)b.face('gardenWater','#88aba5',[[0,.270,0],rim[i],rim[(i+1)%n]]);
}
