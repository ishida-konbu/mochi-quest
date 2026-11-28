import {fishingNet,riceBale} from './p55-craft-weaving.js';
import {drawSignatureJoinery} from './p55-craft-joinery.js';
import {sweep,woodTool,offeringStand} from './p55-craft-profiles.js';
import {craftExample} from './p5-making-objects.js';

const tau=Math.PI*2;
const pale='#ddc6a1',dark='#786047',straw='#bcac7c',iron='#53585a',shell='#d9d5bf',ivory='#e0d2b3';
const indigo='#536c7a',jade='#80a296',red='#ab5746',clay='#ab8262';
export function drawCraftExample(b,d,wood){
  const form=craftExample(d.region,d.rank).form;
  const finished=d.region==='inari'&&d.rank>=3?'urushi':'planedWood';
  const cord=d.region==='ryugu'?jade:d.region==='inari'||d.region==='dawn'||d.region==='peach'?red:straw;
  const textile=d.region==='snow'?'#b6ad9c':d.region==='dawn'?red:d.region==='kyo'?'#c8a77e':indigo;
  const timber=(c,s,col=wood,kind=finished,grain='x',bevel=.006)=>b.box(kind,col,c,s,{grain,bevel});
  const beam=(a,z,w,col=wood,kind=finished,depth=w)=>b.beam(kind,col,a,z,w,depth,{grain:'y',bevel:.003});
  function line(path,n,r,col,kind='rope'){
    sweep(b,path,n,()=>[r*.51,r*(kind==='rush'?.25:.5)],col,kind,kind==='rush'?4:6);
  }
  function lathe(profile,finish,color,rx=1,rz=1,flutes=0,at=[0,0,0]){
    const sectors=36;
    const p=(i,k)=>{
      const a=tau*i/sectors,[r,y]=profile[k],f=1+.045*Math.cos(flutes*a)*(r/.28);
      return [at[0]+rx*r*(flutes?f:1)*Math.sin(a),at[1]+y,at[2]+rz*r*(flutes?f:1)*Math.cos(a)];
    };
    for(let k=0;k<profile.length-1;k++)for(let j=0;j<sectors;j++){
      const coords=[[j,k],[j+1,k],[j+1,k+1],[j,k+1]];
      // At a turning axis two corners coincide. A real triangle keeps
      // the centre's face normal and the material's tangent frame defined.
      if(profile[k][0]===0)coords.splice(1,1);
      if(profile[k+1][0]===0)coords.splice(-1,1);
      b.face(finish,typeof color==='function'?color(j,k):color,coords.map(([i,l])=>p(i,l)),
        {uvs:coords.map(([i,l])=>[i/sectors*3,l/profile.length])});
    }
  }
  const roundTray=(col=wood,y=0,kind=finished)=>lathe([[0,.038],[.139,.039],[.225,.042],[.253,.049],[.280,.069],[.291,.078],[.298,.079],[.301,.076],[.299,.069],[.280,.047],[.257,.027],[.213,.020],[.15,.016],[.145,.004],[.119,.003],[.115,.015],[0,.017]],kind,col,1,.81,0,[0,y,0]);
  function fringeBoard(){
    timber([0,.055,0],[.58,.074,.35],wood);
    for(const z of [-.135,.135])timber([0,.018,z],[.49,.036,.042],dark);
  }
  function screenFrame(){
    for(const x of [-.26,.26]){
      timber([x,.025,0],[.09,.05,.22],dark,'planedWood','z');
      timber([x,.262,0],[.032,.48,.032],wood,'wood','y');
    }
    for(const y of [.085,.486])beam([-.269,y,0],[.269,y,0],.032);
  }
  function fabric(w,h,origin,tint,folds=4,vertical=false){
    const p=(u,v)=>vertical?[(u-.5)*w+origin[0],origin[1]+(1-v)*h,origin[2]+.024*Math.cos(u*tau*folds)*(1+.4*v)]:
      [(u-.5)*w+origin[0],origin[1]+.016*Math.sin(v*Math.PI)*Math.cos(u*tau*folds)+.009*Math.sin(v*2.8+u*3.2),(v-.5)*h+origin[2]];
    for(const side of [0,1])for(let i=0;i<24;i++){
      const a=p(i/24,side),z=p((i+1)/24,side),shift=q=>[q[0],q[1]-(vertical?0:.003),q[2]-(vertical?.003:0)];
      b.face('linen',tint,[a,z,shift(z),shift(a)]);
    }
    for(let j=0;j<6;j++)for(let i=0;i<24;i++){
      const q=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]].map(([x,y])=>[x/24,y/6]);
      b.face(d.region==='snow'?'wool':d.region==='kyo'?'silk':'linen',i===0||i===23||j===5?dark:tint,q.map(([u,v])=>p(u,v)),{uvs:q.map(([a,c])=>[a*2,c*2])});
    }
  }
  if(drawSignatureJoinery(b,form,wood,d))return;
  switch(form){
    case 'cord':case 'knot':{
      // Two laid strands follow several coils, then separate into tassels.
      for(let strand=0;strand<2;strand++){
        const rope=u=>{
          const a=u*tau*(form==='knot'?2:2.75),twist=u*tau*25+strand*Math.PI;
          return [(.135+.13*u)*(form==='knot'?Math.sin(a*1.5):Math.cos(a))+.006*Math.cos(twist),
            .019+.029*(1-u)+.006*Math.sin(twist),(.09+.055*u)*Math.sin(a)];
        };
        line(rope,124,.011,strand?cord:pale);
        const end=rope(1);
        for(let n=0;n<4;n++)beam(end,[end[0]+.08+.013*n,.009,end[2]+(n-1.5)*.014],.007,strand?cord:pale,'rope');
      }
      break;
    }
    case 'basket':case 'charcoal':case 'vaseBasket':case 'steamer':case 'bucket':{
      const h=form==='vaseBasket'?.34:form==='bucket'?.225:.19;
      const sides=26;
      const point=(a,v,delta=0)=>{
        const r=(form==='bucket'?.14+.051*v:form==='steamer'?.165+.024*v:.111+.083*Math.sin(v*1.68)+.012*Math.sin(v*Math.PI)) + delta;
        return [r*Math.cos(a),.015+v*h,r*.90*Math.sin(a)];
      };
      lathe([[0,.015],[.122,.015],[.123,.024],[0,.026]],'planedWood',dark,1,.90);
      if(form==='bucket'||form==='steamer'){
        for(let i=0;i<sides;i++){
          const a=tau*(i+.009)/sides,z=tau*(i+.991)/sides,tone=[wood,pale,'#bb9d70','#c5a87d'][i%4];
          for(const face of [[a,0,0,z,1,0],[z,0,-.01,a,1,-.01],[a,1,-.01,z,1,0],[a,0,-.01,a,1,0],[z,0,0,z,1,-.01]]){
            const [a0,v0,r0,a1,v1,r1]=face;
            const q=(a0===a1)?[point(a0,v0,r0),point(a1,v1,r0),point(a1,v1,r1),point(a0,v0,r1)]:
              [point(a0,v0,r0),point(a1,v0,r0),point(a1,v1,r1),point(a0,v1,r1)];
            b.face(v0===v1?'cutTimber':'planedWood',tone,q,{grain:'y',seed:i});
          }
        }
        for(const v of [.18,.81])for(let j=0;j<2;j++)line(u=>point(u*tau,v+j*.019,.001),52,.008,j?straw:dark,'culmSkin');
        if(form==='steamer')for(let j=-4;j<=4;j++){
          const z=j*.03,x=.16*Math.sqrt(1-(z/.16)**2);
          beam([-x,.085,z],[x,.085,z],.024,pale,'culmSkin',.011);
        }
      }else{
        for(let i=0;i<sides;i++){
          const a=i*tau/sides;
          sweep(b,v=>point(a,v,.002),10,()=>[.004,.009],i%3?straw:pale,'culmSkin',4);
        }
        for(let j=0;j<12;j++){
          const v=(j+.51)/12;
          const ribbon=(u,w)=>point(u*tau,v+(w-.5)*.065,.006*Math.cos(sides*.5*tau*u+j*Math.PI));
          for(let i=0;i<sides*2;i++)b.face('culmSkin',j%3?straw:cord,[ribbon(i/(sides*2),0),ribbon((i+1)/(sides*2),0),
            ribbon((i+1)/(sides*2),1),ribbon(i/(sides*2),1)],{uvs:[[0,0],[.18,0],[.18,1],[0,1]]});
        }
        line(u=>point(u*tau,1),52,.019,pale,'culmSkin');
        const radius=point(0,1)[0];
        sweep(b,u=>[-radius*Math.cos(u*Math.PI),.012+h+.177*Math.sin(u*Math.PI),.009*Math.cos(u*Math.PI)],32,
          ()=>[.008,.008],cord,'culmSkin',6);
        for(const sign of [-1,1])for(let i=0;i<4;i++)line(t=>[sign*(radius+.007*Math.cos(t*tau)),h+.006+i*.006,.011*Math.sin(t*tau)],10,.005,dark);
        if(form==='charcoal')for(let i=0;i<7;i++)sweep(b,u=>[-.098+i*.03+.055*u,.15+.061*u,-.058+.112*u],6,
          u=>[.02+.003*Math.sin(u*6+i),.023],iron,'stumpBark',7,'cutTimber');
      }
      break;
    }
    case 'shell':case 'dish':case 'glaze':case 'teaware':{
      if(form==='teaware')fringeBoard();
      const y=form==='teaware'?.095:0,deep=form==='glaze'||form==='teaware',pearl=form==='shell';
      const inner=deep?.141:.073;
      const outline=[[0,.022],[.061,.021],[.103,.029],[.144,.049],[.181,inner*.77],[.207,inner],[.212,inner+.004],
        [.213,inner-.002],[.209,inner-.007],[.18,inner*.67],[.145,.036],[.093,.015],[.079,.012],[.076,.002],[.059,.001],[.056,.012],[0,.012]];
      if(pearl){
        const p=(u,v,back)=>{const a=(u-.5)*Math.PI*1.23,r=.258*v*(.973+.027*Math.cos(u*tau*15));
          return [r*Math.sin(a),y+.012+.068*v**1.8+.006*v*Math.cos(u*tau*15)-(back?.006:0),-.12+r*Math.cos(a)];};
        for(let j=0;j<12;j++)for(let i=0;i<60;i++)for(const back of [false,true]){
          const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([i,j])=>p(i/60,j/12,back));
          b.face(back?'firedTile':'nacre',back?'#baa298':i%9<2?'#dacbc2':'#e4d9c9',back?q.reverse():q);
          if(j===11&&!back)b.face('nacre','#c5b4a7',[p(i/60,1,0),p((i+1)/60,1,0),p((i+1)/60,1,1),p(i/60,1,1)]);
        }
      }else{
        // Thrown stoneware: pooled glaze at the well, a narrow iron slip at
        // the lip, and a trimmed exposed foot where the pot touched the kiln.
        lathe(outline.slice(0,12),'kilnGlaze',(j,k)=>k===6?'#79644e':deep?k<3?'#93a89c':'#a6bcaa':k<3?'#c0a688':'#c7ac8f',1,1,0,[0,y,0]);
        lathe(outline.slice(11),'firedTile','#b5987d',1,1,0,[0,y,0]);
      }
      if(form==='teaware')for(const x of [-.24,.24])timber([x,.106,0],[.033,.018,.32],iron,'forgedIron','z');
      break;
    }
    case 'tray':case 'trays':case 'inlay':case 'wave':case 'fluted':{
      roundTray(d.region==='inari'?red:wood);
      if(form==='trays'){roundTray(wood,.08);line(t=>[.32*(t-.5),.14,.07*Math.sin(t*tau)],18,.009,red);}
      if(form==='wave')for(let i=0;i<4;i++)line(u=>[(u-.5)*.34,.043,.025*Math.sin(2*tau*u)+(-.10+i*.06)],36,.009,jade,'noren');
      if(form==='inlay'){
        // Alternating boards form the leaves of the maple or the five petals
        // of the river cherry. The inlay sits flush with the tray well.
        const petals=d.region==='autumn'?7:5;
        for(let j=0;j<petals;j++)for(let i=0;i<16;i++){
          const a=j*tau/petals+.28,point=(t,side)=>{
            const r=(d.region==='autumn'?.108:.079)*t,wide=.026*Math.sin(t*Math.PI)**.72*side;
            return [r*Math.cos(a)-wide*Math.sin(a),.0401+.001*t,r*Math.sin(a)+wide*Math.cos(a)];
          };
          b.face('planedWood',j%2?'#b98661':'#d6b99a',[point(i/16,-1),point((i+1)/16,-1),point((i+1)/16,1),point(i/16,1)]);
        }
      }
      if(form==='fluted')for(let i=0;i<5;i++)beam([-.14,.044,(i-2)*.035],[.14,.044,(i-2)*.035],.008,dark);
      break;
    }
    case 'sticks':case 'rest':case 'spoon':case 'peg':case 'mallet':{
      woodTool(b,form,wood);
      break;
    }
    case 'net':case 'weave':case 'blind':case 'mat':case 'thatch':case 'blanket':case 'bale':case 'bag':{
      if(form==='net'){fishingNet(b,cord);break;}
      if(form==='bale'){riceBale(b,straw,cord);break;}
      if(form==='bag'){
        lathe([[.007,.005],[.15,.021],[.19,.12],[.16,.23],[.058,.284],[.063,.31]],'linen',textile,1,.80,8);
        for(const h of [.08,.19,.276])line(u=>[.183*Math.cos(u*tau)*(h>.25?.33:1),h,.146*Math.sin(u*tau)*(h>.25?.33:1)],32,.012,cord);
      }else if(form==='blanket')fabric(.49,.42,[0,.031,0],textile);
      else{
        if(form==='mat')timber([0,.038,0],[.55,.07,.34],straw,'rush');
        const h=form==='mat'?.078:.019,n=form==='net'?8:form==='thatch'?27:18;
        for(let i=0;i<n;i++){
          const x=(i/(n-1)-.5)*.52;
          line(t=>[x+.005*Math.sin(t*tau*4+i),h+(form==='thatch'?.085*(1-t):0),(.5-t)*.34],10,form==='net'?.012:.018,form==='net'?cord:straw,'rush');
        }
        for(let j=0;j<4;j++){
          const t=j/3,center=h+(form==='thatch'?.085*(1-t):0);
          line(u=>[(u-.5)*.54,center+.004+.007*Math.cos(u*tau*(n/2)),(.5-t)*.34],54,.014,cord,'rope');
        }
        if(form==='blind'||form==='mat')for(const x of [-.259,.259])timber([x,h+.006,0],[.025,.017,.35],textile,'noren','z');
      }
      break;
    }
    case 'paper':case 'lattice':case 'kumiko':case 'curtain':case 'screen':case 'plaster':case 'lantern':{
      if(form==='lantern'){
        const snow=d.region==='snow';
        for(const x of [-.11,.11])for(const z of [-.10,.10])timber([x,.17,z],[.022,.34,.022],wood,'wood','y');
        for(const side of [-1,1]){
          timber([0,.18,side*.101],[.208,.271,.003],ivory,'screenPaper');
          timber([side*.103,.18,0],[.003,.271,.196],ivory,'screenPaper');
          if(snow)for(let j=-1;j<=1;j++)timber([j*.053,.18,side*.107],[.010,.278,.013],dark,finished,'y');
        }
        timber([0,.327,0],[.248,.016,.226],dark);
        timber([0,.042,0],[.246,.023,.224],dark);
        if(snow)for(const side of [-1,1])b.box(finished,wood,[side*.074,.365,0],[.164,.018,.27],{grain:'z',rotation:[0,0,-side*.34],bevel:.004});
        for(const z of [-.105,.105])for(const y of [.12,.25])beam([-.11,y,z],[.11,y,z],.012);
        break;
      }
      screenFrame();
      if(form==='curtain'){
        for(let i=0;i<3;i++)fabric(.166,.36,[(i-1)*.17,.108,0],i===1&&d.region==='kyo'?ivory:textile,2,true);
      }else if(form==='plaster'){
        timber([0,.27,0],[.49,.36,.048],d.rank<3?clay:'#decfb9','limeWall');
        for(let n=0;n<12;n++)beam([-.22+n*.019,.108,.026],[-.20+n*.019,.132+.031*Math.sin(n*.9),.026],.003,straw,'rush');
      }else{
        if(form!=='kumiko')timber([0,.28,0],[.492,.38,.009],form==='screen'?textile:ivory,form==='screen'?'linen':'screenPaper');
        if(form!=='paper')for(let j=0;j<7;j++)beam([-.239+j*.079,.087,.018],[-.239+j*.079,.485,.018],.011,wood);
        if(form==='kumiko')for(let j=0;j<6;j++){
          const x=-.24+j*.08;
          for(const [a,z] of [[.15,.24],[.24,.15],[.24,.33],[.33,.24]])beam([x,a,.022],[x+.08,z,.022],.009,pale);
        }
        if(form==='lattice')for(let j=0;j<4;j++)beam([-.24,.15+j*.085,.018],[.24,.15+j*.085,.018],.011,wood);
      }
      break;
    }
    case 'drain':case 'stone':case 'plinth':case 'tile':{
      if(form==='tile'){
        for(let i=0;i<18;i++){
          const pt=(i,t,r)=>{const a=Math.PI*i/18;return [(t-.5)*.42,Math.sin(a)*r+.005,Math.cos(a)*r];};
          for(const r of [.126,.147])b.face('firedTile',iron,[pt(i,0,r),pt(i+1,0,r),pt(i+1,1,r),pt(i,1,r)]);
          for(const t of [0,1])b.face('firedTile',dark,[pt(i,t,.126),pt(i+1,t,.126),pt(i+1,t,.147),pt(i,t,.147)]);
        }
      }else{
        timber([0,.043,0],[.52,.083,.28],d.region==='spring'?'#9a9b8f':wood,form==='drain'&&d.region==='coast'?'wood':'stone','x',.016);
        if(form==='drain')for(const z of [-.12,.12])timber([0,.105,z],[.52,.091,.051],dark,d.region==='coast'?'wood':'stone');
        if(form==='plinth')timber([0,.22,0],[.144,.28,.14],wood,'wood','y');
        if(form==='stone')for(let i=0;i<3;i++)timber([(i-1)*.163,.115,0],[.154,.07,.23],i%2?'#aaa69a':'#848a80','stone');
      }
      break;
    }
    case 'bench':case 'tripod':case 'bracket':case 'gate':{
      if(form==='tripod'){offeringStand(b,wood);break;}
      if(form==='gate'){
        for(const x of [-.18,.18])beam([x,0,0],[x*.93,.39,0],.036,red);
        for(const h of [.29,.4])beam([-.265,h,0],[.265,h,0],.031,red);
        for(const sign of [-1,1])beam([sign*.31,.435,0],[sign*.14,.415,0],.037,iron);
      }else if(form==='bracket'){
        for(let i=0;i<3;i++){timber([0,.05+i*.085,0],[.15+i*.13,.054,.12],wood);for(const x of [-1,1])timber([x*(.053+i*.06),.086+i*.085,0],[.071,.042,.104],pale);}
      }else{
        for(const x of [-.19,.19])for(const z of [-.104,.104])beam([x,.006,z],[x*.94,.232,z*.91],.032,wood);
        timber([0,.25,0],[.47,.037,.29],pale);
        if(form==='bench')for(const z of [-.105,.105])beam([-.19,.193,z],[.19,.193,z],.027,wood);
      }
      break;
    }
    default:{
      fringeBoard();
      if(['measure','shellbox'].includes(form)){
        for(const z of [-.152,.152])timber([0,.142,z],[.5,.153,.028],wood);
        for(const x of [-.238,.238])timber([x,.142,0],[.029,.153,.295],wood,'wood','z');
        if(form!=='measure')timber([0,.229,0],[.51,.030,.332],pale);
      }
      const h=form==='shellbox'?.246:.093;
      if(form==='shellboard'||form==='shellbox')for(let j=0;j<4;j++)for(let i=0;i<7;i++){
        const x=(i-3)*.065,z=(j-1.5)*.063,s=.025;
        b.face('nacre',(i+j)%3?ivory:'#a0b8b4',[[x-s,h,z],[x,h+.001,z+s],[x+s,h,z],[x,h+.001,z-s]]);
      }
      if(form==='tag'){timber([0,.102,0],[.25,.016,.156],red);line(t=>[(t-.5)*.13,.114,.03*Math.sin(t*tau)],18,.009,pale);}
    }
  }
}
