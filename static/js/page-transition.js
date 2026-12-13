// 한장의 추억 문서 간 전환 어댑터. 공통 transition.js의 시간·곡선을 그대로 사용한다.
import { TRANSITION_MS, MEDIA_TIMEOUT_MS, animateTransition } from './transition.js';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const routes = new Set(['/', '/search', '/write', '/ai-archive']);
let phase = 'idle', opacity = root.dataset.memoryPageFade ? 1 : 0;
let committing = false, serial = 0, stopAnimation = () => {};
function paint(value) {
    opacity = Math.max(0, Math.min(1, value));
    root.style.setProperty('--memory-page-opacity', String(opacity));
    window.MemoryVolume?.setPageGain(1 - opacity);
}
function clear() {
    delete root.dataset.memoryPageFade;
    root.style.removeProperty('--memory-page-opacity');
    window.MemoryVolume?.setPageGain(1);
    opacity = 0; phase = 'idle';
}
function animate(target, token) {
    stopAnimation();
    return new Promise(resolve => {
        const from = opacity;
        let finished = false, timer, cancel = () => {};
        const finish = ok => {
            if (finished) return;
            finished = true; clearTimeout(timer); cancel();
            if (ok && serial === token) paint(target);
            resolve(ok && serial === token);
        };
        stopAnimation = () => finish(false);
        if (reduced.matches || document.hidden || from === target) { finish(true); return; }
        cancel = animateTransition(TRANSITION_MS, (t, done) => {
            if (serial !== token) { finish(false); return; }
            paint(from + (target-from)*t);
            if (done) finish(true);
        });
        timer = setTimeout(()=>finish(true), TRANSITION_MS + 180);
    });
}
// 화면에 실제로 보이는 이미지와 영상의 첫 프레임(또는 포스터)을 확인한다.
function visible(el) {
    if (!el.getClientRects().length || el.closest('[hidden]')) return false;
    for(let node=el; node && node!==document.body; node=node.parentElement) {
        const s=getComputedStyle(node);
        if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0') return false;
    }
    return true;
}
function ready() {
    if(root.dataset.llmtAutoEgg==='1'){const photo=document.getElementById('easterEggImage');if(photo&&photo.getAttribute('src')&&!photo.complete)return false;}
    const items=[...document.querySelectorAll('main img,main video')].filter(visible);
    return items.every(el=>{
        if(el.tagName==='IMG') return !el.getAttribute('src') || el.complete;
        if(el.poster || !el.getAttribute('src') && !el.querySelector('source[src]')) return true;
        return el.readyState>=2 || !!el.error || el.paused && !el.autoplay;
    });
}
async function enter() {
    const token=++serial; stopAnimation(); committing=false;
    if(reduced.matches){clear();return;}
    phase='entering';root.dataset.memoryPageFade='entering';paint(1);
    const start=performance.now();
    // DOM의 실제 영상 소스가 설정될 시간을 확보하고 무한 대기를 방지한다.
    await new Promise(r=>setTimeout(r,50));
    while(serial===token && !ready() && performance.now()-start<MEDIA_TIMEOUT_MS) await new Promise(r=>setTimeout(r,50));
    if(serial!==token)return;
    if(await animate(0,token))clear();
}
function eligible(raw) {
    try { const url=new URL(raw,location.href); return url.origin===location.origin && routes.has(url.pathname) && (url.pathname!==location.pathname || url.search!==location.search); } catch {return false;}
}
async function go(raw, replace=false) {
    if(phase==='leaving'||committing)return;
    const url=new URL(raw,location.href);
    const token=++serial;stopAnimation();phase='leaving';root.dataset.memoryPageFade='leaving';
    if(!await animate(1,token))return;
    committing=true;
    try { replace ? location.replace(url.href) : location.assign(url.href); }
    catch(error){committing=false;console.warn('[MemoryTransition] 이동 실패',error);void enter();}
}
window.MemoryPageTransition={go};
// 링크와 기존 JS의 location.assign/replace를 동일한 문서 전환으로 처리한다.
// 검색, 저장 요청, 다운로드, 이스터에그 및 같은 문서 내 페이지 변경은 가로채지 않는다.
if(window.navigation) window.navigation.addEventListener('navigate',e=>{
    if(committing || !e.cancelable || !e.canIntercept || e.hashChange || e.downloadRequest!==null && e.downloadRequest!==undefined || e.formData || !['push','replace'].includes(e.navigationType) || !eligible(e.destination.url))return;
    e.preventDefault();void go(e.destination.url,e.navigationType==='replace');
});
window.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const a=e.target instanceof Element ? e.target.closest('a[href]') : null;
    if(!a||a.hasAttribute('download')||a.target && a.target!=='_self'||!eligible(a.href))return;
    e.preventDefault();void go(a.href);
});
// 브라우저 뒤로가기에서 캐시된 문서가 복원되어도 검은 막과 음량을 복구한다.
window.addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    if(root.dataset.llmtAutoEgg==='1'){location.reload();return;}
    void enter();
});
function start(){clearTimeout(window.__memoryFadeFallback);void enter();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
