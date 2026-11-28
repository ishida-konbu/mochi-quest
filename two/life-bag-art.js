// Small, deterministic ink-and-wash studies. Curved outlines and the sparse
// hatch marks remain legible underneath the paper texture of the notebook.
export function bagStudy(row) {
  const canvas=document.createElement('canvas');
  canvas.width=300; canvas.height=176;
  canvas.setAttribute('aria-hidden','true');
  const c=canvas.getContext('2d');
  c.scale(2,2); c.lineCap='round'; c.lineJoin='round';
  let seed=17;
  for(const letter of row.id) seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;
  function random() { seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; }
  const ink='#564b3b', light='#f3e7cc', color=row.pigment;
  function path(d,fill,stroke=ink,width=1.4) {
    const p=new Path2D(d);
    if(fill) { c.fillStyle=fill;c.fill(p); }
    if(stroke) { c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p); }
  }
  function oval(x,y,a,b,angle,fill,stroke=ink,width=1) {
    c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function place(x,y,angle,scale,draw) {c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);draw();c.restore();}
  function specks(n,x,y,rx,ry,paint) {
    for(let i=0;i<n;i++){const a=random()*2*Math.PI,r=Math.sqrt(random());paint(x+rx*r*Math.cos(a),y+ry*r*Math.sin(a),i);}
  }
  // A thin broken shadow anchors the object to the page.
  oval(77,70,45,3.3,-.032,'#77684b12',null);
  path('M31 72 Q44 74 65 73 M88 71 Q104 72 117 68',null,'#8d7a561f',.8);
  function dish() {
    path('M27 48 Q31 70 71 73 Q111 74 121 48 Q87 63 27 48Z','#b7a181');
    oval(74,47,47,12,-.025,'#d3c7a7');
    oval(74,47,41,8.8,-.025,'#a79b7c',ink,.75);
    for(let i=0;i<19;i++){const x=34+i*4.3;path('M'+x+' 59 q3 4 4 6',null,'#89785a',.7);}
    path('M31 54 Q74 74 116 53 M37 62 Q76 78 110 61',null,'#e8d5ae',1.15);
  }
  function leaf(fill=color,serrated=false) {
    path(serrated?'M0 0 Q-9 -3 -13 -13 L-8 -11 -14 -23 -8 -19 -11 -29 -5 -25 -5 -35 -1 -30 4 -43 Q10 -34 8 -30 L13 -31 10 -24 16 -25 11 -17 16 -18 Q10 -7 0 0Z':
      'M0 0 Q-15 -14 2 -42 Q18 -17 0 0Z',fill);
    path('M-2 5 Q1 -5 3 -36 M1 -9 l-5 -7 M2 -16 l7 -8 M2 -21 l-4 -6',null,ink,.7);
  }
  function blossom() {
    for(let i=0;i<5;i++)place(0,0,i*2*Math.PI/5,1,()=>{
      path('M0 1 C-3 -2 -11 -8 -7 -13 Q-5 -15 -2 -12 Q1 -17 5 -13 C10 -7 3 0 0 1Z',color);
      path('M0 -2 L-2 -9 M1 -3 L3 -9',null,'#a56c6a',.6);
    });
    oval(0,0,2.7,2.1,0,'#cfaa68');
  }
  function bowlOfGrain() {
    dish();
    const beans=row.art==='beans',tiny=['sesame','coastSesame','millet'].includes(row.id);
    const count=beans?32:tiny?135:77;
    const grains=[];
    specks(count,75,45,38,11,(x,y)=>grains.push([x,y-12*Math.max(0,1-Math.abs(x-75)/40)*random()]));
    for(const [x,y] of grains.sort((a,b)=>a[1]-b[1])){
      const a=random()*1.8-.9,w=(beans?6:tiny?2.3:4.1)*(.85+.28*random());
      oval(x,y,w,w*(beans?.67:tiny?.72:.42),a,color,ink,beans?.8:.55);
      if(beans)place(x,y,a,1,()=>path('M-2 -1 Q0 -2.5 2 -1.4',null,light,1));
    }
  }
  function powder() {
    dish();
    path('M35 50 Q40 45 53 43 Q64 39 68 32 Q76 28 84 38 Q95 40 110 48 Q81 60 35 50Z',color);
    specks(55,75,47,27,5,(x,y)=>oval(x,y,.65,.39,0,'#80715788',null));
    path('M48 48 Q58 47 64 43 M68 35 l-7 8 M77 34 l6 7 M82 41 l10 3',null,light,1.1);
  }
  function pot(lidded,narrow) {
    const top=narrow?33:38;
    path(narrow?'M63 19 Q76 14 83 18 L83 29 Q83 34 93 39 C104 47 100 66 90 69 Q73 76 56 68 C48 62 49 46 57 39 Q65 33 65 27Z':
      'M53 35 Q75 27 98 35 L95 42 C108 55 104 67 91 70 Q70 76 53 67 Q42 56 55 42Z',color);
    if(narrow){
      oval(73,18,11,3.8,-.03,'#b49b72');path('M63 18 l1 7 Q75 28 83 24 l1 -6Z','#b39a74');
      path('M63 28 Q73 31 84 27 M54 55 Q54 46 62 40',null,light,1.4);
    }else{
      oval(75,36,23,6.9,-.02,lidded?'#bba37a':color);
      path('M53 41 Q72 46 96 41 M51 51 Q49 61 58 65',null,'#f1dfbc',1.3);
      if(lidded){path('M51 33 L54 28 Q75 22 96 29 L99 34 Q75 40 51 33Z','#af966b');path('M58 28 q17 5 35 1',null,light,1);}
    }
    path('M61 68 Q74 72 86 68 M62 63 l2 3 M68 64 l2 3 M92 52 q3 5 0 10',null,ink,.7);
  }
  function log() {
    path('M-32 3 L22 -20 Q30 -20 34 -14 L35 -7 L-19 17Z',color);
    oval(-26,10,10,8,.67,color);
    oval(-26,10,6.2,4,.67,null,ink,.65);oval(-26,10,2.7,1.6,.67,null,ink,.65);
    path('M-16 6 Q1 -1 19 -12 M-8 6 l19 -8 M14 -10 l13 -6 M-16 12 l15 -6',null,ink,.63);
    if(row.art==='bamboo')path('M-9 -7 q7 0 8 12 M8 -15 q7 0 8 12',null,'#514f37',2.3);
  }
  function stacked() {
    for(const [i,x,y] of [[0,72,60],[1,77,53],[2,72,46]]){
      place(x,y,-.1-i*.02,1,()=>{
        path('M-40 5 L9 -16 42 -8 -8 14Z',color);path('M-40 5 l1 5 32 9 49 -21 0 -6 -50 22Z',color);
        path('M-34 7 l27 8 M-18 4 L19 -11 M-10 7 L25 -8',null,ink,.7);
        if(row.art==='cloth'||row.art==='mat')for(let k=0;k<10;k++)path('M'+(-25+k*4.8)+' '+(-1-k*1.8)+' l21 5',null,'#e8d6b3',.75);
      });
    }
  }
  function stone(x,y,s) {
    place(x,y,0,s,()=>{
      path('M-16 4 L-11 -10 0 -15 13 -11 20 -1 14 9 0 13 -12 11Z',color);
      path('M-10 -9 L0 -3 13 -10 M0 -3 L-4 9 M2 8 l7 -2 M12 3 l5 -3',null,ink,.8);
    });
  }
  switch(row.art){
    case 'grain':case 'beans':bowlOfGrain();break;
    case 'blossom':
      path('M27 67 C52 64 63 46 75 31 M54 58 Q73 64 99 52 M65 43 Q52 42 48 35',null,'#766c48',2.8);
      place(49,37,-.5,.77,blossom);place(73,32,.18,1.16,blossom);place(97,54,-.3,1,blossom);
      place(46,61,-1.75,.49,()=>leaf('#8e986a'));break;
    case 'herb':case 'leaf':case 'maple':
      path('M41 72 Q70 66 96 38 M58 66 Q63 47 57 35',null,ink,1.6);
      for(const [x,y,a,s] of [[53,67,-.73,.76],[58,61,-.1,.92],[68,63,.83,1.13],[80,54,.06,.92],[87,50,1.19,.75]]){
        place(x,y,a,s,()=>leaf(color,['herb','maple','seaweed'].includes(row.art)));
      }break;
    case 'kelp':case 'seaweed':
      for(const [x,y,a,k] of [[42,65,0,.91],[58,67,.12,1],[75,67,.2,.94]])place(x,y,a,k,()=>{
        path('M0 0 C16 -14 1 -25 14 -39 Q22 -47 26 -42 C17 -34 29 -29 19 -19 C12 -12 21 -6 9 1Z',color);
        path('M5 -2 Q15 -11 13 -17 T18 -36',null,ink,.9);
        if(row.art==='seaweed'){
          path('M10 -12 Q0 -13 -2 -23 Q5 -26 12 -18 M18 -27 Q28 -36 31 -32 Q30 -27 19 -22',color);
          path('M7 -4 Q15 -8 23 -6 Q18 0 8 0Z',color);
        }
      });break;
    case 'bud':
      for(const [x,y,a,k] of [[52,62,-.34,.92],[86,60,.31,1.08],[71,67,.17,.88]])place(x,y,a,k,()=>{
        path('M-1 1 Q-15 -5 -14 -21 Q-4 -21 -3 -13 Q-5 -28 2 -33 Q11 -29 9 -17 L15 -23 Q19 -7 4 1Z',color);
        specks(15,1,-23,7,5,(px,py)=>oval(px,py,1.8,1.6,0,'#d5cb91',ink,.5));
        path('M0 1 Q-4 -12 -10 -17 M1 -2 Q5 -9 10 -16',null,ink,.7);
      });break;
    case 'mushroom':
      for(const [x,y,k] of [[91,64,.82],[57,64,1.12],[77,71,.7]])place(x,y,-.13,k,()=>{
        path('M-3 -19 C-1 -12 -9 0 -6 3 Q-1 6 4 1 L7 -18Z','#d1b994');
        path('M-20 -15 Q-16 -30 -2 -33 Q15 -36 21 -19 Q5 -11 -20 -15Z',color);
        path('M-19 -15 Q0 -7 20 -19 M-10 -16 l8 -1 M7 -17 l9 -3',null,ink,.8);
      });break;
    case 'citrus':case 'peach':case 'walnut':case 'chestnut':
      for(const [x,y,s] of [[89,49,.86],[60,53,1.05]])place(x,y,0,s,()=>{
        path(row.art==='chestnut'?'M-19 6 Q-19 -4 -2 -22 Q12 -14 18 0 Q25 18 9 19 Q-16 22 -19 6Z':
          'M-20 1 Q-20 -18 -6 -20 Q-1 -22 4 -18 C20 -23 26 -5 21 8 Q15 23 -4 20 Q-19 18 -20 1Z',color);
        if(row.art==='peach'||row.art==='walnut')path('M1 -17 Q-7 -6 3 15 M-14 -4 q-3 6 3 12',null,ink,1);
        if(row.art==='chestnut')path('M-17 9 Q1 3 19 9 C18 23 -10 24 -17 9Z','#c3ab86');
        if(row.art==='citrus')specks(15,1,2,16,12,(px,py)=>oval(px,py,.65,.6,0,ink,null));
        if(row.art==='citrus'||row.art==='peach')place(1,-17,-1.1,.47,()=>leaf('#86956b'));
        if(row.art==='walnut')path('M-14 -9 q4 3 2 8 t4 9 M10 -12 q-5 8 1 12 t-3 10',null,ink,1.15);
      });break;
    case 'lotus':case 'root':
      place(75,51,-.35,1,()=>{
        path('M-33 -13 Q-23 -20 5 -15 L29 -12 30 10 Q18 17 -27 14Z',color);
        oval(-24,0,13,15,0,color);oval(20,-2,15,18,-.1,color);
        if(row.art==='lotus')for(let j=0;j<7;j++){const a=j*.898;oval(20+Math.cos(a)*9,-2+Math.sin(a)*11,2.5,3.4,a,'#a28a6b',ink,.6);}
        path('M-14 -8 q11 -2 21 1 M-12 7 l13 0',null,ink,.8);
      });break;
    case 'powder':case 'paste':powder();break;
    case 'crystal':case 'ice':case 'pearls':
      dish();
      if(row.art==='pearls')specks(18,75,45,29,8,(x,y)=>oval(x,y,4.3,3.9,0,color));
      else for(let i=0;i<(row.art==='ice'?4:18);i++){const x=49+random()*46,y=38+random()*13;place(x,y,.2*random(),row.art==='ice'?.65:.19+random()*.15,()=>stone(0,0,1));}
      break;
    case 'tofu':
      for(const [x,y,k] of [[87,47,.83],[62,56,1.1]])place(x,y,-.15,k,()=>{
        path('M-23 -8 L3 -21 24 -10 21 5 -1 14 -22 7Z',color);
        path('M-22 -8 L1 -16 21 -9 Q5 -2 -22 -8Z','#8f673e');
        path('M-17 -7 Q3 -5 18 -10',null,light,1.1);
        specks(20,0,3,13,4,(x,y)=>oval(x,y,.75,.5,.2,'#936e45',null));
      });break;
    case 'sheet':case 'boards':case 'cloth':case 'paper':case 'mat':stacked();break;
    case 'bottle':pot(true,true);break;
    case 'jar':pot(true,false);break;
    case 'pot':pot(false,false);break;
    case 'water':
      pot(false,false);
      oval(75,36,19.5,4.6,0,'#9cb4b1',null);
      path('M62 35 q7 -3 18 -2 M76 38 l11 -1',null,light,1.3);break;
    case 'rope':case 'ribbon':
      for(let i=0;i<4;i++){
        oval(72+i,59-i*3,29-i*2,10.5,-.12,null,ink,5.6);
        oval(72+i,59-i*3,29-i*2,10.5,-.12,null,color,3.6);
      }
      path('M48 57 Q20 42 37 34 Q55 28 71 39 M92 54 Q117 56 116 66',null,ink,4);
      path('M48 57 Q20 42 37 34 Q55 28 71 39 M92 54 Q117 56 116 66',null,color,2.5);break;
    case 'logs':case 'bamboo':case 'trough':
      for(const [x,y,s] of [[64,55,.94],[84,59,.97],[74,46,.98]])place(x,y,0,s,log);break;
    case 'lumps':case 'blocks':case 'stones':
      stone(88,51,1.07);stone(59,48,1.19);stone(73,60,.87);break;
    case 'tiles':
      for(let i=0;i<4;i++)place(44+i*13,58-i,-.16,1,()=>{
        path('M-9 7 Q-5 -12 4 -9 L32 -26 Q21 -26 17 -14 L-9 7Z',color);
        path('M-9 7 Q-4 -12 4 -9 Q13 -6 13 4 L8 5 Q6 -5 2 -5 Q-3 -5 -5 7Z',color);
        path('M6 -9 L33 -27 M11 -3 l25 -16',null,ink,.7);
      });break;
    case 'shell':
      for(const [x,y,a] of [[58,63,-.35],[93,57,.35]])place(x,y,a,.86,()=>{
        path('M-3 4 Q-25 -4 -24 -19 Q-25 -29 -17 -28 Q-13 -35 -6 -32 Q0 -38 6 -31 Q14 -34 18 -26 Q30 -27 28 -16 Q24 -2 3 4Z',color);
        for(let i=-3;i<=3;i++)path('M0 2 L'+(i*6.9)+' '+(-29+Math.abs(i)*3),null,ink,.7);
      });break;
    case 'cotton':
      for(let i=0;i<15;i++){const a=i*2.4,r=Math.sqrt(i)*6.4;oval(73+Math.cos(a)*r,51+Math.sin(a)*r*.55,13,10,.3,color,ink,.7);}break;
    case 'fitting':
      for(const [x,y,a] of [[59,54,-.32],[90,47,.19]])place(x,y,a,1,()=>{
        path('M-19 -10 L9 -15 22 -8 22 8 15 11 15 -1 8 -7 -18 -4Z',color);
        oval(0,-10,2.2,1.4,0,ink);oval(-10,-8,2.2,1.4,0,ink);
      });break;
    case 'straw':
      for(let j=0;j<29;j++){const x=40+random()*16,y=55+random()*14,top=80+random()*30;
        path('M'+x+' '+y+' Q72 47 '+top+' '+(20+random()*16),null,ink,1.8);
        path('M'+x+' '+(y-.5)+' Q72 47 '+top+' '+(20+random()*16),null,color,1.1);}
      path('M61 48 q10 1 13 9 M64 46 q10 1 13 9',null,ink,2);break;
    case 'seedbag':
      path('M47 36 L43 23 Q50 19 57 23 L66 20 76 24 87 21 83 37 Q99 50 100 63 Q88 75 57 71 Q36 70 40 59Z','#c7b08b');
      path('M45 36 Q62 41 83 36 M46 38 Q65 44 83 38 M56 41 Q46 51 45 61 M74 42 q12 10 15 20',null,ink,1.1);
      place(65,61,.35,.34,()=>leaf(color));specks(13,107,67,10,5,(x,y)=>oval(x,y,2.2,1.3,.42,color,ink,.5));break;
    default:throw new Error('Missing bag illustration: '+row.art);
  }
  return canvas;
}
