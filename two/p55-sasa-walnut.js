// The rice profile is shared by the workbench, finished serving and notebook.
// Wraps are laid out on that skin, using the long axis as the width of a
// transverse blade. The two leaves always use the same surface coordinates.
const tau=2*Math.PI;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const saturate=value=>clamp(value,0,1);
const leaves=[
  {center:-.38,start:-2.85,travel:5.94,tilt:.20,tint:'#a8ba82',edge:'#b3bf90'},
  {center:.35,start:2.82,travel:-5.90,tilt:.15,tint:'#809f66',edge:'#9caf7b'},
];

function span(leaf,u) {
  const angle=leaf.start+leaf.travel*u;
  const taper=Math.sin(u*Math.PI)**.64;
  const center=leaf.center+leaf.tilt*Math.sin(angle-.33)+.085*(u-.5);
  return [center,.64*taper+.014];
}
function coverage(leaf,x,angle) {
  const turn=(((angle-leaf.start)*Math.sign(leaf.travel))%tau+tau)%tau;
  const u=turn/Math.abs(leaf.travel);
  if(u>1)return 0;
  const [center,width]=span(leaf,u);
  return saturate((width-Math.abs(x-center))/.065);
}
function skinPoint(p,x,angle,lift) {
  const u=clamp(x,-.995,.995),radius=Math.sqrt(1-u*u);
  const s=radius*Math.sin(angle),c=radius*Math.cos(angle);
  const a=Math.atan2(s,u),v=.5+Math.asin(clamp(c,-1,1))/Math.PI;
  const at=p.point(a,v),nx=u/p.rx,ny=c/(p.height*.5),nz=s/p.rz;
  const offset=lift/Math.hypot(nx,ny,nz);
  return [at[0]+nx*offset,Math.max(.0005,at[1]+ny*offset),at[2]+nz*offset];
}

export function doubleSasa(form,tie,p,patch) {
  const thickness=.00145;
  for(const [i,leaf] of leaves.entries()){
    function point(u,v,face=1) {
      const theta=leaf.start+leaf.travel*u,[center,width]=span(leaf,u);
      // Let the lanceolate blade reach the two free ends without folding
      // several columns onto a single end vertex.
      const left=Math.max(-.988,center-width),right=Math.min(.988,center+width);
      const x=left+(right-left)*v;
      const under=i?coverage(leaves[0],x,theta):0;
      const relief=.0008+.00075*Math.cos((v-.5)*Math.PI)+.0009*Math.sin(5*u+.4*i)*Math.sin(Math.PI*v);
      const tip=.0025*Math.max(0,1-Math.min(u,1-u)/.08)**2;
      return skinPoint(p,x,theta,relief+tip+under*.005+face*thickness);
    }
    // Closed lamina with a pale cut edge. Both surfaces follow the same
    // non-uniform thickness without borrowing depth from the moving tie.
    patch(form,'bamboo',68,20,(u,v)=>point(u,v),leaf.tint,(at,u,v)=>[v,u]);
    patch(form,'bamboo',68,20,(u,v)=>point(u,1-v,0),leaf.edge,(at,u,v)=>[1-v,u]);
    for(const v of [0,1])patch(form,'bamboo',68,1,(u,t)=>point(u,v,t),leaf.edge);
    for(const u of [0,1])patch(form,'bamboo',18,1,(v,t)=>point(u,v,t),leaf.edge);
    for(const v of [.18,.34,.50,.66,.82]){
      const broad=v===.5?.008:.003;
      patch(form,'bamboo',42,1,(u,w)=>{
        const t=.045+.91*u;
        return point(t,.5+(v-.5)*(.75+.25*Math.sin(t*Math.PI))+(w-.5)*broad,1.35);
      },v===.5?'#c0c496':'#a9b987');
    }
  }
  // Follow the outermost occupied sheet at this exact angle around the
  // rice. The knot and both loose ends are continuous with the upper turn.
  const tiePoint=(theta,lane,lift=0)=>{
    const x=-.045+lane*.034+.065*Math.sin(theta+.2);
    const first=coverage(leaves[0],x,theta),second=coverage(leaves[1],x,theta);
    return skinPoint(p,x,theta,.002+.0030*first+.0042*second+lift);
  };
  for(const lane of [-1,1]){
    const cord=Array.from({length:81},(_,j)=>tiePoint(tau*j/80,lane,.0008));
    tie.stroke(cord,.0020,'#ccb184','bamboo',6,80);
  }
  const theta=.30,k=tiePoint(theta,-1,.001),at=(x,y,z)=>[k[0]+x,k[1]+y,k[2]+z];
  tie.stroke([k,at(.004,.003,.001),at(.009,.003,-.002),tiePoint(theta,1,.001)],.0027,'#bba072','bamboo',6,14);
  for(const lane of [-1,1]){
    const path=Array.from({length:17},(_,j)=>{
      const t=j/16,s=theta+lane*(.11+.96*t),anchor=tiePoint(s,lane,.0010);
      return [anchor[0]+lane*.038*t,anchor[1]+.007*Math.sin(Math.PI*t),anchor[2]];
    });
    path.unshift(at(.005,.002,0));
    tie.stroke(path,path.map((_,i)=>.0024-.0010*i/(path.length-1)),'#ceb382','bamboo',6,22);
  }
}

