// A table of contents, not a second implementation of the game's systems.
export function renderTravelMenu(body,{summary,open,settings,configure,sound,toggleSound,afterClose}){
  body.replaceChildren();
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const logo=el('img','travel-logo');logo.src='./assets/loading/logo-v3.webp';logo.alt='餅百景 Mochi Quest 2';logo.width=1100;logo.height=605;body.append(logo);
  const meta=el('div','travel-summary');
  for(const [label,value] of summary){const cell=el('div');cell.append(el('small','',label),el('strong','',value));meta.append(cell);}
  body.append(meta);
  const groups=[
    ['旅と物語',[
      ['絵巻地図','十七景・御朱印','map'],['物語','もち寄り帖・手掛かり','story'],
      ['職人に習う','依頼・手ほどき','living','lessons'],['配達帳','三条通知・届け先','journal']]],
    ['暮らし',[
      ['暮らし帖','暮らしの目次','living'],['風呂敷','素材・道具・依頼品','living','supplies'],
      ['餅づくり','レシピ・工房','living','craft'],['餅図鑑','習得・創作餅','living','book'],
      ['建てる','拠点・設計図','living','build'],['つくる','家具・道具','living','making'],
      ['仕入れと畑','市・農事','living','provisions'],['商い','販売所・売上','living','market'],
      ['ひと休み','寝床・お風呂','living','rest']]],
    ['旅の道具',[
      ['お顔カメラ','表情・写真撮影','photo'],['遊び方','操作・手引き','guide'],
      ['旅の記録','保存・書出・読込','files'],['音・描画設定','音量・遠景・カメラ','settings']]],
  ];
  for(const [name,items] of groups){
    const section=el('section','travel-group');section.append(el('h3','',name));const grid=el('div','travel-grid');
    for(const [title,hint,kind,leaf] of items){
      const b=el('button','travel-card');b.type='button';b.append(el('strong','',title),el('small','',hint));
      b.onclick=()=>['photo','settings'].includes(kind)?afterClose(kind):open(kind,leaf);grid.append(b);
    }
    section.append(grid);body.append(section);
  }
  const detail=el('details','travel-hud-settings');detail.append(el('summary','','画面表示（Dynamic HUD）'));
  const controls=el('div','travel-preferences');
  function field(label,c){const row=el('label','travel-setting');row.append(el('span','',label),c);controls.append(row);}
  function select(label,key,choices){
    const s=el('select');for(const [value,name] of choices){const o=el('option','',name);o.value=value;s.append(o);}
    s.value=String(settings[key]);s.onchange=()=>{settings={...settings,[key]:key==='mode'?s.value:Number(s.value)};configure(settings);};field(label,s);
  }
  function check(label,key){const c=el('input');c.type='checkbox';c.checked=settings[key];c.onchange=()=>{settings={...settings,[key]:c.checked};configure(settings);};field(label,c);}
  select('HUD表示','mode',[['dynamic','Dynamic HUD（標準）'],['full','詳細表示'],['immersive','絵巻鑑賞']]);
  select('自動格納まで','delay',Array.from({length:14},(_,i)=>[i+2,(i+2)+'秒']));
  select('待機時の操作部の濃さ','opacity',Array.from({length:71},(_,i)=>[i+30,(i+30)+'%']));
  check('HP・MPを常時表示','pinHealth');check('小地図を常時表示','pinMap');check('変身一覧を常時表示','pinModes');
  detail.append(controls,el('p','travel-hint','Uキー、または「HUD」ボタンで一時的に情報を表示できます。'));body.append(detail);
  const footer=el('div','travel-footer');
  const audio=el('button','choice',sound?'音を切る':'音を入れる');audio.type='button';audio.onclick=()=>{sound=toggleSound();audio.textContent=sound?'音を切る':'音を入れる';};
  const back=el('a','choice','作品選択へ');back.href='../';footer.append(audio,back);body.append(footer);
}
