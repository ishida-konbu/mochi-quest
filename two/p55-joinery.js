// A constant-thickness strip bent in the plane of the panel. Consecutive
// sections share their mitres, including the last section of a closed hoop.
export function moulding(b,finish,color,path,z,width,depth,closed=false) {
  const n=path.length;
  const direction=(from,to)=>{
    const dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)||1;
    return [-dy/len,dx/len];
  };
  const halves=path.map((p,i)=>{
    const before=path[(i+n-1)%n],after=path[(i+1)%n];
    const left=!closed&&i===0?direction(p,after):direction(before,p);
    const right=!closed&&i===n-1?left:direction(p,after);
    const scale=width*.5/Math.max(.22,1+left[0]*right[0]+left[1]*right[1]);
    const nx=(left[0]+right[0])*scale,ny=(left[1]+right[1])*scale;
    return [[p[0]+nx,p[1]+ny,z+depth/2],[p[0]-nx,p[1]-ny,z+depth/2],
      [p[0]-nx,p[1]-ny,z-depth/2],[p[0]+nx,p[1]+ny,z-depth/2]];
  });
  let along=0;
  for(let i=0;i<(closed?n:n-1);i++){
    const next=(i+1)%n,a=halves[i],c=halves[next];
    const end=along+Math.hypot(path[next][0]-path[i][0],path[next][1]-path[i][1]);
    for(let j=0;j<4;j++) {
      const k=(j+1)%4,across=j%2?depth:width;
      b.face(finish,color,[a[j],a[k],c[k],c[j]],{uvs:[[along,0],[along,across],[end,across],[end,0]]});
    }
    along=end;
  }
  if(!closed){b.face(finish,color,halves[0]);b.face(finish,color,[...halves[n-1]].reverse());}
}
export function ellipse(x,y,rx,ry,count=24) {
  return Array.from({length:count},(_,i)=>{const a=i*2*Math.PI/count;return [x+rx*Math.cos(a),y+ry*Math.sin(a)];});
}
export function petalWheel(b,finish,tint,x,y,z,r,count=5){
  for(let i=0;i<count;i++){
    const a=Math.PI*(2*i/count+.5),co=Math.cos(a),si=Math.sin(a);
    const points=[[.08,0],[.30,-.19],[.68,-.29],[.94,-.21],[1,-.09],[.88,0],[1,.09],[.94,.21],[.68,.29],[.30,.19]];
    moulding(b,finish,tint,points.map(([u,v])=>[x+r*(u*co-v*si),y+r*(u*si+v*co)]),z,.014,.027,true);
  }
}
// The flattened cup has a recessed back and raised rim; the player's existing
// world-space grip lies on the near edge. Both faces remain operable.
export function fingerPull(b,x,y,z,side,scale=1){
  const rx=.034*scale,ry=.092*scale,lip=z+.010*side;
  const outline=ellipse(x,y,rx,ry,24);
  moulding(b,'forgedIron','#6d6150',outline,lip,.009*scale,.008,true);
  const edge=outline.map(([u,v])=>[u,v,lip]);
  const inner=ellipse(x,y,rx*.72,ry*.85,24).map(([u,v])=>[u,v,z-.005*side]);
  for(let i=0;i<edge.length;i++){
    const j=(i+1)%edge.length;
    b.face('forgedIron','#877961',[edge[i],edge[j],inner[j],inner[i]]);
  }
  b.face('forgedIron','#483d33',side>0?inner:[...inner].reverse());
}
