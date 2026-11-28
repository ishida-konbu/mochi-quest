// The ridge and all four edges live in pavilion coordinates, even when a
// building is stored as independent 3.2 × 2.8 m roof modules.
const profiles = {
  // The ridge fraction is 1 for a gable and approaches zero for a pavilion.
  // Eave projection is measured from the post line, in metres.
  river:    {rise:.68, eaveX:.26,eaveZ:.48,ridge:1,  bow:.03, lift:0},
  shrine:   {rise:.90, eaveX:.28,eaveZ:.48,ridge:.76,bow:.08, lift:.07},
  market:   {rise:.87, eaveX:.12,eaveZ:.28,ridge:1,  bow:0,   lift:0},
  spring:   {rise:1.16,eaveX:.29,eaveZ:.38,ridge:1,  bow:.04, lift:0},
  terraces: {rise:1.54,eaveX:.36,eaveZ:.41,ridge:.49,bow:0,   lift:0},
  coast:    {rise:.46, eaveX:.14,eaveZ:.22,ridge:1,  bow:0,   lift:0},
  snow:     {rise:2.25,eaveX:.34,eaveZ:.21,ridge:1,  bow:0,   lift:0},
  autumn:   {rise:.98, eaveX:.39,eaveZ:.51,ridge:.68,bow:.14, lift:.13},
  moon:     {rise:1.10,eaveX:.50,eaveZ:.53,ridge:.33,bow:.14, lift:.18},
  dawn:     {rise:.62, eaveX:.21,eaveZ:.37,ridge:.74,bow:.06, lift:.06},
  kyo:      {rise:1.0, eaveX:.50,eaveZ:.59,ridge:.56,bow:.16, lift:.13},
  peach:    {rise:1.24,eaveX:.48,eaveZ:.54,ridge:.40,bow:.29, lift:.74},
  ryugu:    {rise:.95, eaveX:.42,eaveZ:.46,ridge:.24,bow:.20, lift:.35},
  todaiji:  {rise:1.03,eaveX:.56,eaveZ:.62,ridge:.65,bow:.15, lift:.20},
  inari:    {rise:1.22,eaveX:.39,eaveZ:.40,ridge:1,  bow:.15, lift:.12},
  tsuruga:  {rise:.78, eaveX:.22,eaveZ:.32,ridge:1,  bow:.02, lift:0},
  sakai:    {rise:1.02,eaveX:.16,eaveZ:.24,ridge:1,  bow:.03, lift:0},
};
export function roofSection(d,bay){
  const {i=0,j=0,nx=1,nz=1}=bay??{},p=profiles[d.region],grade=(d.rank-1)/4;
  const ex=p.eaveX*(.9+.19*grade),ez=p.eaveZ*(.9+.19*grade);
  const left=-1.60-(i===0?ex:0),right=1.60+(i===nx-1?ex:0);
  const back=-1.4-(j===0?ez:0),front=1.4+(j===nz-1?ez:0);
  const halfX=nx*1.6+ex,halfZ=nz*1.4+ez;
  const ridgeHalf=halfX*p.ridge,hipRun=halfX-ridgeHalf,curved=hipRun>.001;
  const rise=p.rise*(1+.18*grade)*nz**(d.region==='snow'?.72:.5);
  const cx=(i+.5-nx/2)*3.2,cz=(j+.5-nz/2)*2.8;
  function height(x,z){
    const X=Math.abs(x+cx),u=X/halfX,v=Math.abs(z+cz)/halfZ;
    const slope=curved?Math.max(v,(X-ridgeHalf)/hipRun):v;
    const fall=Math.max(0,1-slope);
    const wing=p.lift*(.83+.35*grade)*u**3*(.26+.74*v**2);
    const crest=d.region==='peach'?.17*(1+grade)*Math.min(1,X/ridgeHalf)**3*fall**2:0;
    return 2.50+rise*fall*(1-p.bow*slope*2)+wing+crest;
  }
  return {left,right,back,front,cx,cz,height,nearRidge:Math.abs(cz)<=1.4,curved,halfX,halfZ,ridgeHalf,hipRun};
}
