import * as T from './vendor/three.module.min.js';
import {doubleSasa} from './p55-sasa-walnut.js';
import { FOOD_COLOR } from './p5-cooking-patterns.js';

const tau=Math.PI*2;
export const moonCakes=[[-.064,.051,.043],[.065,.052,.043],[0,.050,-.067],[0,.129,.004]];
export const isMoonStack=r=>r.stages?.some(s=>s.techniqueId==='moon.moonStack');
// Both the pressed grains and the skin use the same swept rice strands.
export function twistSurface(side,u,angle) {
  const a=u*1.24*tau+side*Math.PI,cs=Math.cos(a),sn=Math.sin(a);
  const taper=Math.max(0,Math.sin(Math.PI*u))**.34,r=.044*taper;
  const tangent=new T.Vector3(.36,-.032*1.24*tau*sn,.032*1.24*tau*cs).normalize();
  const normal=new T.Vector3(0,cs,sn),across=new T.Vector3().crossVectors(tangent,normal);
  return new T.Vector3((u-.5)*.36,.068+.032*taper*cs,.032*taper*sn)
    .addScaledVector(normal,r*Math.cos(angle)).addScaledVector(across,r*Math.sin(angle)).toArray();
}
export function twistGrainPoint(u,angle,mixed) {
  const side=mixed || Math.cos(u*1.24*tau)<0 ? 1 : 0;
  const a=u*1.24*tau+side*Math.PI;
  const upper=Math.atan2(-.36*Math.sin(a)/Math.hypot(.36,.032*1.24*tau),Math.cos(a));
  return twistSurface(side,u,upper+.62*Math.sin(angle));
}
function milletStack(form,patch){
  for(const [n,[cx,cy,cz]] of moonCakes.entries()){
    const at=(a,v)=>{
      const lat=Math.PI*(v-.5),rim=Math.cos(lat),rise=Math.sin(lat);
      const irregular=1+.018*Math.cos(3*a+n)*rim+.012*Math.sin(5*a+n);
      return [cx+.071*rim*Math.cos(a)*irregular,Math.max(.002,cy+.052*rise),cz+.066*rim*Math.sin(a)*irregular];
    };
    patch(form,'rice',40,20,(u,v)=>at(tau*u,v),n%2?'#dfc58c':'#e6d199');
    for(let j=0;j<29;j++){
      const a=j*2.39996+n,v=.22+.69*((j*.61803+n*.32)%1),pt=at(a,v);
      form.oval(pt,[.0021,.0014,.0016],j%3?'#c5a365':'#f3e1b3',[0,a,.3],'rice');
    }
  }
}
export function regionalSurface(form,r,p,patch,tieForm=form){
  const ops=new Set(r.stages.map(s=>s.operation)), outer=r.fillings.find(f=>f.placement==='outer');
  if(outer?.id==='friedTofu'){
    // Gather the porous sheet around a swollen lower pocket. The pleats
    // converge on a narrow neck and flare again at the open, folded mouth.
    const knots=[[0,.42],[.065,.74],[.23,.98],[.43,1],[.60,.80],[.72,.46],[.772,.30],[.81,.33],[.91,.43],[1,.51]];
    function shape(a,v){
      let i=1;while(i<knots.length-1&&v>knots[i][0])i++;
      const [lo,ra]=knots[i-1],[hi,rb]=knots[i];
      // The bag is a square-cut sheet. It rounds out around the rice and
      // turns into four loose, folded corners above the narrow tie.
      const t=(v-lo)/(hi-lo),radius=T.MathUtils.lerp(ra,rb,t);
      const gathering=T.MathUtils.smoothstep(v,.38,.78);
      const folds=.034*Math.cos(a*5+v*2)+(.018+.12*gathering)*Math.cos(a*9+.7*Math.sin(3*a)+v);
      const w=radius*(1+folds),c=Math.cos(a),sn=Math.sin(a),top=T.MathUtils.smoothstep(v,.78,1);
      const x=.147*w*Math.sign(c)*Math.abs(c)**.75+.007*Math.sin(v*Math.PI);
      const z=.130*w*Math.sign(sn)*Math.abs(sn)**.77;
      const height=.229*v+.009*top*Math.cos(a*4)+.004*Math.cos(a*3+.8)*Math.sin(Math.PI*v);
      return [x,Math.max(.001,height),z];
    }
    const glaze=r.seasonings.some(s=>s.id==='marketSoySauce');
    for(let sheet=0;sheet<4;sheet++)
      patch(form,'coarse',24,31,(u,v)=>shape((sheet+u)*tau/4,v),glaze?'#be854c':'#d6a064');
    patch(form,'coarse',88,3,(u,v)=>{
      const [x,y,z]=shape(u*tau,1);
      return [x*(1-v*.072),y+.0017*Math.sin(v*Math.PI)-v*.002,z*(1-v*.072)];
    },'#e4c297');
    patch(form,'soft',88,8,(u,v)=>{
      const [x,y,z]=shape(u*tau,1-.156*v);
      return [x*.927,y-.002,z*.927];
    },'#d6b38a');
    form.oval([0,.191,0],[.040,.006,.035],'#dfc69f',[0,0,0],'soft');
    // Kanpyo is a flat strip of dried gourd. Its free ends taper below
    // a folded hitch. Keep the knot centred on the animated tie's socket.
    const neck=(u,v)=>{
      const a=u*tau,along=.773+.005*Math.sin(a+.4)+(v-.5)*.034;
      const [x,y,z]=shape(a,along);
      return [x*1.045,y,z*1.045];
    };
    patch(tieForm,'soft',72,4,neck,'#d7bb83',(p,u,v)=>[u,v]);
    for(const v of [0,1])tieForm.stroke(Array.from({length:49},(_,i)=>neck(i/48,v)),.0011,'#af8e5c','soft',4,48);
    for(const sign of [-1,1])patch(tieForm,'soft',14,3,(u,v)=>{
      const t=(v-.5)*.011*(1-.58*u),sx=sign*(.007+.045*u);
      return [sx+t*.39,.181+.009*Math.sin(Math.PI*u*1.13)-.029*u+t,.044+.018*Math.sin(Math.PI*u*.78)+sign*.003*u];
    },sign===1?'#d8bb8b':'#d1ad76');
    tieForm.oval([.002,.183,.044],[.009,.005,.005],'#c2a06d',[0,.1,-.32],'soft');
  }else if(outer?.id==='bambooLeaf'&&r.stages.some(s=>s.techniqueId==='shrine.doubleSasa')){
    doubleSasa(form,tieForm,p,patch);
  }else if(outer?.id==='bambooLeaf'&&ops.has('tie')){
    if(ops.has('fold')&&outer.amount>=10){
      // The first sheet is folded crosswise; its two pointed flaps rise
      // behind the lengthwise leaves and show their pale, fibrous reverse.
      for(const side of [-1,1]){
        const blade=(u,v)=>{
          const a=.28+.76*u,z=(u-.5)*.312*side,x=(v-.5)*.29*Math.sin(Math.PI*u)**.75+.04*side;
          const y=p.topHeight(x,z)+.002+.012*Math.sin(Math.PI*a)*Math.abs(2*v-1)+.027*u**6;
          return [x,y,z];
        };
        patch(form,'bamboo',42,14,blade,side<0?'#abc096':'#96ab80',(p,u,v)=>[v,u]);
        form.stroke(Array.from({length:21},(_,i)=>blade(i/20,.5)),.0017,'#b8bd8b','bamboo',4,20);
      }
    }
    for(const side of [-1,1]){
      // Two lanceolate blades lap at the crown. The cut ends turn up beyond the rice.
      const blade=(u,v)=>{
        const longitudinal=(u-.5)*.48*side;
        const taper=Math.sin(Math.PI*u)**.72,across=(v-.5)*.21*taper;
        const z=across+side*(.023-.049*u),x=longitudinal+.17*across;
        const height=p.topHeight(x,z);
        return [x,height+.003+.002*(side+1)+.004*Math.abs(2*v-1)+.017*Math.max(0,(u-.78)/.22)**2,z];
      };
      patch(form,'bamboo',46,18,blade,side<0?'#84a36a':'#728e58',(p,u,v)=>[v,u]);
      for(const vein of [.2,.35,.5,.65,.8])form.stroke(Array.from({length:21},(_,j)=>{
        const [x,y,z]=blade(.04+.92*j/20,vein);return [x,y+.001,z];
      }),vein===.5?.0015:.00062,'#adb47b','bamboo',4,22);
    }
    for(const offset of [-.008,.008]){
      const cord=Array.from({length:43},(_,i)=>{
        const a=tau*i/42, x=offset+.01*Math.sin(a),z=(p.rz+.004)*Math.sin(a);
        const y=.5*p.height+.56*p.height*Math.cos(a)+.004;
        return [x,Math.max(.003,y),z];
      });
      tieForm.stroke(cord,.0026,'#d2b780','bamboo',6,42);
    }
    tieForm.stroke([[.001,p.height+.009,.003],[.018,p.height+.018,.016],[.038,p.height+.011,.009],[.054,p.height+.005,-.004]],.0031,'#c0a36f','bamboo',6,12);
  }else if(outer){
    const kelp=['kombu','coastNori'].includes(outer.id);
    if(kelp&&ops.has('shave')&&outer.id==='kombu'){
      // A drawknife produces pale ribbons, with torn, curling ends and
      // visible rice between the crossings of the wrap.
      for(let j=0;j<14;j++){
        const start=j*.87,length=3.4+(j%4)*.57;
        patch(form,'herb',36,4,(u,v)=>{
          const a=start+length*u,edge=Math.sin(Math.PI*u)**.43;
          const band=.20+.52*((j*7%13)/13)+.064*Math.sin(a*1.3+j)+.032*Math.sin(7*u+j);
          const [x,y,z]=p.point(a,band+(v-.5)*.067*edge);
          const lift=.020+.009*Math.sin(8*u+j)+.006*(j%3)+.017*(1-edge);
          return [x*(1+lift),y+.001,z*(1+lift)];
        },['#b8ad78','#aaa473','#99966b','#c6b890'][j%4]);
      }
    }else if(kelp){
      // A square of nori overlaps at its short edge. Kombu is more fleshy
      // and has undulating margins and a long ridge along its blade.
      const thick=outer.id==='kombu',tint=thick?'#50503a':'#373e34';
      const at=(u,v,lift=0)=>{
        const a=tau*(u*1.08+.08),wave=.028*Math.sin(5*a+.4)+.011*Math.sin(11*a);
        const alt=.16+.46*v+.12*Math.cos(a-.52)+wave*(2*v-1)+(thick?.026*Math.sin(v*Math.PI):0);
        const [x,y,z]=p.point(a,alt);
        const d=.014+.018*u+.009*Math.sin(a*7+v*4)**2+lift;
        return [x*(1+d),y+.0008*v,z*(1+d)];
      };
      patch(form,'herb',76,14,at,tint);
      for(const edge of [0,1])patch(form,'herb',76,2,(u,v)=>at(u,edge,-.019*v),thick?'#74725a':'#535644');
      patch(form,'herb',14,2,(v,w)=>at(1,v,-.019*w),'#74725a');
    }else{
      const leaf=(u,v,lift=0)=>{
        const blade=Math.sin(Math.PI*u)**.72,across=2*v-1;
        const teeth=.97+.03*Math.cos(tau*u*16);
        const a=.72+(u-.5)*4.2+.16*Math.sin(Math.PI*u)+.12*across;
        const latitude=.61+.26*Math.sin(Math.PI*u)+.24*across*blade*teeth-.20*u;
        const [x,y,z]=p.point(a,latitude);
        const rise=.004+lift+.0024*across**2+.009*u**7;
        return [x*1.027,y+rise,z*1.027];
      };
      patch(form,'bamboo',64,20,leaf,'#927250',(q,u,v)=>[u,v]);
      const stem=(p0,p1,r,col)=>form.stroke(Array.from({length:13},(_,i)=>{
        const t=i/12;return leaf(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t,.0008);
      }),r,col,'bamboo',4,12);
      stem([.01,.5],[.99,.5],.0012,'#af9169');
      for(let i=1;i<9;i++)for(const v of [.08,.92])stem([i/11,.5],[i/11+.082,v],.00052,'#ab8c68');
    }
  }
  if(ops.has('twist')){
    for(const side of [0,1]){
      const color=side?'#c88391':'#f5e7cf';
      patch(form,side?'blush':'rice',58,14,(u,v)=>twistSurface(side,u,v*tau),color);
    }
  }
  if(!ops.has('stack') && r.fillings.some(f=>f.placement==='layer')){
    // Kombu-shavings pressed into the rice follow the oval portion, beneath
    // its overlapping outer kelp strip. The folded edge shows above the wrap.
    patch(form,'herb',56,4,(u,v)=>{
      const a=u*tau,alt=.64+.026*v+.039*Math.cos(a-.48);
      const [x,y,z]=p.point(a,alt);return [x*1.023,y+.0009,z*1.023];
    },'#68644c');
  }
  if(isMoonStack(r))milletStack(form,patch);
  else if(ops.has('stack')){
    const filling=r.fillings.find(f=>f.placement==='layer'||f.placement==='inside');
    const dye=r.fillings.find(f=>f.placement==='mixed');
    const colors=['#efe3cd',FOOD_COLOR[filling?.id]??'#cb9f85',FOOD_COLOR[dye?.id]??'#e3ccad','#f4e8d3'];
    colors.forEach((color,i)=>{
      const mid=.019+i*.030,rx=.151,rz=.125;
      // Map both broad cut faces as sheets. Radial UVs collapsed into the
      // top pole of the old profile and pulled a pinwheel into the rice skin.
      const footprint=(x,z)=>{
        const dx=Math.max(0,Math.abs(x)-.70),dz=Math.max(0,Math.abs(z)-.70);
        if(dx&&dz){
          const f=Math.max(dx,dz)/Math.hypot(dx,dz);
          return [Math.sign(x)*(.70+dx*f),Math.sign(z)*(.70+dz*f)];
        }
        return [x,z];
      };
      function cap(x,z,sign){
        const [u,v]=footprint(x,z);
        const puff=(1-x*x)*(1-z*z)*.0026;
        return [rx*.91*u,mid+sign*(.015+puff),rz*.91*v];
      }
      for(const sign of [-1,1])patch(form,'soft',12,12,(u,v)=>cap(2*u-1,(2*v-1)*sign,sign),color);
      for(let edge=0;edge<4;edge++){
        patch(form,'soft',12,8,(u,v)=>{
          const t=2*u-1;
          const [x,z]=footprint(...[[1,t],[-t,1],[-1,-t],[t,-1]][edge]);
          const theta=(v-.5)*Math.PI,scale=.91+.09*Math.cos(theta);
          return [rx*x*scale,mid+.015*Math.sin(theta),rz*z*scale];
        },color,(p,u,v)=>[u,v*.35]);
      }
    });
  }
  if(ops.has('score')&&!ops.has('stack'))for(let i=0;i<6;i++){
    const a=i*tau/6+.11;
    form.stroke(Array.from({length:10},(_,j)=>{const [x,y,z]=p.point(a,.97-j*.035);return [x,y+.0005,z];}),
      [.0006,.001,.0016,.002,.002,.002,.0018,.0015,.001,.0005],'#b7a691','rice',5,12);
  }
}
