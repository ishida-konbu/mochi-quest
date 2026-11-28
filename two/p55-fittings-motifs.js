import {moulding} from './p55-joinery.js';

// These pierced members occupy the space between the transom rails. Their
// curves are centre-lines of bent or sawn stock with a real front and back.
export function regionalTransom(b,name,x,left,width,sill,top,wood,ink){
  const height=top-sill,base=sill+.018,ceiling=top-.01;
  const strip=(points,thick=.021,kind=wood,color=ink,z=.101)=>
    moulding(b,kind,color,points,z,thick,.025);
  if(/朝日/.test(name)){
    const r=height*.56;
    const arc=Array.from({length:33},(_,i)=>{const a=Math.PI*i/32;return [x+r*Math.cos(a),base+r*Math.sin(a)];});
    strip(arc,.029,'planedWood','#bb8963');
    // The rays run from the arc to whichever rail or stile they meet first.
    for(let i=1;i<=9;i++){
      const a=Math.PI*i/10,cos=Math.cos(a),sin=Math.sin(a);
      const reach=Math.min((ceiling-base)/sin,(width*.50-.005)/Math.max(.0001,Math.abs(cos)));
      strip([[x+r*cos,base+r*sin],[x+reach*cos,base+reach*sin]],i%2?.017:.024);
    }
    return true;
  }
  if(/波|潮紋/.test(name)){
    const count=/透かし/.test(name)?3:2;
    const amplitude=height*.195;
    for(let band=0;band<3;band++){
      const middle=base+height*(.21+.265*band);
      const points=Array.from({length:count*24+1},(_,j)=>{
        const u=j/(count*24),a=u*count*Math.PI*2;
        return [left+width*u,middle+amplitude*(Math.sin(a)+.18*Math.sin(2*a))];
      });
      strip(points,band===0?.024:.019,wood,band===1?'#aa8965':ink);
    }
    // Uprights connect the crest and trough to the rails at alternating bays.
    for(let j=0;j<count;j++)for(const [phase,upper] of [[.25,true],[.75,false]]){
      const u=(j+phase)/count,y=base+height*(upper?.74:.21)+(upper?amplitude:-amplitude);
      strip([[left+width*u,y],[left+width*u,upper?ceiling:base]],.014);
    }
    return true;
  }
  if(/貝/.test(name)){
    const cells=3,span=width/cells,half=span*.45;
    for(let j=0;j<cells;j++){
      const mid=left+(j+.5)*span,hinge=[mid,base],rise=height*.88;
      const scallop=t=>{
        const a=Math.PI*(.08+.84*t),lobes=1-.057*Math.cos(t*10*Math.PI);
        return [mid+half*Math.cos(a)*lobes,base+rise*Math.sin(a)*lobes];
      };
      const outline=Array.from({length:41},(_,k)=>scallop(k/40));
      strip([hinge,...outline,hinge],.022,wood,'#8d9380');
      for(let k=1;k<5;k++){
        const end=scallop((k-.5)/4),near=[mid+(end[0]-mid)*.16,base+(end[1]-base)*.16];
        strip([near,end],.014,'nacre','#c7c8b1');
      }
      const crown=scallop(.5);
      strip([crown,[crown[0],ceiling]],.016);
    }
    return true;
  }
  if(/竹/.test(name)){
    // Split bamboo diagonals overlap on opposite sides of the centreline.
    const span=width/4;
    for(let i=0;i<4;i++){
      const l=left+i*span;
      strip([[l,base],[l+span,ceiling]],.024,'culmSkin','#ad9868',.090);
      strip([[l,ceiling],[l+span,base]],.021,'culmSkin','#bcab7e',.110);
      const mid=l+span*.5,y=(base+ceiling)/2;
      strip([[mid-.018,y-.026],[mid+.021,y+.026]],.010,'rope','#736346',.128);
    }
    return true;
  }
  if(/紅葉/.test(name)){
    for(let i=0;i<3;i++){
      const mid=left+width*(i+.5)/3,scale=Math.min(width*.145,height*.44),y=base+height*.42;
      const outline=[[0,-.63],[-.94,-.12],[-.53,.09],[-.88,.61],[-.31,.39],[-.43,.98],[-.11,.61],[0,1.20],[.14,.61],[.46,.98],[.31,.39],[.88,.61],[.53,.09],[.94,-.12],[0,-.63]];
      strip(outline.map(([u,v])=>[mid+scale*u,y+scale*v]),.016);
      strip([[mid,base],[mid,y],[mid,y+scale*1.14]],.013);
    }
    return true;
  }
  return false;
}

export function winterScreens(bar,d,x,left,inner,low,high,ink){
  const shelter=d.name.includes('風除室');
  const stormBoard=shelter||d.name.includes('板障子')||d.name.includes('風除け戸');
  const bottom=stormBoard?.79:low+.055,top=high-.035;
  const frame=stormBoard?'#957b61':'#aa9275',paper='#f1e7cd';
  // A pair of rebated sashes overlap at the meeting stiles; one runs in
  // the far groove. Both travel with this installed fitting's single pivot.
  for(let side=0;side<2;side++){
    const width=inner*.5+.038,cx=x+(side?1:-1)*(inner*.25-.019),z=side?.105:.064;
    const lo=cx-width/2,hi=cx+width/2;
    for(const u of [lo+.015,hi-.015])bar(u,(high+low)/2,.030,high-low,frame,'y',.031,z);
    for(const h of [low+.019,bottom,top])bar(cx,h,width,.037,frame,'x',.032,z);
    // In the winter vestibule, the kick panels shield the bottom of both
    // sashes. Their paper lights and recessed framing remain visible above.
    if(stormBoard)for(let i=0;i<5;i++){
      const u=lo+.027+(width-.054)*(i+.5)/5;
      bar(u,(bottom+low)/2,(width-.054)/5-.002,bottom-low-.036,ink,'y',.020,z,'planedWood',i);
    }
    bar(cx,(bottom+top)/2,width-.046,top-bottom-.019,paper,'y',.006,z,'screenPaper');
    for(let j=1;j<5;j++)for(const sign of [-1,1])
      bar(cx,bottom+(top-bottom)*j/5,width-.037,.019,ink,'x',.012,z+sign*.010);
    for(let j=1;j<=2;j++)for(const sign of [-1,1])
      bar(lo+width*j/3,(bottom+top)/2,.018,top-bottom,ink,'y',.014,z+sign*.011);
  }
}
