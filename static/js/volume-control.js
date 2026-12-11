/* 한장의 추억 전체 화면 공통 볼륨. 기존 음원 및 자동재생 규칙은 변경하지 않는다. */
(() => {
  'use strict';
  if (window.MemoryVolume) return;
  const KEY = 'memory-project.volume.v1';
  const clamp = n => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
  let state = { volume: .3, muted: false, last: .3 };
  function read(value) { try { const s=JSON.parse(value); if(s && typeof s.volume==='number') state={volume:clamp(s.volume),muted:!!s.muted,last:clamp(s.last || .3)}; } catch {} }
  try { read(localStorage.getItem(KEY)); } catch {}
  const tracks = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume');
  let needsGesture = false, retry = null, panel = null, slider = null, button = null, value = null;
  // 앱 내부 페이드 음량(0~1)과 사용자가 지정한 전체 음량을 분리한다.
  // 기존 audio.volume 코드는 페이드 비율로 계속 작동한다.
  function apply(audio, info) { descriptor.set.call(audio, info.gain * (state.muted ? 0 : state.volume)); }
  function track(audio) {
    if (!audio || tracks.has(audio) || !descriptor?.get || !descriptor?.set) return audio;
    if (!(audio instanceof HTMLMediaElement)) return audio;
    const info={gain:clamp(descriptor.get.call(audio))};
    try { Object.defineProperty(audio,'volume',{configurable:true,get(){return info.gain;},set(n){info.gain=clamp(Number(n));apply(audio,info);}}); }
    catch { return audio; }
    tracks.set(audio,info);apply(audio,info);return audio;
  }
  // 다른 페이지의 new Audio()도 공통 조절에 연결한다. 영상의 muted 속성은 그대로 둔다.
  const NativeAudio=window.Audio;
  window.Audio=new Proxy(NativeAudio,{construct(target,args,newTarget){return track(Reflect.construct(target,args,newTarget));},apply(target,self,args){return track(Reflect.apply(target,self,args));}});
  function scan(root=document) { if(root.matches?.('audio,video[data-memory-volume]'))track(root);root.querySelectorAll?.('audio,video[data-memory-volume]').forEach(track); }
  function render() {
    if (!panel) return;
    const silent=state.muted||state.volume===0||needsGesture;
    slider.value=String(Math.round((state.muted?0:state.volume)*100));value.textContent=slider.value+'%';
    button.setAttribute('aria-label',silent?'음악 켜기':'음악 끄기');
    button.setAttribute('aria-pressed',String(!silent));
    button.querySelector('.waves').style.display=silent?'none':'';
    button.querySelector('.cross').style.display=silent?'':'none';
  }
  function refresh(){tracks.forEach((info,a)=>apply(a,info));render();}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}refresh();}
  function tryPlay(){if(needsGesture&&retry&&!state.muted&&state.volume>0)retry();}
  function build(){
    if(panel||!document.body)return;
    scan();
    const zone=document.createElement('div');zone.className='memory-volume-zone';
    zone.innerHTML=`<div class="memory-volume-panel"><button type="button" class="memory-volume-button" aria-label="음악 끄기"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 3 9 3 15 6 15 11 19 11 5"/><g class="waves"><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 5a9 9 0 0 1 0 14"/></g><g class="cross"><line x1="16" y1="9" x2="21" y2="15"/><line x1="21" y1="9" x2="16" y2="15"/></g></svg></button><input type="range" class="memory-volume-slider" min="0" max="100" step="1" aria-label="전체 음량 조절"><span class="memory-volume-value"></span></div>`;
    document.body.append(zone);panel=zone.firstElementChild;slider=panel.querySelector('input');button=panel.querySelector('button');value=panel.querySelector('span');
    button.addEventListener('click',()=>{
      if(state.muted||state.volume===0||needsGesture){if(!state.volume)state.volume=state.last||.3;state.muted=false;save();tryPlay();}
      else{state.last=state.volume;state.muted=true;save();}
    });
    slider.addEventListener('input',()=>{state.volume=Number(slider.value)/100;state.muted=false;if(state.volume>0)state.last=state.volume;save();tryPlay();});
    zone.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')zone.classList.add('is-open');});
    document.addEventListener('pointerdown',e=>{if(!zone.contains(e.target))zone.classList.remove('is-open');});
    render();
  }
  // 본문에 동적으로 추가된 오디오와 재생 직전의 오디오도 연결한다.
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)scan(n);}))).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('play',e=>{if(e.target.matches?.('audio,video[data-memory-volume]'))track(e.target);},true);
  window.addEventListener('storage',e=>{if(e.key===KEY){read(e.newValue);refresh();}});
  window.MemoryVolume={track,setNeedsGesture(needed,fn){needsGesture=!!needed;retry=needed?fn:null;render();},fadeOutAll(ms=650){const entries=[...tracks].filter(([a])=>!a.paused);const levels=entries.map(([,i])=>i.gain);return new Promise(resolve=>{const start=performance.now();function tick(now){const t=Math.min(1,(now-start)/ms);entries.forEach(([a],i)=>a.volume=levels[i]*(1-t));if(t<1)requestAnimationFrame(tick);else{entries.forEach(([a])=>a.pause());resolve();}}requestAnimationFrame(tick);});}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build,{once:true});else build();
})();
