import {doorRise} from './p55-door-track.js';
import {moulding,ellipse,petalWheel,fingerPull} from './p55-joinery.js';

import {regionalTransom,winterScreens} from './p55-fittings-motifs.js';

export function drawPanel(b,d,record,L,ink){
  const x=record.open?-L*.25:L*.25,w=L*.5-.14;
  const inner=w-.122,left=x-inner/2,low=.256,high=2.095+doorRise,z=.089;
  const wood=/朱/.test(d.name)?'urushi':'planedWood',dark=/朱/.test(d.name)?'#a84937':'#977455';
  const bar=(u,y,width,h,tint=dark,grain='x',depth=.055,offset=z,finish=wood,seed=0)=>
    b.box(finish,tint,[u,y,offset],[width,h,depth],{grain,bevel:Math.min(.004,width*.065,h*.065),seed});
  for(const s of [-1,1]){
    bar(x+s*(w/2-.0305),1.181+doorRise/2,.061,1.964+doorRise,dark,'y',.082);
    for(const h of [.232,2.126+doorRise])bar(x+s*(w/2-.028),h,.032,.022,ink,'x',.085,z,'cutTimber');
  }
  for(const h of [.226,2.126+doorRise])bar(x,h,inner,.062,dark,'x',.079);
  const winter=/二重障子|二重板障子|風除室|二重風除け戸/.test(d.name);
  const paper=/障子|紙|襖/.test(d.name);
  const blind=/簾|蔀/.test(d.name),woven=/竹編|草編|編枝|網代|四つ目/.test(d.name);
  const solid=/板戸|板扉|蔵戸|土戸|風除け二枚|耐風二枚|風除室/.test(d.name)&&!d.name.includes('格子')&&!winter;
  const opening=/透かし|組子|桜紋|花形|月形窓|波格子|潮紋|几帳/.test(d.name);
  const transom=opening?(/朝日|波|貝/.test(d.name)?1.45:1.61):high;
  const lower=/腰/.test(d.name)?.70:low;
  const panel=(bottom,top,n,finish=wood)=>{
    for(let i=0;i<n;i++)bar(left+inner*(i+.5)/n,(top+bottom)/2,inner/n-.002,top-bottom,
      i%3===1?ink:dark,'y',.061,z,finish,i);
  };
  if(winter){
    winterScreens(bar,d,x,left,inner,low,high,ink);
  }else if(solid){
    if(d.name.includes('土戸'))bar(x,(low+high)/2,inner,high-low,'#d1c4ac','y',.075,z,'limeWall');
    else panel(low,d.name.includes('風抜き')?1.69:high,d.name.includes('一枚')?1:5);
    for(const h of [.45,1.74])bar(x,h,inner,.072,ink,'x',.041,.056);
  }else{
    if(lower>low)panel(low,lower,5);
    if(paper){
      bar(x,(lower+transom)/2,inner,transom-lower,'#faf0d5','y',.009,.082,'screenPaper');
      if(d.name.includes('襖')){
        for(const v of [left+.025,left+inner-.025])bar(v,1.17,.024,1.78,'#a69975','y',.015,.093,'silk');
      }
    }
    if(!d.name.includes('襖')){
      const n=blind||woven?20:6, uprights=blind?2:woven?9:4;
      for(let j=1;j<n;j++){
        const y=lower+(transom-lower)*j/n;
        bar(x,y,inner,blind?.057:woven?.029:.022,woven||blind?'#b39766':ink,'x',.024,.10,woven||blind?'culmSkin':wood);
      }
      for(let j=1;j<=uprights;j++){
        const u=left+inner*j/(uprights+1);
        bar(u,(lower+transom)/2,blind?.012:woven?.023:.021,transom-lower,blind?'#8e7653':ink,'y',.031,.102,blind?'rope':wood,j);
      }
    }
    if(opening){
      bar(x,transom,inner,.051,ink,'x',.066);
      const cy=(transom+high)/2,span=high-transom-.055,rad=Math.min(inner*.16,span*.47);
      const regional=regionalTransom(b,d.name,x,left,inner,transom,high,wood,ink);
      if(!regional && /桜|花|桃/.test(d.name)){
        for(let i=-1;i<=1;i++){
          const mid=x+i*inner*.32;
          petalWheel(b,wood,ink,mid,cy,.103,rad);
          const top=cy+rad*.90;
          bar(mid,(top+high)/2,.017,high-top,ink,'y',.027,.103);
          for(const sign of [-1,1]){
            const u=mid+sign*rad*Math.sin(Math.PI/5),y=cy-rad*.79;
            moulding(b,wood,ink,[[u,y],[u+sign*.034,transom+.019]],.103,.014,.027);
          }
        }
      }else if(!regional && /月/.test(d.name)){
        moulding(b,wood,ink,ellipse(x,cy,rad,rad,40),.103,.024,.033,true);
        for(const sign of [-1,1])bar(x+sign*(inner*.25+rad*.5),cy,inner*.5-rad,.022,ink);
      }else if(!regional){
        for(let i=0;i<6;i++){
          const a=left+inner*i/6,c=left+inner*(i+1)/6;
          moulding(b,wood,ink,[[a,cy],[(a+c)/2,cy+span*.50],[c,cy],[(a+c)/2,cy-span*.50]],.103,.015,.033,true);
        }
      }
    }
  }
  const grip=x+w*.37;
  // A stile under the cup transfers pulling force to the lower middle rail.
  if(!solid)bar(grip,(low+transom)/2,.052,transom-low,dark,'y',.058,.094);
  bar(grip,.94,.084,.223,dark,'y',.092,.086);
  for(const [depth,side] of [[.147,1],[.025,-1]])fingerPull(b,grip,.94,depth,side);
}
