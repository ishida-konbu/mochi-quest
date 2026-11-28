// Work surfaces around the central cook's mat, in installation-local metres.
export function kitchenStations(d){
  const {rank,width,depth}=d;
  if(rank===1)return [];
  const stations=[{x:0,z:-depth/2+.20,w:Math.min(2.8,width*.48),d:.34,h:.79,job:'prepare'}];
  if(rank>=3)stations.push({x:width/2-.33,z:.22,w:.52,d:Math.min(2.5,depth*.42),h:.73,job:'wash'});
  if(rank>=4)stations.push({x:-width/2+.35,z:.12,w:.55,d:Math.min(2.5,depth*.43),h:1.22,job:'dry'});
  if(rank===5)stations.push({x:-width*.26,z:depth/2-.42,w:width*.33,d:.63,h:.77,job:'serve'});
  return stations;
}
const tau=2*Math.PI;

function washTub(b,cx,cy,cz,filled){
  const sides=28,ring=(a,r,h)=>[cx+r*Math.cos(a),cy+h,cz+r*Math.sin(a)];
  const stave=[[.146,.024],[.158,.025],[.200,.201],[.201,.218],[.195,.223],[.185,.223],[.181,.217],[.146,.052],[.140,.046]];
  const natural=['#c1a278','#b99b73','#c6ab84','#b89b75'];
  for(let j=0;j<sides;j++){
    const a=tau*j/sides,c=tau*(j+1)/sides;
    for(let k=0;k<stave.length-1;k++){
      const [r0,y0]=stave[k],[r1,y1]=stave[k+1];
      b.face(k===4?'cutTimber':k>=5?'dampWood':'planedWood',natural[j%4],[ring(a,r0,y0),ring(c,r0,y0),ring(c,r1,y1),ring(a,r1,y1)],
        {uvs:[[0,0],[0,.24],[1,.24],[1,0]],seed:j});
    }
    b.face('dampWood','#bda179',[[cx,cy+.046,cz],ring(a,.142,.046),ring(c,.142,.046)]);
    for(const [r,h] of [[.170,.072],[.194,.171]])for(let row=0;row<2;row++){
      const lo=h+.005*row;
      b.face('culmSkin',row?'#aa8d5e':'#96794c',[ring(a,r,lo),ring(c,r,lo),ring(c,r+.0016,lo+.005),ring(a,r+.0016,lo+.005)]);
    }
    if(filled)b.face('gardenWater','#98ada0',[[cx,cy+.161,cz],ring(a,.171,.161),ring(c,.171,.161)]);
  }
}
function workTray(b,x,y,z,w,d,serving){
  const material=serving?'urushi':'culmSkin',tint=serving?'#805949':'#ab8759';
  const ring=(u,k,h)=>{
    const a=tau*u,c=Math.cos(a),s=Math.sin(a);
    return [x+.5*w*k*Math.sign(c)*Math.abs(c)**.26,y+h,z+.5*d*k*Math.sign(s)*Math.abs(s)**.26];
  };
  const profile=[[0,.020],[.89,.020],[.96,.043],[.976,.060],[1,.061],[.997,.053],[.953,.025],[.893,.010],[.77,.009],[.76,.002]];
  for(let j=0;j<36;j++)for(let i=1;i<profile.length;i++){
    const [lo,yl]=profile[i-1],[hi,yh]=profile[i],a=j/36,c=(j+1)/36;
    const pts=[ring(a,lo,yl),ring(c,lo,yl),ring(c,hi,yh),ring(a,hi,yh)];
    if(!lo)pts.splice(1,1);
    b.face(i===1&&!serving?'rush':material,i===1?'#ccb38a':tint,pts,i===1?{}:{uvs:[[a*2,0],[c*2,0],[c*2,.24],[a*2,.24]]});
  }
}
export function drawKitchenStations(b,d,ink){
  const timber=(at,size,col=ink,grain='x',finish='planedWood')=>b.box(finish,col,at,size,{grain,bevel:.007});
  for(const s of kitchenStations(d)){
    const {x,z,w,h,job}=s,depth=s.d;
    const X=w/2-.058,Z=depth/2-.048,lower=job==='dry'?h*.49:.19;
    for(const u of [-1,1])for(const v of [-1,1]){
      const px=x+u*X,pz=z+v*Z;
      timber([px,(h-.018)/2,pz],[.073,h-.018,.073],'#967554','y');
      for(const hy of [h-.074,lower-.042])timber([px,hy,pz+v*.038],[.018,.014,.006],'#785c42','x','cutTimber');
    }
    for(const y of [h,lower]){
      for(const side of [-1,1]){
        timber([x,y-.060,z+side*Z],[w-.104,.083,.032],'#9c7b56');
        timber([x+side*X,y-.060,z],[.035,.074,depth-.092],'#a38562','z');
      }
      const n=job==='dry'&&y===h?9:5;
      for(let i=0;i<n;i++)timber([x,y,z+(i-(n-1)/2)*depth/n],[w,.047,depth/n-(job==='dry'?.014:.003)]);
    }
    if(job==='wash')for(const side of [-1,1])washTub(b,x,h+.003,z+side*depth*.24,side===1);
    else for(const side of [-1,1]){
      const cx=x+(job==='dry'?0:side*w*.23),cz=z+(job==='dry'?side*depth*.23:0);
      workTray(b,cx,h+.023,cz,job==='dry'?w*.74:w*.38,job==='dry'?depth*.37:depth*.76,job==='serve');
    }
  }
}
