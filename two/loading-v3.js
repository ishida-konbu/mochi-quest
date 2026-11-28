(()=>{
  'use strict';
  const root=document.getElementById('loading');
  if(!root||!root.classList.contains('mq-loader-v3')||root.dataset.mqInitialized)return;
  root.dataset.mqInitialized='true';
  const status=root.querySelector('#loading-copy'),tip=root.querySelector('#loading-tip-copy'),bar=root.querySelector('#mq-progress'),pct=root.querySelector('#mq-percent'),label=root.querySelector('#mq-loading-label'),actions=root.querySelector('#load-actions');
  const defaultStatus='絵巻をひらいています…';
  // Source: the existing Mochi Quest 2 two/index.html loading-tip array (read from default branch).
  const originalTips=[
    '電動自転車なら遠出もすいすい。返却はどのポートでも。乗り捨て厳禁！',
    '木や岩に引っかかったら、草餅モード。すり抜けて道に戻ろう。',
    '団子は転がり続けるほど速くなる。長い一本道は、絶好の転がりどころ。',
    '羽二重餅でジャンプを長押しすると空へ。山の上から飛び立てば、もっと高くまで届くよ。',
    '桜川の大きなカメには乗れる。のんびりした顔でも、進むほど速くなる。',
    'MPが心細くなったら白餅に戻ろう。少しずつ力が戻ってくるよ。',
    'きなこ餅の三条通知は一度に八方向。背脂ラーメンで満腹なら、なんと二十四方向！',
    '漫画を読むと、しばらく足が速くなる。お餅の速足の秘訣は読書にあり。',
    '地図の「茶」は団子茶屋。縁台で団子とお茶をいただけば、HPもMPも満タンに。',
    '地図の朱色の「♨」はその土地の主湯。青墨の「湯」は道中にひっそり湧く脇湯。',
    '桜川を行き来する高瀬舟には、舟べりから乗れる。今日は橋を下から眺めてみよう。',
    '届け先を探すなら配達帳。動物を選ぶと、まだ通知を届けていない一匹の方角がわかるよ。',
    '次に誰を訪ねるか迷ったら、帳面の「いまの頼まれごと」から道しるべを付けよう。',
    '職人の手元をもう一度見たくなったら、帳面の「場面の回想」を開いてみよう。',
    '清水寺の鐘は、三条通知でも鳴らせる。鐘楼の柱の間から、鐘をめがけて一投！',
    '夕暮れの京で、松明を持った衛士を見かけたら後を追ってみよう。街角の篝火が順にともる。',
    '桃源郷では、花桃の下で兎と蛙が相撲を取っている。旅の途中に一番、見物はいかが。',
    '東大寺の参道には、鹿にお辞儀を返す兎がいる。二匹が顔を合わせたら足を止めてみよう。',
    '桜川の餅屋の暖簾には、桜葉にのせた花筏餅をひとつ、そっと差し出す蛙がいるよ。',
    'カメラを開くと、お餅の表情を選べる。湯上がりの一枚、今日はどんな顔にしよう？',
  ];
  let tips=originalTips.slice(),deck=[],last='',tipTimer=0,demoTimer=0,finishTimer=0,finished=false,active=false;
  const embedded=window.parent!==window;
  const demo=root.dataset.preview==='true';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function refill(){deck=tips.slice();for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}if(deck.length>1&&deck[deck.length-1]===last)[deck[deck.length-1],deck[0]]=[deck[0],deck[deck.length-1]];}
  function nextTip(){if(!deck.length)refill();if(!deck.length)return;last=deck.pop();tip.textContent=last;}
  function stopTips(){clearInterval(tipTimer);tipTimer=0;}
  function canRotate(){return !root.hidden&&!document.hidden&&actions.hidden&&!finished&&!root.classList.contains('mq-paused');}
  function syncVisibility(){const next=canRotate();if(next===active)return;active=next;stopTips();if(active){if(!tip.textContent)nextTip();tipTimer=setInterval(nextTip,8500);}}
  function setTips(items){if(!Array.isArray(items))return false;const clean=[...new Set(items.filter(s=>typeof s==='string'&&s.trim()).map(s=>s.trim()))];if(!clean.length)return false;tips=clean;deck=[];nextTip();return true;}
  function setStatus(value){if(typeof value==='string'&&value.trim())status.textContent=value;}
  function setProgress(value,message){if(finished)return;setStatus(message);if(value===null){bar.classList.add('mq-indeterminate');bar.removeAttribute('aria-valuenow');pct.textContent='—';return;}if(typeof value!=='number'||!Number.isFinite(value))return;const n=Math.max(0,Math.min(100,value));root.style.setProperty('--mq-progress',String(n/100));bar.classList.remove('mq-indeterminate');bar.setAttribute('aria-valuenow',String(Math.round(n)));pct.textContent=Math.round(n)+'%';}
  function reset(){clearTimeout(finishTimer);clearInterval(demoTimer);finished=false;root.classList.remove('mq-finishing','mq-paused');const toggle=root.querySelector('#mq-toggle');if(toggle){toggle.textContent='一時停止';toggle.setAttribute('aria-pressed','false');}root.hidden=false;actions.hidden=true;label.textContent='LOADING';setStatus(defaultStatus);setProgress(null);nextTip();syncVisibility();}
  function finish(){if(finished)return;setProgress(100,'旅の支度が整いました');finished=true;clearInterval(demoTimer);stopTips();active=false;label.textContent='READY';root.classList.add('mq-finishing');const complete=()=>{root.hidden=true;root.classList.remove('mq-finishing');window.dispatchEvent(new CustomEvent('mochi-loader:finished'));if(embedded&&location.origin!=='null')parent.postMessage({type:'mochi-loader:finished'},location.origin);};if(reduced.matches)complete();else finishTimer=setTimeout(complete,300);}
  window.MochiLoader=Object.freeze({setProgress,setStatus,setTips,nextTip,finish,reset});
  // Preserve the game's existing show/hide and error-retry lifecycle; no engine hooks are needed for indeterminate progress.
  const observer=new MutationObserver(syncVisibility);observer.observe(root,{attributes:true,attributeFilter:['hidden']});observer.observe(actions,{attributes:true,attributeFilter:['hidden']});document.addEventListener('visibilitychange',syncVisibility);
  if(embedded&&location.origin!=='null'){window.addEventListener('message',event=>{if(event.source!==parent||event.origin!==location.origin)return;const d=event.data;if(!d||typeof d!=='object')return;if(d.type==='mochi-loader:progress')setProgress(d.value,d.status);else if(d.type==='mochi-loader:status')setStatus(d.status);else if(d.type==='mochi-loader:tips')setTips(d.items);else if(d.type==='mochi-loader:finish')finish();else if(d.type==='mochi-loader:reset')reset();});}
  const logo=root.querySelector('.mq-logo');
  function revealInk(){
    if(root.hidden||(!demo&&reduced.matches))return;
    root.classList.add('mq-ink-opening');
    setTimeout(()=>root.classList.remove('mq-ink-opening'),1400);
  }
  if(logo?.complete&&logo.naturalWidth)revealInk();
  else logo?.addEventListener('load',revealInk,{once:true});
  nextTip();syncVisibility();
  if(demo){
    root.querySelector('.mq-preview').hidden=false;
    const toggle=root.querySelector('#mq-toggle');
    toggle.addEventListener('click',()=>{
      const paused=root.classList.toggle('mq-paused');
      toggle.textContent=paused?'再生する':'一時停止';
      toggle.setAttribute('aria-pressed',String(paused));
      syncVisibility();
    });
    root.querySelector('#mq-next').addEventListener('click',nextTip);
    setProgress(null);
    label.textContent='LOOP PREVIEW';
  }
  if(embedded&&location.origin!=='null')parent.postMessage({type:'mochi-loader:ready'},location.origin);
})();
