import {stairTimbers} from './p55-free-frame.js';
import {hasGuestBlinds} from './p5-access.js';
import {frameRoof,frameRoofPanels} from './p55-frame-roof-section.js';
import {regionalMattress} from './p5-bed-layout.js';
import {trackBottom,leafTop} from './p55-door-track.js';
import {grainDelivery} from './p55-working-entrances.js';
import {counter,hasShopCounter} from './p55-shop-counter.js';
import {coverAppearance,crownAt} from './p55-roof-courses.js';
import {gableContacts,roofWeights} from './p55-regional-roof-joinery.js';
import {point} from './p5-build-survey.js';
import {furnitureDimensions} from './p55-furniture.js';
import {bedFrameContacts} from './p5-bedding-art.js';
import {bathEquipment} from './p5-bath-furnishings.js';
import {equipmentOn} from './p5-equipment.js';
import {kitchenStations} from './p5-kitchen-furnishings.js';
import {roofSection} from './p5-build-roof.js';
import {REGIONAL_MODULES as defs} from './p5-build-catalog.js';
import {bathDimensions,kitchenSite,fittingFraction} from './p5-installation.js';
import {addBenchSolids,addCookwareSolids,benchFrame,worktopPoint} from './living-layout.js';

export function installationContacts(s,add,parts){
  const d=defs[s.kind],L=s.length??3.2;
  const f=s.frame;
  if(f && ['post','beam','wall','fitting'].includes(d.part)){
    const append=add;
    add=(u,v,w,h,bottom,top,...args)=>append(u,v,w,h,bottom*f.height/2.5,top*f.height/2.5,...args);
  }
  switch(d.part){
    case 'floor':
      if(s.bearing?.width>f?.width)for(const sign of [-1,1])add(0,sign*(f.depth/2-.16),s.bearing.width+.12,.18,-.12,.07,'slab',true);
      if(s.stairRise)for(const t of stairTimbers(f,s.stairRise,s.storey,s.bearing)){
        const [x,y,z]=t.a,[,ey,ez]=t.b,segments=Math.max(1,Math.ceil(Math.abs(ez-z)/.28));
        for(let i=0;i<segments;i++){
          const a=y+(ey-y)*i/segments,b=y+(ey-y)*(i+1)/segments;
          add(x,z+(ez-z)*(i+.5)/segments,t.w,Math.max(t.w,Math.abs(ez-z)/segments),Math.min(a,b)-t.h/2,Math.max(a,b)+t.h/2);
        }
      }
      add(0,0,f?.width??3.2,f?.depth??2.8,f?-.13:-.04,.18,'floor',true);
      if(!f&&d.region==='terraces'&&s.surfaceUse==='earth'){
        const g=grainDelivery;
        add(g.x,g.z,g.width,g.depth,.18,g.top);
      }
      if(hasShopCounter(d.region,s.surfaceUse)){
        add(counter.x,counter.z,counter.width,counter.depth,.18,counter.top);
        for(const sign of [-1,1])add(counter.x+sign*.51,counter.z-.16,.041,.043,counter.top,1.995);
        add(counter.x,counter.z-.16,1.14,.068,1.53,1.995);
      }
      break;
    case 'post':add(0,0,.14+.016*d.rank,.14+.016*d.rank,.05,2.45);break;
    case 'beam':
      add(0,0,L+.045,.18,2.36,2.49,'slab',true);
      if(hasGuestBlinds(s))for(const side of [-1,1])add(side*(L/2-.39),.034,.615,.091,1.435,2.37);
      break;
    case 'wall':add(-L/4,0,L/2-.09,.14,.18,2.34);add(0,0,L,.15,2.35,2.44);add(0,.087,L,.111,trackBottom,2.44);break;
    case 'fitting':add(L*(.25-.5*fittingFraction(s)),.10,L*.50-.14,.09,.195,leafTop);break;
    case 'roof':{
      if(f){
        const roof=frameRoof(d,f),cover=coverAppearance(d.coverType,d);
        for(const r of frameRoofPanels(f,roof,s.storey)){
          const u=(r.left+r.right)/2,v=(r.back+r.front)/2;
          add(u,v,r.right-r.left,r.front-r.back,f.height-cover.thickness-.13,r.height(u,v),'slab',true);
          const surface=parts.at(-1);
          surface.roofSurface=(x,z)=>s.y+Math.max(r.height(u+x,v+z)+.02,f.roof==='full'?crownAt(cover,r,u+x,v+z):-Infinity);
          surface.roofUnderside=(x,z)=>s.y+r.height(u+x,v+z)-cover.thickness-.084;
        }
        break;
      }
      const r=roofSection(d,s.bay),u=(r.left+r.right)*.5,v=(r.back+r.front)*.5;
      const material=coverAppearance(d.coverType,d);
      // The footprint accelerates the terrain query. The actual support
      // follows the four roof planes, the rounded ridge and diagonal caps.
      add(u,v,r.right-r.left,r.front-r.back,2.50-material.thickness-.02,r.height(u,v)+.02,'slab',true);
      const weights=roofWeights(d,r);
      const shell=(x,z)=>{
        const X=Math.abs(x+u+r.cx),Z=Math.abs(z+v+r.cz);
        const base=r.height(x+u,z+v);
        let cover=material.grass?.028:.019;
        if(r.curved){
          const run=r.hipRun,len=Math.hypot(run,r.halfZ),offset=X-r.ridgeHalf;
          const across=Math.abs(r.halfZ*offset-run*Z)/len,along=(offset*run+Z*r.halfZ)/len;
          const radius=material.hipRadius;
          if(along>=0&&along<=len&&across<radius)cover=Math.max(cover,.035+Math.sqrt(radius**2-across**2));
        }
        for(const w of weights){
          const dist=Math.hypot((x+u-w.x)/w.w,(z+v-w.z)/w.depth);
          if(dist<1)cover=Math.max(cover,w.h-(w.h-.078)*Math.max(0,(dist-.72)/.28));
        }
        return s.y+Math.max(base+cover,crownAt(material,r,x+u,z+v));
      };
      const contact=parts.at(-1);contact.roofSurface=shell;
      contact.roofUnderside=(x,z)=>s.y+r.height(x+u,z+v)-material.thickness;
      gableContacts(d,r,add);
      break;
    }
    case 'bed':{
      const m=s.bedFit??regionalMattress(d.rank);
      add(m.x,.06*m.sz,m.width,m.depth,.02,.13,'floor',true);
      bedFrameContacts(d,(x,z,w,h,...rest)=>add(x*m.sx+m.offset,z*m.sz,w*m.sx,h*m.sz,...rest));break;
    }
    case 'linen':case 'cover':break;
    case 'pillow':{
      // A rolled pillow has a compressed edge at the mattress on either side.
      const m=s.bedFit??regionalMattress(d.rank);
      for(let j=0;j<7;j++){
        const f=(j-3)/3,z=-.87+.043*j-.129;
        add(m.x,z*m.sz,m.pillowWidth-.16*m.sx*Math.abs(f),.044*m.sz,.128,.16+.165*Math.sqrt(Math.max(0,1-f*f)),'floor',true);
      }
      break;
    }
    case 'rail':add(0,0,L,.11,0,.9);break;
    case 'basin':add(0,0,2.38,2.38,-.02,.35,'oval',true);break;
    case 'step':for(let i=0;i<3;i++)add(0,(i-1)*.24,1.15,.24,0,.08+(2-i)*.09,'floor',true);break;
    case 'furniture':{
      const [width,depth,height]=furnitureDimensions(d.name);
      add(0,0,width,depth,0,height);
      if(['coast','tsuruga'].includes(d.region)&&d.rank>1&&/棚|厨子/.test(d.name))
        add(0,-.196,.95,.09,height,1.582);
      if(d.region==='terraces'&&/米俵|稲束|米蔵/.test(d.name)&&/棚|厨子/.test(d.name))
        add(0,-.142,.99,.23,height,1.65);
      break;
    }
    case 'bath':{
      const {stove,pail,garden,shelf}=bathEquipment(d,s);
      for(const [prop,h] of [[stove,stove.height],[pail,.47],[garden,.41]])if(prop&&(prop!==stove||equipmentOn(s,'heater')&&s.bathLayout?.supply!=='spring')&&(prop!==pail||equipmentOn(s,'inlet')))add(prop.x,prop.z,prop.r*2,prop.r*2,0,h,'oval',true);
      for(const {center:[x,y,z],size:[w,h,depth]} of shelf)add(x,z,w,depth,y-h/2,y+h/2);
      const b=bathDimensions(d,s);
      if(equipmentOn(s,'tub')){
        const inner=b.layout?Math.min(b.waterScale,.90):b.innerFoot;
        for(let i=0;i<b.outline.length;i++){
          const [ax,az]=b.outline[i],[cx,cz]=b.outline[(i+1)%b.outline.length];
          const midX=(ax+cx)/2,midZ=(az+cz)/2,f=(1+inner)/2;
          const at=point(s,b.x+midX*f,b.z+midZ*f);
          const len=Math.hypot(cx-ax,cz-az);
          const thickness=Math.abs((cx-ax)*midZ-(cz-az)*midX)/len*(1-inner);
          parts.push({...at,yaw:s.yaw+Math.atan2(az-cz,cx-ax),w:len+.006,d:thickness,bottom:s.y+.035,top:s.y+b.lip+.015,kind:'floor',support:true});
        }
        // Clip the submerged support to each band of the chosen perimeter.
        const bands=Math.ceil(b.rz*2/.20);
        for(let j=0;j<bands;j++){
          const z=b.rz*((j+.5)*2/bands-1),xs=[];
          for(let k=0;k<b.outline.length;k++){
            const [ax,az]=b.outline[k],[cx,cz]=b.outline[(k+1)%b.outline.length];
            if((az>z)!==(cz>z))xs.push(ax+(cx-ax)*(z-az)/(cz-az));
          }
          if(xs.length===2)add(b.x+(xs[0]+xs[1])*.5,b.z+z,Math.abs(xs[1]-xs[0]),2*b.rz/bands,.015,b.bottom,'floor',true);
        }
        for(const step of [...b.steps,...b.innerSteps])add(b.x,step.z,step.width,step.depth,0,step.top,'floor',true);
        add(b.x,b.z,.80,1.05,b.bottom,b.seat,'oval',true);
        for(const v of [b.rail.z0+.042,b.rail.z1-.042])add(b.rail.x,v,.071,.071,0,b.rail.y);
        add(b.rail.x,(b.rail.z0+b.rail.z1)/2,.083,b.rail.z1-b.rail.z0,b.rail.y-.035,b.rail.y+.035);
      }
      add(0,b.screenZ,d.width*.90,.12,0,1.68);
      break;
    }
    case 'kitchen':{
      if(equipmentOn(s,'bench'))for(const bench of kitchenStations(d))add(bench.x,bench.z,bench.w,bench.d,0,bench.h+(bench.job==='wash'?.23:.09));
      const site=kitchenSite(s);
      const put=(x,z,rx,rz,yaw,top,kind,support,rise,bottom)=>{
        if(kind==='rushMat')return;
        parts.push({x,z,yaw,w:rx*2,d:rz*2,bottom,top,kind,support,rise});
      };
      add(0,0,3.70,3.70,-.09,.018,'floor',true);
      if(site.capabilities.some(c=>['simmer','fry','dry','soak','cool','puree','shave','grill'].includes(c))){
        const table=benchFrame(site.kitchen),at=worktopPoint(table,1.04,.58);
        parts.push({...at,yaw:table.yaw,w:.42,d:.55,bottom:s.y,top:s.y+.65,kind:'box',support:true});
      }
      if(site.equipment.bench)addBenchSolids(site.kitchen,s.y+.018,put);
      addCookwareSolids(site.kitchen,s.y+.018,put,site.floorY,site.equipment,site.cookware.stove);
      break;
    }
    default:
      if(d.mount==='garden'){
        const k=d.width/2.48;
        for(const x of [-.82,.82])add(x*k,0,.22*k,.22*k,0,2.16*k,'oval');
        add(0,0,2.05*k,.12*k,1.625*k,1.735*k);add(0,0,2.48*k,.20*k,2.06*k,2.35*k);
        break;
      }
      if(d.mount==='ridge'||d.mount==='eave'){add(0,0,d.width,d.depth,d.mount==='ridge'?0:-.13,d.mount==='ridge'?.8:.13);break;}
      add(0,0,d.width,d.depth,0,.66);break;
  }
}
