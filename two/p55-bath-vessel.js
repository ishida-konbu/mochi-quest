// Coopered timber or cut masonry shares the installed vessel's physical
// polygon, water line, seat and step locations. All coordinates are metres.
export function tubShell(b,dim,lining,wood){
  const {x,z,rx,rz,lip,bottom,innerLip,innerFoot,outerFoot,sides,waterY}=dim;
  const stone=/石組|岩縁|石縁|石囲|庭園露天|紅葉の半露天|陶石/.test(lining.name);
  const iron=/五右衛門|鉄釜/.test(lining.name),unit=2*Math.PI/sides;
  const section=(a,scale,y)=>[x+rx*Math.sin(a)*scale,y,z+rz*Math.cos(a)*scale];
  const wallScale=y=>outerFoot+(1-outerFoot)*(y-.04)/(lip-.04);
  const innerScale=y=>innerFoot+(innerLip-innerFoot)*(y-bottom)/(lip+.015-bottom);
  const dry=stone?'quarryStone':iron?'forgedIron':'planedWood',wet=stone?'dampStone':iron?'forgedIron':'dampWood';
  const palette=stone?['#969988','#a8a69a','#919385','#a3a397']:iron?['#67655d','#625f56']:['#c4a478',wood,'#c9ab81','#bea17b'];
  for(let i=0;i<sides;i++){
    const a=unit*i,c=unit*(i+1),tone=palette[(i*13+Math.floor(i/5))%palette.length];
    const chord=Math.hypot(rx*(Math.sin(a)-Math.sin(c)),rz*(Math.cos(a)-Math.cos(c)));
    function strip(y0,r0,y1,r1,finish,tint,edge=0){
      const a0=a+edge,c0=c-edge;
      b.face(finish,tint,[section(a0,r0,y0),section(c0,r0,y0),section(c0,r1,y1),section(a0,r1,y1)],
        {uvs:[[y0/.72,0],[y0/.72,chord/.48],[y1/.72,chord/.48],[y1/.72,0]],seed:i});
    }
    // The main stave faces are set in from the two arrises. Each joint
    // has its own chamfer and light catch instead of a painted dark stripe.
    const inset=stone?.013:.0055;
    strip(.042,outerFoot,lip-.011,.999,dry,tone,inset);
    for(const [v,sgn] of [[a,1],[c,-1]]){
      const bevel=[section(v,.997,lip-.011),section(v+sgn*inset,.999,lip-.011),
        section(v+sgn*inset,outerFoot,.042),section(v,outerFoot-.003,.042)];
      b.face(dry,tone,bevel,{grain:'y',seed:i});
    }
    strip(lip-.011,.999,lip,1,dry,tone);
    strip(lip,1,lip+.009,.995,dry,tone);
    const top=[section(a,.995,lip+.009),section(c,.995,lip+.009),section(c,innerLip,lip+.015),section(a,innerLip,lip+.015)];
    b.face(stone||iron?dry:'cutTimber',tone,top,{uvs:[[.12,.17],[.88,.17],[.88,.54],[.12,.54]],seed:i});
    strip(lip+.015,innerLip,lip+.007,innerLip,dry,tone);
    strip(lip+.007,innerLip,waterY,innerScale(waterY),dry,tone);
    strip(waterY,innerScale(waterY),bottom,innerFoot,wet,tone);
    strip(.042,outerFoot,.006,outerFoot-.009,dry,tone);
    if(!stone&&!iron)for(const h of [.17,.52]){
      const wide=.038;
      strip(h-.004,wallScale(h)+.001,h,wallScale(h)+.007,'forgedIron','#736957');
      strip(h,wallScale(h)+.007,h+wide,wallScale(h+wide)+.007,'forgedIron','#807667');
      strip(h+wide,wallScale(h+wide)+.007,h+wide+.004,wallScale(h+wide)+.001,'forgedIron','#8a8172');
    }
  }
  // A cooper's floor consists of edge-joined boards trimmed to the vessel.
  // Reverse the lower arc so the top surface has an upward normal.
  b.face(wet,'#785f45',Array.from({length:sides},(_,i)=>section(i*unit,innerFoot+.003,bottom-.006)));
  const n=stone?8:14;
  for(let j=0;j<n;j++){
    const lo=-1+2*j/n+.001,hi=-1+2*(j+1)/n-.001,outline=[];
    for(const side of [-1,1])for(let k=0;k<7;k++){
      const t=side<0?k/6:1-k/6,u=lo+(hi-lo)*t;
      outline.push([x+rx*innerFoot*u,bottom,z+side*rz*innerFoot*Math.sqrt(1-u*u)]);
    }
    b.face(wet,palette[j%palette.length],outline.reverse(),{grain:'z',seed:j});
  }
  const plug=section(unit*.45,innerFoot*.78,bottom+.003);
  const top=Array.from({length:16},(_,i)=>[plug[0]+.056*Math.sin(2*Math.PI*i/16),plug[1],plug[2]+.056*Math.cos(2*Math.PI*i/16)]);
  b.face('forgedIron','#696456',top);
  for(let i=-1;i<=1;i++)b.box('forgedIron','#48483e',[plug[0]+i*.022,plug[1]+.001,plug[2]],[.007,.002,i?.060:.078]);
}

export function bambooSpout(b,start,end,radius){
  const dx=end[0]-start[0],dy=end[1]-start[1],dz=end[2]-start[2],len=Math.hypot(dx,dy,dz);
  const w=Math.hypot(dx,dz),side=w?[dz/w,0,-dx/w]:[1,0,0];
  const up=[-dy*dx/(len*(w||1)),w/len,-dy*dz/(len*(w||1))];
  if(!w)up.splice(0,3,0,0,1);
  const ring=(i,t,r)=>{const a=i*2*Math.PI/16;return start.map((p,j)=>p+t*(end[j]-p)+(side[j]*Math.cos(a)+up[j]*Math.sin(a))*r);};
  for(let i=0;i<16;i++){
    const panel=(t,r,v,q,kind,color)=>b.face(kind,color,[ring(i,t,r),ring(i+1,t,r),ring(i+1,v,q),ring(i,v,q)],{uvs:[[t*len,0],[t*len,.05],[v*len,.05],[v*len,0]],seed:i});
    panel(0,radius,1,radius,'culmSkin','#bba570');
    for(const t of len>.45?[.22,.61,.92]:[.22,.73]){
      panel(t,radius,t+.015,radius*1.13,'culmSkin','#9d8558');
      panel(t+.015,radius*1.13,t+.035,radius,'culmSkin','#ba9e63');
    }
    panel(1,radius,1,radius*.68,'culmCut','#d6b988');
    panel(1,radius*.68,.69,radius*.66,'culmSkin','#796444');
    b.face('culmCut','#68573c',[ring(i,.69,radius*.66),ring(i+1,.69,radius*.66),ring(i,.69,0)]);
  }
}
