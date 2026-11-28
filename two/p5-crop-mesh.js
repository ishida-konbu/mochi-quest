// Small indexed patches let the midrib, folded blade, grain and bark catch different light.
import * as T from './vendor/three.module.min.js';

export class CropSurface {
  constructor(){this.positions=[];this.colors=[];this.uvs=[];this.indices=[];}
  patch(across,along,point,color) {
    const first=this.positions.length/3, paint=new T.Color(color);
    for(let j=0;j<=along;j++) for(let i=0;i<=across;i++){
      const u=i/across,v=j/along,[x,y,z,ink=1]=point(u,v);
      this.positions.push(x,y,z);this.colors.push(paint.r*ink,paint.g*ink,paint.b*ink);this.uvs.push(u,v);
      if(i&&j){const n=first+j*(across+1)+i;this.indices.push(n-across-2,n-1,n,n-across-2,n,n-across-1);}
    }
  }
  geometry(){
    const g=new T.BufferGeometry();
    for(const [key,values,stride] of [['position',this.positions,3],['color',this.colors,3],['uv',this.uvs,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(values,stride));
    g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
}

const tau=2*Math.PI;
const green=['#879757','#687c48','#99a568','#74894e'];
const straw=['#bfa35b','#b5a253','#c3ab68','#a6a15c'];
function blade(mesh,origin,angle,length,width,lift,fall,tint,shape='lance') {
  const [x,y,z]=origin,s=Math.sin(angle),c=Math.cos(angle);
  mesh.patch(2,6,(u,v)=>{
    const mid=2*u-1,lobe=shape==='mugwort'?1-.66*Math.abs(Math.sin(v*3*Math.PI)):1;
    const radius=width*Math.sin(Math.PI*v)**.76*lobe+.0004;
    const bend=length*(.35*v+.65*v*v);
    return [x+s*bend+c*mid*radius,y+lift*v-fall*v*v-Math.abs(mid)*radius*.36,z+c*bend-s*mid*radius,
      .79+.16*v+.11*(1-Math.abs(mid))];
  },tint);
}
function cane(mesh,from,to,r1,r2,tint) {
  const a=new T.Vector3(...from),b=new T.Vector3(...to),axis=b.clone().sub(a).normalize();
  const side=new T.Vector3().crossVectors(axis,new T.Vector3(0,0,1)).normalize();
  const back=new T.Vector3().crossVectors(axis,side);
  mesh.patch(6,1,(u,v)=>{
    const phi=tau*u,r=r1+(r2-r1)*v;
    const p=a.clone().lerp(b,v).addScaledVector(side,r*Math.cos(phi)).addScaledVector(back,r*Math.sin(phi));
    return [p.x,p.y,p.z,.9+.1*Math.cos(phi)];
  },tint);
}
function kernel(mesh,x,y,z,w,h,angle,color,crease=0) {
  const s=Math.sin(angle),c=Math.cos(angle);
  mesh.patch(6,4,(u,v)=>{
    const phi=u*tau,r=Math.sin(v*Math.PI),groove=1-crease*Math.max(0,Math.cos(phi*2))**8;
    return [x+w*r*Math.cos(phi)*groove+s*h*.29*v,y+h*(v-.5),z+w*.78*r*Math.sin(phi)+c*h*.29*v,
      .81+.18*r+.10*Math.cos(phi)];
  },color);
}
function orchard(mesh,id,stage) {
  const f=[.24,.43,.66,.84,1][stage],trunk=[0,f*.82,0];
  cane(mesh,[0,-.018,0],trunk,.051*f,.025*f,'#796047');
  for(let i=0;i<7;i++) {
    const a=i*2.39996,s=Math.sin(a),c=Math.cos(a);
    const y=(.43+i*.057)*f, reach=(.74-i*.043)*f;
    const elbow=[s*reach*.45,y+.20*f,c*reach*.45],end=[s*reach,y+(.24+i*.047)*f,c*reach];
    cane(mesh,[0,y,0],elbow,.022*f,.014*f,'#806b51');cane(mesh,elbow,end,.014*f,.004*f,'#8e7858');
    for(let k=0;k<4;k++){
      const t=.27+k*.21,base=end.map((p,j)=>elbow[j]+t*(p-elbow[j]));
      const branch=a+(k%2?1:-1)*.98,tip=[base[0]+.14*f*Math.sin(branch),base[1]+.075*f,base[2]+.14*f*Math.cos(branch)];
      cane(mesh,base,tip,.007*f,.002*f,'#938059');
      for(let j=0;j<3;j++) blade(mesh,tip,branch+j*2.25,(id==='peachFruit'?.23:.16)*f,
        (id==='peachFruit'?.028:.052)*f,.077*f,.13*f,green[(i+k+j)%4]);
      if(stage>=3 && k===2){
        const r=(stage===3?.039:.069)*f,fy=tip[1]-r;
        const color=stage===3?'#a5aa61':id==='peachFruit'?'#daa08a':id==='yuzu'?'#ceaa49':'#9c9b55';
        kernel(mesh,tip[0],fy,tip[2],r,r*2,a,color,id==='peachFruit'?.22:.04);
        if(id==='chestnut')for(let n=0;n<18;n++){
          const b=n*2.4,dy=2*(n+.5)/18-1,rr=Math.sqrt(1-dy*dy),normal=[Math.cos(b)*rr,dy,Math.sin(b)*rr];
          const start=normal.map((q,j)=>[tip[0],fy,tip[2]][j]+r*q*.93);
          cane(mesh,start,start.map((p,j)=>p+normal[j]*r*.32),.006,.0004,'#aaa56a');
        }
      }
    }
  }
}
function cereal(mesh,id,stage,h,distant) {
  const ripe=stage>=3,millet=id==='millet';
  for(let j=0;j<(stage===0?3:6);j++){
    const a=j*2.39996;
    blade(mesh,[0,j*.032*h,0],a,(.14+.028*j)*h,.027*h,(.98-j*.06)*h,.27*h,(ripe?straw:green)[j%4]);
  }
  if(!ripe)return;
  for(let stalk=0;stalk<(distant?1:3);stalk++){
    const angle=stalk*2.39996,dx=.11*h*Math.sin(angle),dz=.11*h*Math.cos(angle);
    const tip=[dx,h*(.87+.043*stalk),dz];cane(mesh,[0,0,0],tip,.010*h,.005*h,'#a8a260');
    const color=id==='brownRice'?'#b59761':millet?'#c5a654':'#d3ba77';
    for(let k=0;k<5;k++){
      const t=k/5,cp=[tip[0]+t*.20*h*Math.sin(angle+.62),tip[1]+(.16*t-.34*t*t)*h,dz+.20*t*h*Math.cos(angle+.62)];
      const q=(k+1)/5,next=[tip[0]+q*.20*h*Math.sin(angle+.62),tip[1]+(.16*q-.34*q*q)*h,dz+.20*q*h*Math.cos(angle+.62)];
      cane(mesh,cp,next,.005*h,.003*h,'#b29b5c');
      for(let n=0;n<(distant?1:3);n++){
        const dx=.033*(n-1)*h,dz=.022*Math.cos(k+n)*h;
        const end=[cp[0]+dx,cp[1]-(.028+n*.011)*h,cp[2]+dz];
        cane(mesh,cp,end,.002*h,.001*h,'#baaa70');
        if(distant) blade(mesh,end,k,.036*h,.016*h,0,.066*h,color);
        else kernel(mesh,end[0],end[1]-.019*h,end[2],(millet?.020:.0135)*h,(millet?.057:.050)*h,k,color);
      }
    }
  }
}
export function cropPlantGeometry(id,stage,distant=false) {
  const mesh=new CropSurface(),h=[.13,.29,.49,.73,.84][stage];
  if(['peachFruit','chestnut','yuzu'].includes(id)) orchard(mesh,id,stage);
  else if(['rice','brownRice','millet'].includes(id)) cereal(mesh,id,stage,h,distant);
  else {
    const herb=id==='herb';
    cane(mesh,[0,0,0],[.033*h,h*.85,0],.012*h,.003*h,'#788559');
    for(let j=0;j<3+stage*2;j++){
      const a=j*2.39996,y=(.09+j*.062)*h;
      blade(mesh,[y*.039,y,0],a,h*(.37-.013*j),h*(herb?.091:.081),h*.20,h*.24,green[j%4],herb?'mugwort':'lance');
      if(!herb && stage>=3 && j%3===1){
        const x=.09*h*Math.sin(a),z=.09*h*Math.cos(a);
        cane(mesh,[0,y,0],[x,y+.04*h,z],.006*h,.003*h,'#7d8653');
        kernel(mesh,x,y-.02*h,z,.022*h,.136*h,a,stage===4?'#897352':'#9caa68');
      }
    }
  }
  const g=mesh.geometry();g.name='crop/'+id+'/'+stage;return g;
}
