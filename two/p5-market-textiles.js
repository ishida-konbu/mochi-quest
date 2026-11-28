import * as T from './vendor/three.module.min.js';

// Shared, locally drawn dye and fibre swatches. Each panel maps onto its full
// swatch so the mat selvedges, loom direction and resist-dyed hems stay legible.
export const marketTiles={plain:0,timber:1,mat:2,reed:3,linen:4,flower:5,wave:6,diamond:7,shingle:8,tile:9,ceramic:10,shell:11};
let material;
function paintSwatch(ctx,key){
  const S=256;
  const line=(x,y,xx,yy,ink,width=1)=>{
    ctx.beginPath();ctx.strokeStyle=ink;ctx.lineWidth=width;
    ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
  };
  let seed=19;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  ctx.fillStyle='#f9f4e9';ctx.fillRect(0,0,S,S);
  if(key==='plain')return;
  if(key==='mat'||key==='reed'){
    for(let j=0;j<S;j+=4){
      const shade=Math.floor(178+45*rand());
      line(0,j,256,j,'rgb('+[shade+16,shade+6,shade-10]+')',2.4);
      line(0,j+1.5,256,j+1.5,'#f1e4c8');
    }
    for(let x=4;x<S;x+=key==='reed'?8:18)for(let j=0;j<S;j+=8){
      const k=j+(x%3)*2;
      line(x,k,x+.9,k+4,'#a89774',1.75);
      line(x+.8,k+4,x,k+8,'#dfd2ad',1.75);
    }
    if(key==='mat'){
      for(const y of [6,11,242,247])line(0,y,256,y,'#8a806b',2.8);
      for(const x of [3,251])line(x,0,x,256,'#b1a184',4);
    }
  }else if(key==='timber'||key==='shingle'||key==='tile'){
    for(let i=0;i<180;i++){
      const y=rand()*256,x=rand()*270-14;
      line(x,y,x+9+rand()*77,y+rand()*2-.8,'rgba(90,71,52,'+(.04+rand()*.18)+')',.5+rand()*1.5);
    }
    if(key==='shingle'){
      for(let y=0,row=0;y<S;y+=32,row++){
        line(0,y+2,256,y+2,'#a79e8c',3);line(0,y+4,256,y+4,'#fffbea',1.5);
        for(let x=(row%2)*24;x<S;x+=48)line(x,y+4,x+1,y+32,'#bcb3a4',2);
      }
    }
    if(key==='tile')for(let x=0;x<S;x+=24){
      for(let j=0;j<7;j++)line(x+j,0,x+j,256,'rgba(60,58,56,'+(.22-j*.027)+')',1.3);
      line(x+9,0,x+9,256,'#fff9eb',1.75);
      for(let y=28;y<256;y+=52)line(x+10,y,x+24,y+1,'#a29d91',1.8);
    }
  }else if(['flower','wave','diamond','linen'].includes(key)){
    ctx.fillStyle=key==='linen'?'#f4f1e6':'#848477';ctx.fillRect(0,0,S,S);
    const dye='#f8eed7';
    if(key==='flower'){
      ctx.strokeStyle=dye;ctx.lineWidth=5;ctx.beginPath();ctx.arc(128,125,47,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5;ctx.save();ctx.translate(128,125);ctx.rotate(a);
        ctx.fillStyle=dye;ctx.beginPath();ctx.moveTo(0,-6);ctx.bezierCurveTo(-27,-24,-11,-43,0,-33);
        ctx.bezierCurveTo(15,-45,26,-21,0,-6);ctx.fill();ctx.restore();
      }
    }
    if(key==='wave'){
      ctx.strokeStyle=dye;ctx.lineWidth=3;
      for(let j=0;j<3;j++)for(let i=-1;i<5;i++)for(const r of [8,15,22,29]){
        ctx.beginPath();ctx.arc(i*60+(j%2)*30,78+j*30,r,Math.PI,Math.PI*2);ctx.stroke();
      }
    }
    if(key==='diamond'){
      ctx.strokeStyle=dye;ctx.lineWidth=5;
      for(const [x,y] of [[128,104],[103,128],[153,128],[128,152]]){
        ctx.beginPath();ctx.moveTo(x,y-13);ctx.lineTo(x+15,y);ctx.lineTo(x,y+13);ctx.lineTo(x-15,y);ctx.closePath();ctx.stroke();
      }
    }
    if(key!=='linen')for(const y of [199,206,233])line(0,y,256,y,dye,y===206?4:2);
    for(let k=0;k<S;k+=3){
      line(k,0,k,256,'rgba(254,247,224,.065)');
      line(0,k,256,k,'rgba(72,59,48,.08)');
    }
  }else{
    for(let i=0;i<1500;i++){
      const x=rand()*S,y=rand()*S;
      line(x,y,x+1+rand()*4,y+1,'rgba(80,68,57,'+(.02+rand()*.08)+')');
    }
    if(key==='shell')for(let j=0;j<12;j++)line(128,243,j*26-15,0,'#ddceb6',2.5);
  }
}
export function marketFabricMaterial(){
  if(material)return material;
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=768;
  const ctx=sheet.getContext('2d');
  for(const [key,i] of Object.entries(marketTiles)){
    ctx.save();ctx.translate((i%4)*256,Math.floor(i/4)*256);ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip();
    paintSwatch(ctx,key);ctx.restore();
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
}
