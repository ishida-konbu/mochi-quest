// Ranks are construction choices. Several historical product names describe
// an eave, a supporting member or a silhouette without naming its covering.
const covers={
  river:    ['board','board','board','board','board'],
  shrine:   ['board','board','board','shake','bark'],
  market:   ['board','board','kawara','kawara','kawara'],
  spring:   ['board','board','board','shake','bark'],
  terraces: ['thatch','thatch','thatch','thatch','thatch'],
  coast:    ['seaBoard','seaBoard','seaBoard','seaBoard','seaBoard'],
  snow:     ['snowBoard','snowBoard','snowBoard','snowBoard','snowBoard'],
  autumn:   ['board','board','board','shake','shake'],
  moon:     ['thatch','thatch','thatch','thatch','thatch'],
  dawn:     ['board','board','board','board','board'],
  kyo:      ['board','shake','kawara','bark','bark'],
  peach:    ['board','gardenTile','gardenTile','gardenTile','gardenTile'],
  ryugu:    ['seaBoard','shell','shell','shell','shell'],
  todaiji:  ['templeKawara','templeKawara','templeKawara','templeKawara','templeKawara'],
  inari:    ['board','board','board','bark','bark'],
  tsuruga:  ['seaBoard','seaBoard','seaBoard','seaBoard','seaBoard'],
  sakai:    ['board','kawara','kawara','kawara','kawara'],
};
const specs={
  board:{label:'割板葺き',material:'roofBoard'},seaBoard:{label:'押縁の板葺き',material:'roofBoard'},
  snowBoard:{label:'雪落としの板葺き',material:'roofBoard'},shake:{label:'柿葺き',material:'roofBoard'},
  bark:{label:'檜皮風葺き',material:'roofBark'},thatch:{label:'茅葺き',material:'roofThatch'},
  kawara:{label:'本瓦葺き',material:'roofTile'},templeKawara:{label:'寺院の本瓦葺き',material:'templeTile'},
  gardenTile:{label:'青瓦葺き',material:'roofTile'},shell:{label:'貝板葺き',material:'shellTile'},
};
export const roofCoverType=(region,rank)=>covers[region]?.[rank-1];
export const roofCoverSpec=type=>specs[type];
export const roofMaterialReplacements=Object.freeze({
  'p5.market.r2.roof':'roofTile',
  'p5.peach.r2.roof':'roofBoard','p5.peach.r3.roof':'roofBoard','p5.peach.r4.roof':'roofBoard','p5.peach.r5.roof':'roofBoard',
  'p5.ryugu.r5.roof':'roofBoard','p5.todaiji.r1.roof':'roofBoard','p5.todaiji.r4.roof':'roofBoard',
  'p5.shrine.r4.roof':'roofBark','p5.spring.r4.roof':'roofBark','p5.autumn.r4.roof':'roofBark','p5.autumn.r5.roof':'roofBark','p5.kyo.r2.roof':'roofBark',
});
