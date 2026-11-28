import {sweep} from './p55-craft-profiles.js';

// The contact line is local Y=0 in finishStroke. Handles grow upwards into
// the round hand while their working tip dips just below the edge surface.
export function modelFinishingTool(b,op){
  if(op==='stitch'){
    // Threaded eye is a through-hole between the two sides of a needle.
    sweep(b,t=>[.006*t,-.016+.088*t,.005*t],10,t=>[.0008+.0028*t**.4,.0007+.002*t**.35],'#bfc1b8','forgedIron');
    sweep(b,t=>[.006+.0043*Math.sin(t*2*Math.PI),.071+.015*(1-Math.cos(t*2*Math.PI))/2,.005],
      18,()=>[.0014,.0016],'#b9bbaf','forgedIron',6);
  }else if(op==='brush'){
    sweep(b,t=>[.003,.014+.098*t,0],18,t=>[.012+.008*Math.sin(t*Math.PI),.008+.005*t],'#af8256','planedWood',8,'cutTimber');
    for(const h of [.017,.023,.029])sweep(b,t=>[.003+.016*Math.cos(t*2*Math.PI),h,.010*Math.sin(t*2*Math.PI)],18,
      ()=>[.002,.002],'#795537','rope',5);
    for(let i=0;i<9;i++)sweep(b,t=>[.003+(i-4)*(.0033+.004*t),.017-.033*t,.003*Math.sin(i*3+t)],5,
      t=>[.0021+.002*t,.006+.003*t],i%3?'#b79861':'#ceb181','rush',5);
  }else if(op==='shape'){
    sweep(b,t=>[.009*t,-.009+.101*t,.029*t],18,
      t=>[.008+.014*Math.exp(-18*(t-.08)**2)+.003*Math.sin(Math.PI*t),.003+.004*Math.sin(Math.PI*t)],
      '#d1ad78','planedWood',8,'cutTimber');
  }else if(op==='polish'){
    sweep(b,t=>[(t-.5)*.076,.016,.003*Math.sin(t*Math.PI)],9,t=>[.025*(.80+.20*Math.sin(t*Math.PI)),.014+.003*Math.sin(t*Math.PI)],
      '#8a897c','dampStone',8);
  }else if(op==='fit'){
    sweep(b,t=>[0,.003+.015*t,(t-.5)*.083],9,t=>[.021+.004*t,.002+.012*t],'#caaa78','planedWood',6,'cutTimber');
  }
}
