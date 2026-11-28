// Swept sections keep fibres, tool handles and joinery continuous through a
// bend. Arc-length UVs follow the surface; caps expose the cut ends.
import {Vector3} from './vendor/three.module.min.js';
const tau=Math.PI*2;
export function sweep(b,point,n,section,color,material,sides=8,endMaterial=material){
  const path=Array.from({length:n+1},(_,i)=>new Vector3(...point(i/n)));
  const up=new Vector3(0,1,0),prev=new Vector3(1,0,0);
  let oldRing,oldDist=0;
  for(let j=0;j<=n;j++){
    const t=j/n,center=path[j];
    const dir=path[Math.min(n,j+1)].clone().sub(path[Math.max(0,j-1)]).normalize();
    let wide=new Vector3().crossVectors(dir,Math.abs(dir.y)>.95?prev:up);
    if(wide.lengthSq()<.001)wide.crossVectors(dir,new Vector3(0,0,1));
    wide.normalize();
    const normal=new Vector3().crossVectors(wide,dir).normalize(),dims=section(t);
    const ring=Array.from({length:sides},(_,i)=>center.clone().addScaledVector(wide,Math.cos(i*tau/sides)*dims[0])
      .addScaledVector(normal,Math.sin(i*tau/sides)*dims[1]).toArray());
    if(j===0||j===n)b.face(endMaterial,color,j===0?ring.slice().reverse():ring);
    if(oldRing){
      const dist=oldDist+center.distanceTo(path[j-1]);
      for(let k=0;k<sides;k++){const next=(k+1)%sides;
        b.face(material,color,[oldRing[k],ring[k],ring[next],oldRing[next]],{uvs:[[oldDist*3,k/sides],[dist*3,k/sides],[dist*3,(k+1)/sides],[oldDist*3,(k+1)/sides]]});
      }
      oldDist=dist;
    }
    oldRing=ring;
  }
}
export function woodTool(b,form,wood){
  const cut='cutTimber',planed='planedWood',pale='#cfb28a';
  const rod=(a,z,section,color=wood)=>sweep(b,t=>a.map((v,i)=>v+(z[i]-v)*t),16,section,color,planed,10,cut);
  if(form==='mallet'){
    rod([-.24,.042,0],[.182,.065,0],t=>[.014+.006*Math.sin(t*Math.PI),.017+.005*Math.sin(t*Math.PI)]);
    rod([.164,.064,-.121],[.164,.064,.121],t=>{
      const r=.054+.008*Math.sin(Math.PI*t)-.005*Math.exp(-Math.min(t,1-t)*24);
      return [r,r*.96];
    },pale);
    b.box(cut,'#9c744c',[.163,.121,0],[.019,.006,.033],{bevel:.003});return;
  }
  if(form==='peg'){
    for(const side of [-1,1])rod([-.19,.032,side*.048],[.18,.032,side*.048],t=>{
      const r=.025-.011*t+.0055*Math.sin(Math.PI*Math.min(1,t*10))-.004*Math.exp(-((t-.22)**2)/.0015);
      return [r,r];
    });return;
  }
  if(form==='spoon'){
    sweep(b,t=>[-.147+.397*t,.028+.015*t-.012*Math.sin(t*Math.PI),.009*Math.sin(t*Math.PI)],20,
      t=>[.010+.013*t+.008*Math.exp(-((t-.90)**2)/.014),.006+.002*Math.sin(t*Math.PI)],wood,planed,10,cut);
    const pt=(u,v,back)=>{const a=u*tau,r=v*(1-.07*Math.cos(a)),x=-.182+.084*r*Math.cos(a),z=.052*r*Math.sin(a);
      return [x,.010+.027*v*v-.008*(back?1:0),z];};
    for(let k=0;k<7;k++)for(let j=0;j<42;j++)for(const back of [false,true]){
      const q=[[j,k],[j+1,k],[j+1,k+1],[j,k+1]].map(([j,k])=>pt(j/42,k/7,back));
      b.face(planed,pale,back?q.reverse():q);
      if(k===6&&!back)b.face(planed,pale,[pt(j/42,1,false),pt((j+1)/42,1,false),pt((j+1)/42,1,true),pt(j/42,1,true)]);
    }
    return;
  }
  if(form==='rest'){
    sweep(b,t=>[(t-.5)*.18,.025+.018*(2*t-1)**4,0],20,t=>[.045*(.88+.12*Math.sin(t*Math.PI)),.016+.009*(2*t-1)**2],wood,planed,10,cut);
  }
  const h=form==='rest'?.058:.014;
  for(const z of [-.023,.023])rod([-.257,h,z],[.244,h+.006,z+.011],t=>[.003+.006*t,.003+.006*t],pale);
}
// Frame with a lobed opening cut through its face, mitred at the corners.
export function offeringStand(b,wood){
  const sides=48,wall=.014,h=.22,half=.167,center=.127;
  function pt(side,u,inner,radial){
    const a=tau*u,c=Math.cos(a),s=Math.sin(a),out=Math.min(half/(Math.abs(c)||.0001),(s>0?h-center:center)/(Math.abs(s)||.0001));
    const hole=.054*(1+.18*Math.cos(3*a-Math.PI*.5));
    const x=radial*(out-hole)*c+hole*c,y=center+(radial*(out-hole)+hole)*s,z=half-inner*wall;
    return side===0?[x,y,z]:side===1?[z,y,-x]:side===2?[-x,y,-z]:[-z,y,x];
  }
  for(let side=0;side<4;side++)for(let j=0;j<sides;j++){
    for(const [a,c,e,g] of [[0,0,0,1],[1,0,1,1],[0,0,1,0]]){
      const q=[[j,a,c],[j+1,a,c],[j+1,e,g],[j,e,g]].map(([k,i,r])=>pt(side,k/sides,i,r));
      b.face('planedWood',wood,q,{grain:'y'});
    }
  }
  b.box('planedWood','#ccb28a',[0,.234,0],[.46,.028,.42],{grain:'x',bevel:.008});
  for(const i of [-1,1]){
    b.box('planedWood',wood,[i*.225,.261,0],[.014,.036,.418],{grain:'z',bevel:.003});
    b.box('planedWood',wood,[0,.261,i*.205],[.448,.036,.014],{grain:'x',bevel:.003});
  }
}
