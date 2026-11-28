import {sweep} from './p55-craft-profiles.js';
const tau=2*Math.PI;
export function fishingNet(b,cord){
  const rows=6,cols=6;
  const pt=(j,i)=>{
    const x=(i+(j%2)*.5-cols*.5)*.079,z=(j-rows*.5)*.047;
    return [x,.010+.004*Math.cos(i*.61+j),z+.004*Math.sin(i+j)];
  };
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols-(j%2);i++){
    const p=pt(j,i);
    if(j<rows)for(const di of j%2?[0,1]:[-1,0]){
      const idx=i+di;
      if(idx<0||idx>cols-(1-j%2))continue;
      const q=pt(j+1,idx);
      sweep(b,t=>p.map((x,k)=>x+(q[k]-x)*t+(k===1?-.002*Math.sin(t*Math.PI):0)),3,()=>[.0026,.0024],cord,'rope',5);
    }
    if(j>0&&j<rows)sweep(b,t=>[p[0]+.004*Math.cos(t*tau),p[1]+.003+.002*Math.sin(t*tau),p[2]+.004*Math.sin(t*tau)],
      9,()=>[.002,.002],cord,'rope',4);
  }
}
export function riceBale(b,straw,cord){
  // Rolled coarse straw closes over the circular end pads. Two hooped ropes
  // compress the sides, with longitudinal lashings to keep the pads seated.
  const radius=t=>.116+.032*Math.sin(Math.PI*t)**.63;
  const at=(a,t,pad=0)=>{const r=radius(t)+pad,c=Math.cos(a),s=Math.sin(a);
    return [(t-.5)*.42,.139+r*s-.010*Math.max(0,-s)**5,r*c];};
  for(let i=0;i<36;i++)for(let j=0;j<16;j++){
    const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([i,j])=>at(tau*i/36,j/16));
    b.face('rush',i%5?straw:'#baa177',q,{uvs:[[j/16,i/36],[(j+1)/16,i/36],[(j+1)/16,(i+1)/36],[j/16,(i+1)/36]]});
  }
  for(const end of [0,1]){
    const centre=[(end-.5)*.42,.139,0];
    for(let i=0;i<36;i++)b.face('rush','#b99e70',[centre,at(tau*i/36,end),at(tau*(i+1)/36,end)]);
    for(let j=1;j<=4;j++)sweep(b,t=>[centre[0]+(end-.5)*.004,.139+.026*j*Math.sin(t*tau),.026*j*Math.cos(t*tau)],
      28,()=>[.002,.004],straw,'rush',5);
  }
  for(const v of [.18,.23,.77,.82])sweep(b,t=>at(t*tau,v,.003),40,()=>[.004,.004],cord,'rope',6);
  for(const a of [.22,1.2,2.64,3.54,4.25,5.4])sweep(b,t=>at(a,t,.0015),14,()=>[.003,.003],cord,'rope',5);
}