export function isWalnutDressing(recipe){
  return recipe.stages?.some(s=>s.techniqueId==='snow.walnutSauce') &&
    recipe.fillings.some(f=>f.id==='walnut'&&f.placement==='top');
}
export function walnutDressing(form,p,patch,amount){
  const portion=clamp(amount/15,.25,1.55);
  const speck=(a,r)=>.5*Math.sin(17*a+9*r)+.3*Math.cos(23*a-11*r)+.2*Math.sin(11*a+22*r);
  function paste(a,r,under=false){
    // Sample the rice by latitude so each lobe follows the actual round
    // shoulder, including the uneven thick tongue left by a last pour.
    const run=.055*Math.max(0,Math.cos(a-.88))**14+.034*Math.max(0,Math.cos(a-2.71))**19;
    const reach=(.269+.018*Math.cos(3*a+.46)+.012*Math.sin(5*a)+.007*Math.sin(13*a)+run)*Math.sqrt(portion);
    const v=1-reach*r,[x,y,z]=p.point(a,v);
    const edge=saturate((1-r)/.09),center=1-r*r;
    const loft=under?.00065:.00195+.0021*edge+.0022*center+.00055*speck(a,r)*r*edge;
    const side=r*r*.51;
    return [x+loft*side*Math.cos(a),y+loft*(1-.35*side),z+loft*side*Math.sin(a)];
  }
  const uv=(at)=>[.5+at[0]/(2*p.rx),.5+at[2]/(2*p.rz)];
  patch(form,'coarse',84,18,(u,r)=>paste(tau*u,r),'#b28c66',uv);
  patch(form,'coarse',84,1,(u,r)=>paste(tau*u,1-r,true),'#987452',uv);
  patch(form,'soft',84,1,(u,w)=>{
    const a=tau*u,top=paste(a,1),base=paste(a,1,true);
    return top.map((v,i)=>v+(base[i]-v)*w);
  },'#a5815e',uv);
  // Crushed cotyledon and fine brown pellicle are embedded through the paste.
  // Use low irregular flakes instead of the ellipsoids used for whole nuts.
  for(let i=0;i<128;i++){
    const a=i*2.399963+.26*Math.sin(i*1.7),r=.970*Math.sqrt((i+.53)/128);
    const da=(i%4===0?.036:.023)/Math.max(.18,r),dr=i%4===0?.013:.010;
    patch(form,'soft',4,1,(u,v)=>{
      const t=u*tau,rad=v*(.78+.20*Math.cos(t+i));
      const pt=paste(a+da*Math.cos(t)*rad,r+dr*Math.sin(t)*rad);
      pt[1]+=.0002+.00055*(1-v);return pt;
    },['#d1b591','#bea17c','#8c6c50','#c9a986','#ac8867'][i%5]);
  }
}
