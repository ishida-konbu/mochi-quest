// The same bills and coordinates which the editor places also draw the plan.
// No independent diagram can drift away from the playable building.
import {packagePlan} from './p5-build-plan.js';
import {REGIONAL_MODULES as defs} from './p5-build-catalog.js';
import {roofCoverType,roofCoverSpec} from './p55-roof-cover-types.js';

const outlook={
  coast:'浜から網を運び、潮水を切ってから奥の寝間へ上がる漁家。',
  terraces:'刈った稲を庭に運び込み、選別と保存をして暮らす農家。',
  market:'街道側で客と品を迎え、奥で帳付けと家の暮らしを営む商家。',
  sakai:'器や金物を見世に出し、通り庭を荷運びにも使う町家。',
  kyo:'客を迎える座と、御簾の奥で身支度をする部屋をもつ京の住まい。',
  todaiji:'膳を運ぶ人と客を庭で迎え、広い軒下を通して座につなぐ館。',
  peach:'果実を手入れする暮らしと庭を見る仙亭を結ぶ住まい。',
  snow:'雪を払う入口、乾かす場所、風を避けて休む奥をもつ雪国の家。',
  river:'荷を積み替える渡し場と陸の暮らしをつなぐ家。',
  shrine:'切り出した竹を扱い、簀子縁から庭の客を迎える家。',
  spring:'湯場の濡れた仕事と着替えや休息の場所を分ける宿。',
  autumn:'木の実や楓材を仕分ける工房と、谷に面した座をもつ家。',
  moon:'供え物を整え、薄野の月を縁から眺める家。',
  dawn:'浦から餅を運び、祝いの膳を組む家。',
  ryugu:'潮水を落として貝を扱い、庭に面した座で客を迎える家。',
  inari:'参道から供え物を受け取り、奥で膳を整える家。',
  tsuruga:'港の荷を受け、昆布と船具を乾かしてしまう家。'
};
// Early houses have one sleeping bay or one sleeping bay and one work bay.
const smallHomes={
  river:['舟待ちのあいだ、渡し守が一間で足を休める小屋。','舟から上がったら、高床の仕事場で川道具を整え、隣の寝間で休む。'],
  shrine:['竹を切る合間に腰を下ろし、そのまま泊まれる一間。','蒸籠を組む職人の小さな家。寝間に続く縁で竹仕事の手を休める。'],
  market:['街道で豆を売る人が荷と一緒に泊まる一間。','土間の見世に餅を並べ、商いが済んだら隣の寝間へ引き上げる。'],
  spring:['峠を越える旅人が、湯上がりに体を休める一間。','濡れ物を扱う水仕事の間を寝間から分けた湯治の家。'],
  terraces:['畦仕事の合間に休み、田のそばに泊まれる農小屋。','刈り取った稲束は搬入土間へ。泥のついた履物を脱いで寝間へ上がる。'],
  coast:['浜の漁師が網を手元に置き、次の出漁まで一間で休む小屋。','海から上げた道具は水仕事の間へ。水が切れる床を寝間の脇に設けた。'],
  snow:['雪囲いの内で体を休める、一間だけの冬の小屋。','風除け戸を開けて土間で履物の雪を払い、もう一枚の戸を引いて寝間に入る。'],
  autumn:['谷で木を切り、木の実を集める人が泊まる一間。','木工師の寝間に縁をつなぎ、谷へ向けて仕事の手を休める場所を取った。'],
  moon:['薄野で月の出を待つ人のための一間。','寝間の外に縁を取り、餅を供える晩はそこから月の出を待つ。'],
  dawn:['祝いの餅を用意する人が浦で夜を明かす一間。','浦に面した縁と寝間を並べ、祝いの膳を出す日には縁を使う。'],
  kyo:['京に暮らす家族が仕事の合間に寝起きする町小屋。','通りに向けた見世で餅を商い、隣の一間を家族の寝間に使う京町家。'],
  peach:['桃の木の番をする人が園のそばで眠る一間。','桃園を訪ねた客を迎える座を、家人の寝間の隣に設けた家。'],
  ryugu:['潮の仕事の合間に休む、竜宮の小さな一間。','潮藻を扱う水仕事の間から、乾いた寝間へ上がる工房の家。'],
  todaiji:['門の外で膳を運ぶ人が泊まる、瓦葺きの一間。','瓦屋の軒の下に客座と寝間を並べ、門外で客を迎える。'],
  inari:['稲荷へ通う人が参道のそばで一夜を過ごす一間。','参道に面した見世で品を受け渡し、その隣を家人の寝間にした。'],
  tsuruga:['波止場で荷を揚げる人が次の船を待つ一間。','港から届く荷を搬入土間に置き、寝間に荷役の泥を持ち込まない。'],
  sakai:['鍛冶町で働く人が泊まり、朝の仕事に備える一間。','通りに面して見世を開き、客の立つ場所と寝間を分けた商家。']
};
const rooms={B:['寝間','#d7b8a2'],T:['見世','#ce936e'],E:['搬入土間','#b79871'],Q:['水仕事','#90aca7'],
 W:['仕事場','#b4a078'],M:['食事の間','#c8bc8e'],S:['物置','#a59a82'],H:['客座','#b2b786'],
 V:['縁','#d8c39a'],A:['通り庭','#c3aa86'],kitchen:['炊事場','#cbac82'],bath:['湯殿','#9cb8b0']};
