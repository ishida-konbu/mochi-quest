// Numeric IDs are appended to the existing joinery atlas contract. Only new
// regional meshes use these branches. Color textures are decoded by Three;
// the relief atlas and shader-derived roughness remain in linear space.
export const regionalFinishes = [
  'planedWood', 'dampWood', 'forgedIron', 'firedTile', 'limeWall',
  'screenPaper', 'dampStone', 'cutTimber', 'urushi', 'quarryStone', 'gardenWater', 'thatchStem', 'kilnGlaze', 'nacre',
  'strawButt', 'cypressBark', 'barkEdge', 'splitBoard', 'gardenCeramic',
];

export const regionalFinishShader = `
  // Low-frequency mottling is continuous in UV space. Filter the fine
  // striations explicitly so distant roof courses and paper do not shimmer.
  float joinHash(vec2 p) {return fract(sin(dot(p,vec2(37.1,71.7)))*23641.3);}
  float joinNoise(vec2 p) {
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(joinHash(i),joinHash(i+vec2(1.,0.)),f.x),
               mix(joinHash(i+vec2(0.,1.)),joinHash(i+1.),f.x),f.y);
  }
  float filteredLine(float phase) {
    return cos(phase)*(1.-smoothstep(.6,3.14,fwidth(phase)));
  }
  vec3 sampleCell(sampler2D tex,vec2 uv,vec2 cell) {
    return textureGrad(tex,(cell+.03125+.9375*fract(uv))*.5,.46875*dFdx(uv),.46875*dFdy(uv)).rgb;
  }
  // Torn bast fibres stop and restart at irregular intervals. The split
  // board beside them carries continuous, gently wandering growth lines.
  float barkFissure(vec2 p) {
    float skew=joinNoise(p*vec2(6.,3.))*.043;
    vec2 strand=vec2(p.x*9.,(p.y+skew)*61.);
    float fissure=smoothstep(.40,.78,joinNoise(strand));
    return fissure*(.20+.8*joinNoise(p*vec2(15.,5.)))*
      (1.-smoothstep(.4,1.5,max(fwidth(strand.x),fwidth(strand.y))));
  }
  float splitGrain(vec2 uv) {
    return filteredLine(uv.y*74.+2.6*joinNoise(uv*vec2(.78,4.1))+.75*sin(uv.x*3.6));
  }
  vec3 regionalColor(sampler2D map,float id,vec2 uv) {
    float cloud=joinNoise(uv*3.7);
    if(id<17.5 || abs(id-24.)<.1) {
      float grain=dot(sampleCell(map,uv,vec2(0.,1.)),vec3(.26,.55,.19));
      float rings=filteredLine(uv.y*94.+2.4*joinNoise(uv*vec2(1.9,7.)));
      // Oiled, shaved and damp timber retain the board's chosen species dye.
      return vec3(.27+1.18*sqrt(grain)+.058*rings+.055*cloud)*(id>16.5 && id<17.5 ? vec3(.83,.81,.75) : vec3(1.));
    }
    if(id<18.5)return vec3(.74+.29*cloud+.047*filteredLine(uv.x*113.));
    if(id<19.5)return vec3(.77+.24*cloud+.06*joinNoise(uv*26.));
    if(id<20.5)return vec3(.86+.13*cloud+.047*joinNoise(uv*44.));
    if(id<21.5) {
      float fibre=dot(fibreTile(uv*vec2(.7,1.4),vec2(2.,1.)),vec3(.26,.55,.19));
      return vec3(.86+.18*fibre+.035*joinNoise(uv*vec2(4.,36.)));
    }
    if(id<22.5 || abs(id-25.)<.1) {
      float grit=dot(sampleCell(map,uv,vec2(0.,0.)),vec3(.26,.55,.19));
      return vec3(.63+.46*sqrt(grit)+.14*cloud)*(id<22.5 ? vec3(.75,.79,.79) : vec3(1.));
    }
    if(id<23.5) {
      vec2 p=uv*vec2(.91,1.09)-vec2(.37,.48);
      float r=length(p)*76.+1.3*sin(atan(p.y,p.x)*2.+length(p)*5.);
      return vec3(.91+.065*filteredLine(r)+.030*filteredLine(2.*r)+.035*cloud);
    }
    if(id<26.5)return vec3(.95+.035*filteredLine(uv.x*33.+sin(uv.y*18.)));
    if(id>33.5)return vec3(.83+.18*cloud+.045*joinNoise(uv*31.));
    if(id>32.5){
      float scars=joinNoise(uv*vec2(3.,46.));
      float grain=splitGrain(uv);
      return vec3(.79+.16*scars+.045*grain+.09*cloud);
    }
    if(id>31.5)return vec3(.72+.17*cloud+.14*filteredLine(uv.y*124.+3.*joinNoise(uv*vec2(7.,3.))));
    if(id>30.5){
      float fibres=barkFissure(uv);
      return vec3(.84+.12*cloud-.23*fibres+.073*joinNoise(uv*vec2(5.,21.)));
    }
    if(id>29.5){
      // Hollow stem mouths lie in a densely packed, staggered cut section.
      vec2 p=uv*vec2(53.,57.);p.x+=.5*mod(floor(p.y),2.);
      vec2 cell=floor(p),jitter=vec2(joinHash(cell),joinHash(cell+13.));
      float r=length(fract(p)-(.34+.32*jitter));
      float aa=max(.028,max(fwidth(uv.x*53.),fwidth(uv.y*57.))*.5);
      float visible=1.-smoothstep(.23,.83,aa);
      float opening=(1.-smoothstep(.19-aa,.19+aa,r))*visible;
      float rim=(1.-smoothstep(.36-aa,.36+aa,r))*visible;
      return vec3(.84+.16*cloud+.18*rim-.60*opening);
    }
    if(id>28.5) {
      float band=filteredLine(uv.y*55.+sin(uv.x*18.)*1.7);
      return vec3(.94+.039*band,.96+.027*band,.97-.032*band);
    }
    if(id>27.5)return vec3(.88+.14*cloud-.083*smoothstep(.68,.88,joinNoise(uv*67.)));
    float straw=dot(fibreTile(uv*vec2(.68,2.2),vec2(2.,0.)),vec3(.26,.55,.19));
    float ribs=filteredLine(uv.y*285.+3.4*joinNoise(uv*vec2(1.8,11.)));
    float fine=filteredLine(uv.y*471.+2.6*joinNoise(uv*vec2(1.1,19.)));
    float clumps=joinNoise(uv*vec2(2.3,37.));
    return vec3(.48+.48*straw+.105*ribs+.048*fine+.18*clumps+.085*cloud);
  }
  float regionalRoughness(float id,vec2 uv) {
    float n=joinNoise(uv*10.);
    if(id<16.5)return .66+.13*n;
    if(id<17.5)return .32+.14*n;
    if(id<18.5)return .37+.23*n;
    if(id<19.5)return .49+.16*n;
    if(id<20.5)return .91+.06*n;
    if(id<21.5)return .91;
    if(id<22.5)return .33+.15*n;
    if(id<23.5)return .79+.10*n;
    if(id<24.5)return .27+.12*n;
    if(id<25.5)return .77+.15*n;
    if(id<26.5)return .19;
    if(id>33.5)return .39+.14*n;
    if(id>32.5)return .76+.14*n;
    if(id>29.5)return .87+.10*n;
    if(id>28.5)return .32+.06*n;
    if(id>27.5)return .28+.14*n;
    return .86+.10*n;
  }
`;
export const regionalNormals = `
  if(craftFinish>15.5) {
    vec2 uv=vNormalMapUv;
    bool timber=craftFinish<17.5 || abs(craftFinish-24.)<.1;
    bool mineral=abs(craftFinish-22.)<.1 || abs(craftFinish-25.)<.1;
    if(abs(craftFinish-27.)<.1){
      float ribs=filteredLine(uv.y*285.+3.4*joinNoise(uv*vec2(1.8,11.)));
      normal=normalize(tbn*normalize(vec3(.018*ribs,.19*ribs,1.)));
    }
    if(abs(craftFinish-31.)<.1) {
      float edge=barkFissure(uv+vec2(0.,.007))-barkFissure(uv-vec2(0.,.007));
      normal=normalize(tbn*normalize(vec3(edge*.036,edge*.29,1.)));
    }else if(abs(craftFinish-32.)<.1){
      normal=normalize(tbn*normalize(vec3(0.,filteredLine(uv.y*151.+2.3*joinNoise(uv*vec2(1.9,7.)))*.14,1.)));
    }else if(abs(craftFinish-33.)<.1){
      normal=normalize(tbn*normalize(vec3(0.,splitGrain(uv)*.067,1.)));
    }
    if(timber || mineral) {
      vec3 relief=sampleCell(normalMap,uv,timber ? vec2(0.,1.) : vec2(0.,0.))*2.-1.;
      relief.xy*=timber ? .34 : .63;
      normal=normalize(tbn*normalize(relief));
    }
  }
`;
