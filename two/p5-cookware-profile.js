// The open bowl, lid seat and handle sockets keep their registered dimensions.
// Distinctions are carried by the foot, fire chamber, steaming jacket and head.
const traditions={
  river:['drum','bent','clay'], shrine:['stump','split','clay'], market:['stone','iron','brick'],
  spring:['stone','split','stone'], terraces:['stump','bent','clay'], coast:['drum','iron','stone'],
  snow:['stone','bent','hearth'], autumn:['stump','bent','stone'], moon:['drum','split','clay'],
  dawn:['stump','bent','hearth'], kyo:['pedestal','split','white'], peach:['pedestal','split','brick'],
  ryugu:['stone','iron','white'], todaiji:['pedestal','bent','white'], inari:['pedestal','iron','brick'],
  tsuruga:['drum','bent','stone'], sakai:['stone','iron','hearth']
};
const profiles=new Map();
export function cookwareProfile(region,rank){
  const key=region+'/'+rank;
  if(profiles.has(key))return profiles.get(key);
  const [mortar,steamer,firebox]=traditions[region],stone=mortar==='stone';
  const spread=.91+.076*(rank-1);
  const profile={mortar,steamer,firebox,spread,rank,stone,
    tiers:Math.min(3,1+Math.floor((rank-1+(steamer==='split'?1:0))/2)),
    facets:mortar==='stump'?14:stone?24:48,
    headRadius:(mortar==='drum'?1.15:stone?.90:mortar==='pedestal'?.94:1.06)*(.96+.025*rank),
    headTint:stone?'#b48c67':mortar==='pedestal'?'#bb8863':'#c8a474',
    stoveTint:({clay:'#b19475',brick:'#a06c57',white:'#d4c6a6',hearth:'#70685f',stone:'#8c897c'})[firebox],
    mortarTint:stone?'#9a9a8a':mortar==='pedestal'?'#956b4e':mortar==='stump'?'#a2825d':'#bd9a76'};
  profiles.set(key,profile);return profile;
}
export function mortarOutline(base,style){
  const foot=({
    stone:[[.012,.015],[.37,.015],[.39,.058],[.35,.12],[.36,.24],[.438,.34],[.49,.50]],
    stump:[[.012,.015],[.385,.015],[.412,.055],[.405,.21],[.422,.42],[.452,.54]],
    drum:[[.012,.015],[.36,.015],[.382,.047],[.372,.12],[.32,.23],[.345,.39],[.45,.54]],
    pedestal:[[.012,.015],[.404,.015],[.42,.043],[.412,.09],[.28,.16],[.23,.25],[.265,.37],[.40,.49]]
  })[style.mortar];
  return [...foot.map(([x,y])=>[x*(.96+style.rank*.013),y]),...base.slice(8)];
}