const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
export const houseRoofLabel=d=>roofCoverSpec(roofCoverType(d.region,d.rank)).label;
function draw(canvas,def,plan){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const areas=plan.filter(p=>['floor','kitchen','bath'].includes(defs[p.kind].part)).map(p=>{
    const d=defs[p.kind],utility=d.part!=='floor';
    return {x:p.x,z:p.z,w:d.width,h:d.depth,role:utility?d.part:p.roomRole??(p.surfaceUse==='veranda'?'V':'B')};
  });
  const left=Math.min(...areas.map(a=>a.x-a.w/2)),right=Math.max(...areas.map(a=>a.x+a.w/2)),
    back=Math.min(...areas.map(a=>a.z-a.h/2)),front=Math.max(...areas.map(a=>a.z+a.h/2));
  const s=Math.min((w-58)/(right-left),(h-42)/(front-back));
  const x=u=>w*.5+(u-(left+right)/2)*s,y=v=>h*.5+(v-(front+back)/2)*s;
  ctx.fillStyle='#f6f0dc';ctx.fillRect(0,0,w,h);
  for(const a of areas){
    const [label,color]=rooms[a.role]??rooms.B;
    ctx.fillStyle=color;ctx.fillRect(x(a.x-a.w/2),y(a.z-a.h/2),a.w*s,a.h*s);
    ctx.strokeStyle='#8b7e66';ctx.lineWidth=1;ctx.strokeRect(x(a.x-a.w/2),y(a.z-a.h/2),a.w*s,a.h*s);
    ctx.fillStyle='#2b3027';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='500 '+Math.min(22,a.w*s*.23,a.h*s*.39)+'px system-ui,sans-serif';
    ctx.fillText(label,x(a.x),y(a.z),a.w*s-3);
  }
  for(const p of plan.filter(p=>['wall','fitting'].includes(defs[p.kind].part))){
    const wall=defs[p.kind].part==='wall',L=p.length??3.2,c=Math.cos(p.yaw),sn=Math.sin(p.yaw);
    const a=wall?-L/2+.025:.08,b=wall?-.05:L/2-.08;
    ctx.beginPath();ctx.moveTo(x(p.x+a*c),y(p.z-a*sn));ctx.lineTo(x(p.x+b*c),y(p.z-b*sn));
    ctx.strokeStyle=wall?'#443b30':'#746c5b';ctx.lineWidth=wall?3.2:1.2;ctx.stroke();
  }
  return [...new Set(areas.map(a=>rooms[a.role]?.[0]).filter(Boolean))];
}
export function showHousePlan(def){
  const dialog=el('dialog');dialog.className='house-plan-sheet';dialog.setAttribute('aria-labelledby','house-plan-heading');
  const close=el('button','閉じる');close.type='button';close.autofocus=true;close.onclick=()=>dialog.close();
  const title=el('h2',def.name);title.id='house-plan-heading';
  const material=el('p','第'+def.rank+'段　'+houseRoofLabel(def));material.className='plan-cover';
  const canvas=el('canvas');canvas.width=790;canvas.height=420;canvas.setAttribute('role','img');
  const plan=packagePlan(def),roomNames=draw(canvas,def,plan);
  canvas.setAttribute('aria-label',roomNames.join('・')+'の平面配置');
  const estateStages=['庭から上がる客を寝殿の広い座に通し、道具は脇の物置に納める。',
    '東西の対屋は家人が寝起きする棟。客座から寝間へ入る。',
    '屋根のある渡殿を歩き、庭を横切らずに寝殿と対屋を行き来する。',
    '庭水盤を前に、釣殿の座で庭を眺める。',
    '独立した炊事棟の土間で食材を受け、仕事場で膳を整える。',
    '離れの湯殿へは縁から入り、水仕事の床を通って入浴する。'];
  const purpose=(def.region==='kyo'&&def.stage?estateStages[def.stage-1]:null)??smallHomes[def.region]?.[def.rank-1]??(def.region==='kyo'&&def.rank===3
    ? '見世と家の手仕事を坪庭越しに分け、通り庭から奥へ抜ける京町家。' : outlook[def.region]);
  const desc=el('p',purpose),key=el('p','この設計にある場所　'+roomNames.join('・'));
  dialog.append(close,title,material,canvas,desc,key);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);dialog.showModal();
}
