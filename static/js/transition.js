// 공통 화면 및 음악 전환 설정. 두 프로젝트에서 동일한 파일을 사용한다.
export const TRANSITION_MS = 1000;
export const MEDIA_TIMEOUT_MS = 4000;
export const TRANSITION_EASING = 'ease-in-out';
export function smoothProgress(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
}
// 영상과 음량이 같은 진행률로 변화하도록 공통 애니메이션을 사용한다.
export function animateTransition(ms, update, valid = () => true) {
    const start = performance.now();
    let frame = 0, stopped = false;
    const tick = now => {
        if (stopped || !valid()) return;
        const t = Math.min(1, Math.max(0, (now - start) / Math.max(1, ms)));
        update(smoothProgress(t), t === 1);
        if (t < 1 && !stopped) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { stopped = true; cancelAnimationFrame(frame); };
}
// 미디어 오류 또는 제한시간에도 영구적으로 검은 화면에 갇히지 않도록 한다.
export function mediaReady(media) {
    return Boolean(media && (media.readyState >= 2 || media.error));
}

// 브라우저 문서 복원(back/forward) 전용 공통 페이드. 기존 내부 전환과 별개.
if (typeof window !== 'undefined' && typeof document !== 'undefined' && window.parent === window) {
    const revealHistory = () => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('script[src*="page-transition.js"]')) return;
        if (!document.body || document.getElementById('history-fade-veil')) return;
        const veil = document.createElement('div');
        veil.id = 'history-fade-veil'; veil.setAttribute('aria-hidden','true');
        Object.assign(veil.style,{position:'fixed',inset:'0',background:'#000',zIndex:'2147483647',pointerEvents:'none',opacity:'1'});
        document.body.append(veil);
        window.MemoryVolume?.setPageGain(0);
        const clean = () => { veil.remove(); window.MemoryVolume?.setPageGain(1); };
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
            animateTransition(TRANSITION_MS,(t,done)=>{veil.style.opacity=String(1-t);window.MemoryVolume?.setPageGain(t);if(done)clean();});
            setTimeout(clean,TRANSITION_MS+300);
        }));
    };
    window.addEventListener('pageshow',e=>{if(e.persisted)revealHistory();});
    if(performance.getEntriesByType('navigation')[0]?.type==='back_forward') {
        if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',revealHistory,{once:true});else revealHistory();
    }
}
