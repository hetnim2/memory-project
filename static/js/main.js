/**
 * 한장의 추억 - 프런트엔드 시작 파일
 * 업데이트: 2026년 12월 8일
 *
 * 화면 전환, 이름 검색, 음악 재생,
 * 로그인, 메모리 관리, 다운로드,
 * 이스터에그 기능을 연결합니다.
 */


// ==================================================
// 1. 기능별 JavaScript 모듈 연결
// ==================================================

import { memoriesApi } from './api.js';
import { TRANSITION_MS, MEDIA_TIMEOUT_MS, animateTransition } from './transition.js';

import { initializeAuth } from './auth.js?v=20261209-4';

// 메모리 200페이지 관리
import {
    initializeMemoryBoard,
    renderMemoryPage,
    setMemories
} from './memory-board.js?v=20261208-1';

// 다운로드 및 출력 선택창
import {
    initializeMemoryExport
} from './memory-export.js?v=20261209-2';


// ==================================================
// 2. 화면 요소 가져오기
// ==================================================

const mainScreen =
    document.getElementById('mainScreen');

const mobileMainScreen =
    document.getElementById('mobileMainScreen');

const loginView =
    document.getElementById('loginView');

const memoryView =
    document.getElementById('memoryView');

const memoryVideo =
    document.getElementById('memoryVideo');

const mobileMemoryView =
    document.getElementById('mobileMemoryView');

const mobileMemoryVideo =
    document.getElementById('mobileMemoryVideo');

const nameInput =
    document.getElementById('nameInput');

const searchButton =
    document.getElementById('searchButton');

const searchMessage =
    document.getElementById('searchMessage');

const mobileNameInput =
    document.getElementById('mobileNameInput');

const mobileSearchButton =
    document.getElementById('mobileSearchButton');


// ==================================================
// 3. 메모리 화면 배경음악
// ==================================================

const memoryBgm =
    new Audio('/static/audio/Moonlight.mp3');

memoryBgm.volume = 1;

memoryBgm.loop = true;

// 이름 검색 전용 BGM. 자동 이스터에그에서는 절대 재생하지 않는다.
const searchBgm = new Audio('/static/audio/memory_search_bgm_v2.mp3');
searchBgm.loop = true;
searchBgm.preload = 'auto';
let searchMusicAllowed = false;
let searchMusicPageHidden = false;
const autoEggEntry = document.documentElement.dataset.llmtAutoEgg === '1';
function playSearchBgm() {
    if (!searchMusicAllowed || searchMusicPageHidden || autoEggEntry ||
        document.documentElement.dataset.memoryPageFade === 'leaving') return;
    searchBgm.play().then(() => {
        if (searchMusicAllowed) window.MemoryVolume?.setNeedsGesture(false);
    }).catch(() => {
        if (searchMusicAllowed) window.MemoryVolume?.setNeedsGesture(true, playSearchBgm);
    });
}
function stopSearchBgm() {
    searchMusicAllowed = false;
    searchBgm.pause();
    searchBgm.currentTime = 0;
}
function setSearchBgm(active, gain = 1) {
    if (!active || autoEggEntry) { stopSearchBgm(); return; }
    if (!searchMusicAllowed) searchBgm.currentTime = 0;
    searchMusicAllowed = true;
    searchBgm.volume = gain;
    if (searchBgm.paused) playSearchBgm();
}
function searchGesture(e) { if (e.target instanceof Element && e.target.closest('.memory-volume-zone')) return; if(searchBgm.paused) playSearchBgm(); }
document.addEventListener('pointerdown', searchGesture, true);
document.addEventListener('pointerup', searchGesture, true);
document.addEventListener('keydown', searchGesture, true);
window.addEventListener('pagehide', () => {
    searchMusicPageHidden = true; searchBgm.pause(); searchBgm.currentTime = 0;
    memoryBgm.pause(); memoryBgm.currentTime = 0;
    const egg = document.getElementById('easterEggMusic');
    if(egg){egg.pause();egg.currentTime=0;}
});
window.addEventListener('pageshow', e => {
    if (!e.persisted || autoEggEntry) return;
    searchMusicPageHidden = false; searchMusicAllowed = false;
    clearTimeout(easterEggTimer); clearTimeout(mobileEasterEggTimer);
    easterEggViewer.classList.remove('is-open'); mobileEasterEggViewer.classList.remove('active');
    for (const viewer of [easterEggViewer,mobileEasterEggViewer]) {
        viewer.setAttribute('aria-hidden','true'); viewer.style.removeProperty('opacity'); viewer.style.removeProperty('transition');
    }
    stopEasterEggMusic();
    screenTransitionBusy=false; queuedScreen=null;
    screenCurtain.style.opacity='0';screenCurtain.style.display='none';screenCurtain.style.pointerEvents='none';
    currentScreen=location.hash==='#memory'?'memory':location.hash==='#login'?'login':'main';
    applyScreen(currentScreen,false,1);
});


// 모바일 브라우저의 음악 재생 권한 확보

mobileSearchButton.addEventListener(
    'pointerdown',
    () => {

        const isMobile =
            window.matchMedia(
                '(max-width: 767px)'
            ).matches;

        if (!isMobile || screenTransitionBusy || currentScreen === 'memory') return;

        memoryBgm.currentTime = 0;

        memoryBgm.volume = 0;

        memoryBgm.play().then(()=>window.MemoryVolume?.setNeedsGesture(false)).catch(error => {

            console.log(
                'BGM 활성화 실패:',
                error
            );
        });
    }
);


// ==================================================
// 4. 메인, 로그인, 메모리 화면 전환
// ==================================================

function applyScreen(
    screenName,
    pushHistory = true,
    initialGain = 1
) {

    const isMobile =
        window.matchMedia(
            '(max-width: 767px)'
        ).matches;


    window.MemoryVolume?.reset();

    // 메모리 화면에서는 배경음악 재생

    if (screenName === 'memory') {

        memoryBgm.currentTime = 0;

        memoryBgm.volume = initialGain;

        if (memoryBgm.paused) {

            memoryBgm.play().then(()=>window.MemoryVolume?.setNeedsGesture(false)).catch(error => {

                console.log(
                    'BGM 재생 실패:',
                    error
                );
                window.MemoryVolume?.setNeedsGesture(true,()=>{if(!memoryView.hidden||mobileMemoryView.classList.contains('active'))memoryBgm.play().then(()=>window.MemoryVolume?.setNeedsGesture(false)).catch(()=>{});});
            });
        }

    } else {

        memoryBgm.pause();

        memoryBgm.currentTime = 0;
        window.MemoryVolume?.setNeedsGesture(false);
    }


    setSearchBgm(screenName === 'main', initialGain);

    // 메인 및 로그인 화면 표시 여부

    mainScreen.hidden =
        screenName !== 'main';

    mobileMainScreen.hidden =
        screenName !== 'main';

    loginView.hidden =
        screenName !== 'login';


    // 모바일 메모리 화면

    if (
        screenName === 'memory' &&
        isMobile
    ) {

        memoryView.hidden = true;

        mobileMemoryView.classList.add(
            'active'
        );

        mobileMemoryView.setAttribute(
            'aria-hidden',
            'false'
        );

        renderMemoryPage();

        memoryVideo.pause();

        mobileMemoryVideo.currentTime = 0;

        mobileMemoryVideo.play()
            .catch(() => {});


    // PC 메모리 화면

    } else if (screenName === 'memory') {

        memoryView.hidden = false;

        mobileMemoryView.classList.remove(
            'active'
        );

        mobileMemoryView.setAttribute(
            'aria-hidden',
            'true'
        );

        mobileMemoryVideo.pause();

        renderMemoryPage();

        memoryVideo.play()
            .catch(() => {});


    // 메모리 화면이 아닐 때

    } else {

        memoryView.hidden = true;

        mobileMemoryView.classList.remove(
            'active'
        );

        mobileMemoryView.setAttribute(
            'aria-hidden',
            'true'
        );

        memoryVideo.pause();

        mobileMemoryVideo.pause();
    }


    // 브라우저 방문 기록 관리

    if (pushHistory) {

        const hash =
            screenName === 'main'
                ? '#'
                : `#${screenName}`;

        history.pushState(
            { screen: screenName },
            '',
            hash
        );
    }
}


// ==================================================
// 공통 전환 모듈: 같은 문서 안의 메인·로그인·메모리 전환
// 화면을 덮는 막과 음악의 음량 비율을 같은 진행률로 조절한다.
// 페이지 넘김 및 이스터에그는 이 함수에 연결하지 않는다.
// ==================================================
let currentScreen = null;
let screenTransitionBusy = false;
let queuedScreen = null;
const reducedScreenMotion = matchMedia('(prefers-reduced-motion: reduce)');
const screenCurtain = document.createElement('div');
screenCurtain.setAttribute('aria-hidden', 'true');
Object.assign(screenCurtain.style, {
    position: 'fixed', inset: '0', background: '#000',
    zIndex: '2147483646', opacity: '0', pointerEvents: 'none', display: 'none'
});
document.body.append(screenCurtain);

function fadeScreen(from, to, musicFrom, musicTo) {
    const paint = t => {
        screenCurtain.style.opacity = String(from + (to - from) * t);
        const gain = musicFrom + (musicTo - musicFrom) * t;
        if (currentScreen === 'main') searchBgm.volume = gain;
        else memoryBgm.volume = gain;
    };
    return new Promise(resolve => {
        let done = false, timer, cancel = () => {};
        const finish = () => {
            if (done) return;
            done = true; clearTimeout(timer); cancel(); paint(1); resolve();
        };
        paint(0);
        if (reducedScreenMotion.matches || document.hidden) { finish(); return; }
        cancel = animateTransition(TRANSITION_MS, (t, ended) => {
            paint(t); if (ended) finish();
        });
        timer = setTimeout(finish, TRANSITION_MS + 200);
    });
}

// 실제로 표시할 영상의 첫 프레임을 기다린다. 오류 시 포스터로 복귀한다.
async function prepareScreenMedia(name) {
    const mobile = matchMedia('(max-width: 767px)').matches;
    const video = name === 'memory' ? (mobile ? mobileMemoryVideo : memoryVideo) : null;
    const view = name === 'login' ? loginView : name === 'main' ? (mobile ? mobileMainScreen : mainScreen) : null;
    const images = view ? [...view.querySelectorAll('img[src]')] : [];
    const start = performance.now();
    while (performance.now() - start < MEDIA_TIMEOUT_MS) {
        if ((!video || video.readyState >= 2 || video.error) && images.every(img => img.complete)) return;
        await new Promise(resolve => setTimeout(resolve, 50));
    }
}

async function showScreen(screenName, pushHistory = true) {
    if (screenTransitionBusy) {
        // 뒤로가기처럼 전환 중 들어오는 요청은 마지막 요청만 반영한다.
        queuedScreen = [screenName, pushHistory];
        return;
    }
    if (currentScreen === null) {
        currentScreen = screenName;
        applyScreen(screenName, pushHistory);
        return;
    }
    if (currentScreen === screenName) return;
    screenTransitionBusy = true;
    screenCurtain.style.display = 'block';
    screenCurtain.style.pointerEvents = 'auto';
    const oldGain = currentScreen === 'memory' ? memoryBgm.volume : currentScreen === 'main' ? searchBgm.volume : 0;
    try {
        await fadeScreen(0, 1, oldGain, 0);
        applyScreen(screenName, pushHistory, 0);
        currentScreen = screenName;
        await prepareScreenMedia(screenName);
        await fadeScreen(1, 0, 0, (screenName === 'memory' || screenName === 'main') ? 1 : 0);
    } finally {
        screenCurtain.style.opacity = '0';
        screenCurtain.style.display = 'none';
        screenCurtain.style.pointerEvents = 'none';
        memoryBgm.volume = currentScreen === 'memory' ? 1 : 0;
        searchBgm.volume = currentScreen === 'main' ? 1 : 0;
        screenTransitionBusy = false;
        const next = queuedScreen; queuedScreen = null;
        if (next) void showScreen(...next);
    }
}

// ==================================================
// 5. 이름으로 추억 검색
// ==================================================

async function loadMemoriesByName(
    inputElement = nameInput
) {

    const targetName =
        inputElement.value.trim();


    // 이름 입력 여부 확인

    if (!targetName) {

        memoryBgm.pause();

        memoryBgm.currentTime = 0;

        if (inputElement === nameInput) {

            searchMessage.textContent =
                '이름을 입력해 주세요.';

        } else {

            alert('이름을 입력해 주세요.');
        }

        return;
    }


    // 중복 검색 방지

    if (inputElement.disabled) {

        return;
    }

    inputElement.disabled = true;


    if (inputElement === nameInput) {

        searchMessage.textContent =
            '추억을 불러오는 중입니다...';
    }


    try {

        // 서버에서 검색한 사람의 추억 조회

        const data =
            await memoriesApi.findByName(
                targetName
            );


        // 메모리 화면 및 다운로드용 데이터 저장

        setMemories(
            data.memories || [],
            targetName
        );


        if (inputElement === nameInput) {

            searchMessage.textContent = '';
        }


        // 메모리 화면으로 이동

        await showScreen('memory');


    } catch (error) {

        memoryBgm.pause();

        memoryBgm.currentTime = 0;

        if (inputElement === nameInput) {

            searchMessage.textContent =
                error.message;

        } else {

            alert(error.message);
        }

    } finally {

        inputElement.disabled = false;
    }
}


// ==================================================
// 6. PC 배경음악 시작
// ==================================================

function startMemoryBgm() {

    if (currentScreen === 'memory' || screenTransitionBusy) return;
    memoryBgm.currentTime = 0;

    memoryBgm.volume = 0;

    memoryBgm.play().then(()=>window.MemoryVolume?.setNeedsGesture(false)).catch(error => {

        console.log(
            'PC BGM 재생 실패:',
            error
        );
    });
}


// ==================================================
// 7. 화면 이동 및 검색 버튼 연결
// ==================================================

function initializeNavigation() {

    // 로그인 화면 열기

    document.getElementById('loginButton')
        .addEventListener('click', () => {

            showScreen('login');
        });


    // 로그인 화면에서 메인으로 돌아가기

    document.getElementById('loginBack')
        .addEventListener('click', () => {

            showScreen('main');
        });


    // PC 엔터키 검색

    nameInput.addEventListener(
        'keydown',
        event => {

            if (event.key === 'Enter') {

                event.preventDefault();

                startMemoryBgm();

                loadMemoriesByName();
            }
        }
    );


    // PC 검색 버튼

    searchButton.addEventListener(
        'click',
        () => {

            startMemoryBgm();

            loadMemoriesByName();
        }
    );


    // 모바일 엔터키 검색

    mobileNameInput.addEventListener(
        'keydown',
        event => {

            if (event.key === 'Enter') {

                event.preventDefault();

                startMemoryBgm();

                loadMemoriesByName(
                    mobileNameInput
                );
            }
        }
    );


    // 모바일 검색 버튼

    mobileSearchButton.addEventListener(
        'click',
        () => {

            loadMemoriesByName(
                mobileNameInput
            );
        }
    );


    // 브라우저 뒤로가기

    window.addEventListener(
        'popstate',
        () => {

            const screen =
                location.hash === '#login'
                    ? 'login'
                    : location.hash === '#memory'
                        ? 'memory'
                        : 'main';

            showScreen(screen, false);
        }
    );
}


// ==================================================
// 8. 전체 기능 초기화
// ==================================================

initializeNavigation();

initializeMemoryBoard();

initializeAuth(showScreen);

// 다운로드 및 출력 선택창 활성화

initializeMemoryExport();


// 최초 접속 화면 설정

const initialScreen =
    location.hash === '#login'
        ? 'login'
        : location.hash === '#memory'
            ? 'memory'
            : 'main';

showScreen(initialScreen, false);


// ==================================================
// 9. 기존 PC 이스터에그 화면 요소
// ==================================================

const easterEggTrigger =
    document.getElementById('easterEggTrigger');

const easterEggViewer =
    document.getElementById('easterEggViewer');

const easterEggImage =
    document.getElementById('easterEggImage');

const easterEggNext =
    document.getElementById('easterEggNext');

const easterEggMusic =
    document.getElementById('easterEggMusic');


// ==================================================
// 10. 이스터에그 음악 관리
// ==================================================

function startEasterEggMusic() {
    window.MemoryVolume?.reset();
    stopSearchBgm();

    if (!easterEggMusic) return;

    easterEggMusic.pause();

    easterEggMusic.currentTime = 0;

    easterEggMusic.volume = 1;

    easterEggMusic.play().then(()=>window.MemoryVolume?.setNeedsGesture(false)).catch(() => {
        window.MemoryVolume?.setNeedsGesture(true,()=>easterEggMusic.play().then(()=>window.MemoryVolume?.setNeedsGesture(false)).catch(()=>{}));

        console.log(
            '이스터에그 음악 재생이 차단되었습니다.'
        );
    });
}


function stopEasterEggMusic() {

    if (!easterEggMusic) return;

    easterEggMusic.pause();
    window.MemoryVolume?.setNeedsGesture(false);

    easterEggMusic.currentTime = 0;
}


// ==================================================
// 11. 기존 이스터에그 이미지 9장
// ==================================================

const easterEggImages = [

    '/static/assets/images/easteregg/1.png',

    '/static/assets/images/easteregg/2.png',

    '/static/assets/images/easteregg/3.png',

    '/static/assets/images/easteregg/4.png',

    '/static/assets/images/easteregg/5.png',

    '/static/assets/images/easteregg/6.png',

    '/static/assets/images/easteregg/7.png',

    '/static/assets/images/easteregg/8.png',

    '/static/assets/images/easteregg/9.png'
];

let easterEggIndex = 0;

let easterEggTimer = null;


// ==================================================
// 12. PC 이스터에그 다음 버튼 활성화
// ==================================================

function lockEasterEggNext() {

    clearTimeout(easterEggTimer);

    easterEggNext.disabled = true;

    easterEggNext.classList.remove(
        'is-ready',
        'is-last'
    );


    // 마지막 사진에서는 처음으로 버튼 표시

    if (
        easterEggIndex ===
        easterEggImages.length - 1
    ) {

        easterEggNext.innerHTML =
            '<span class="go-home-text">처음으로</span>' +
            '<span class="go-home-arrow">↗</span>';

        easterEggNext.setAttribute(
            'aria-label',
            '처음 화면으로'
        );

        easterEggTimer = setTimeout(() => {

            easterEggNext.classList.add(
                'is-last',
                'is-ready'
            );

            easterEggNext.disabled = false;

        }, 4000);

        return;
    }


    // 기존 4초 후 다음 화살표 표시

    easterEggNext.innerHTML =
        '<span class="go-home-arrow">→</span>';

    easterEggNext.setAttribute(
        'aria-label',
        '다음'
    );

    easterEggTimer = setTimeout(() => {

        easterEggNext.disabled = false;

        easterEggNext.classList.add(
            'is-ready'
        );

    }, 4000);
}


// ==================================================
// 13. PC 이스터에그 이미지 전환
// ==================================================

function showEasterEggImage(index) {

    easterEggIndex = index;
    easterEggNext.disabled = true;

    easterEggImage.classList.add(
        'is-changing'
    );

    setTimeout(() => {

        easterEggImage.onload = () => {

            easterEggImage.classList.remove(
                'is-changing'
            );
        };

        easterEggImage.src =
            easterEggImages[easterEggIndex];

        if (
            easterEggImage.complete &&
            easterEggImage.naturalWidth > 0
        ) {

            easterEggImage.classList.remove(
                'is-changing'
            );
        }

        lockEasterEggNext();

    }, TRANSITION_MS);
}


// 수동 이스터에그 진입: 공통 화면 페이드와 음악 페이드 사용.
async function openManualEgg(viewer, image, next, openClass, lockNext) {
    if (screenTransitionBusy) return;
    screenTransitionBusy = true;
    screenCurtain.style.display = 'block';
    screenCurtain.style.pointerEvents = 'auto';
    const gain = searchBgm.volume;
    try {
        await fadeScreen(0, 1, gain, 0);
        startEasterEggMusic();
        easterEggMusic.volume = 0;
        viewer.classList.add(openClass);
        viewer.setAttribute('aria-hidden','false');
        next.disabled = true;
        image.classList.remove('is-changing');
        image.src = easterEggImages[0];
        if(openClass==='active'){next.innerHTML='<span class="go-home-arrow">→</span>';next.setAttribute('aria-label','다음');}
        await Promise.race([image.decode().catch(()=>{}),new Promise(r=>setTimeout(r,MEDIA_TIMEOUT_MS))]);
        await new Promise(resolve=>{
            let done=false, timer, cancel=()=>{};
            const finish=()=>{if(done)return;done=true;clearTimeout(timer);cancel();screenCurtain.style.opacity='0';easterEggMusic.volume=1;resolve();};
            if(reducedScreenMotion.matches||document.hidden){finish();return;}
            cancel=animateTransition(TRANSITION_MS,(t,end)=>{screenCurtain.style.opacity=String(1-t);easterEggMusic.volume=t;if(end)finish();});
            timer=setTimeout(finish,TRANSITION_MS+200);
        });
        lockNext();
    } finally {
        screenCurtain.style.opacity='0';screenCurtain.style.display='none';screenCurtain.style.pointerEvents='none';screenTransitionBusy=false;
    }
}

// ==================================================
// 14. PC 이스터에그 시작 및 종료
// ==================================================

easterEggTrigger.addEventListener(
    'click',
    () => {

        easterEggIndex = 0;

        void openManualEgg(easterEggViewer,easterEggImage,easterEggNext,'is-open',lockEasterEggNext);
    }
);


easterEggNext.addEventListener(
    'click',
    () => {

        if (easterEggNext.disabled) {

            return;
        }

        if (
            easterEggIndex <
            easterEggImages.length - 1
        ) {

            showEasterEggImage(
                easterEggIndex + 1
            );

        } else {

            if(window.MemoryPageTransition) void window.MemoryPageTransition.go('/');
            else window.location.href='/';
        }
    }
);


// ==================================================
// 15. 모바일 이스터에그 화면 요소
// ==================================================

const mobileEasterEggTrigger =
    document.getElementById(
        'mobileEasterEggTrigger'
    );

const mobileEasterEggViewer =
    document.getElementById(
        'mobileEasterEggViewer'
    );

const mobileEasterEggImage =
    document.getElementById(
        'mobileEasterEggImage'
    );

const mobileEasterEggNext =
    document.getElementById(
        'mobileEasterEggNext'
    );


// PC와 동일한 이미지 사용

const mobileEasterEggImages =
    [...easterEggImages];

let mobileEasterEggIndex = 0;

let mobileEasterEggTimer = null;


// ==================================================
// 16. 모바일 이스터에그 버튼 활성화
// ==================================================

function lockMobileEasterEggNext() {

    clearTimeout(mobileEasterEggTimer);

    mobileEasterEggNext.disabled = true;

    mobileEasterEggTimer = setTimeout(() => {

        mobileEasterEggNext.disabled = false;

    }, 4000);
}


// ==================================================
// 17. 모바일 이스터에그 이미지 전환
// ==================================================

function showMobileEasterEggImage(index) {

    mobileEasterEggIndex = index;
    mobileEasterEggNext.disabled = true;

    mobileEasterEggImage.classList.add(
        'is-changing'
    );

    setTimeout(() => {

        mobileEasterEggImage.onload = () => {

            mobileEasterEggImage.classList.remove(
                'is-changing'
            );
        };

        mobileEasterEggImage.src =
            mobileEasterEggImages[
                mobileEasterEggIndex
            ];

        if (
            mobileEasterEggImage.complete &&
            mobileEasterEggImage.naturalWidth > 0
        ) {

            mobileEasterEggImage.classList.remove(
                'is-changing'
            );
        }


        // 마지막 사진

        if (
            mobileEasterEggIndex ===
            mobileEasterEggImages.length - 1
        ) {

            mobileEasterEggNext.innerHTML =
                '<span class="go-home-text">처음으로</span>' +
                '<span class="go-home-arrow">→</span>';

            mobileEasterEggNext.setAttribute(
                'aria-label',
                '처음 화면으로'
            );

        } else {

            mobileEasterEggNext.innerHTML =
                '<span class="go-home-arrow">→</span>';

            mobileEasterEggNext.setAttribute(
                'aria-label',
                '다음'
            );
        }

        lockMobileEasterEggNext();

    }, TRANSITION_MS);
}


// ==================================================
// 18. 모바일 이스터에그 시작 및 종료
// ==================================================

mobileEasterEggTrigger.addEventListener(
    'click',
    () => {

        mobileEasterEggIndex = 0;

        void openManualEgg(mobileEasterEggViewer,mobileEasterEggImage,mobileEasterEggNext,'active',lockMobileEasterEggNext);
    }
);


mobileEasterEggNext.addEventListener(
    'click',
    () => {

        if (mobileEasterEggNext.disabled) {

            return;
        }

        if (
            mobileEasterEggIndex <
            mobileEasterEggImages.length - 1
        ) {

            showMobileEasterEggImage(
                mobileEasterEggIndex + 1
            );

        } else {

            mobileEasterEggNext.disabled=true;
            mobileEasterEggViewer.style.transition=`opacity ${TRANSITION_MS}ms ease-in-out`;
            mobileEasterEggViewer.style.opacity='0';
            Promise.all([new Promise(r=>setTimeout(r,TRANSITION_MS)),window.MemoryVolume?.fadeOutAll(TRANSITION_MS)]).then(()=>{stopEasterEggMusic();history.back();});
        }
    }
);
// ==================================================
// 19. LLMT 체험 전용 연결 (일반 웹 방문은 기존 동작 유지)
// ==================================================
// LLMT 전용 자동 이스터에그: 기존 PC·모바일 수동 버튼 로직에는 손대지 않는다.
const llmtAutoEgg = window.parent !== window &&
    new URLSearchParams(location.search).get('llmt') === '1' &&
    new URLSearchParams(location.search).get('mode') === 'llmt';
if (llmtAutoEgg) {
    const origin = `${location.protocol}//${location.hostname}:5173`;
    const viewer = easterEggViewer;
    const image = easterEggImage;
    const next = easterEggNext;
    const interval = 4000;
    const fade = TRANSITION_MS;
    const photoFade = TRANSITION_MS;
    let leaving = false, ready = false, timer = 0, imageTimer = 0, startedAt = 0;
    const preloaded = easterEggImages.map(src => { const img = new Image(); img.src = src; return img; });
    const send = (data) => window.parent.postMessage(data, origin);
    // main은 기존 부모 메시지 규약의 단계 이름이다. 실제 표시는 자동 이스터에그다.
    send({type:'llmt-phase', phase:'main'});
    document.documentElement.dataset.llmtAutoEgg = '1';
    viewer.classList.add('is-open');
    viewer.setAttribute('aria-hidden', 'false');
    next.disabled = true;
    next.style.setProperty('display', 'none', 'important');
    next.classList.remove('is-ready', 'is-last');
    clearTimeout(easterEggTimer);
    image.src = easterEggImages[0];
    image.classList.remove('is-changing');
    function clearAutoTimers() { clearTimeout(timer); clearTimeout(imageTimer); }
    async function leave(destination) {
        if (leaving || !ready) return;
        leaving = true;
        clearAutoTimers();
        send({type:'llmt-inactive'});
        if (destination === 'archive' && window.MemoryPageTransition) {
            await window.MemoryPageTransition.go('/ai-archive?llmt=1');
            return;
        }
        // 이스터에그 화면과 음악을 함께 페이드아웃한다.
        viewer.style.transition = `opacity ${fade}ms ease-in-out`;
        viewer.style.opacity = '0';
        const gain = easterEggMusic.volume;
        const t0 = performance.now();
        await new Promise(resolve => {
            let finished = false;
            const done = () => { if (finished) return; finished = true; easterEggMusic.volume = 0; resolve(); };
            const tick = now => {
                if (finished) return;
                const t = Math.min(1, (now - t0) / fade);
                easterEggMusic.volume = gain * (1 - Math.max(0,t));
                if (t < 1) requestAnimationFrame(tick); else done();
            };
            requestAnimationFrame(tick);
            setTimeout(done, fade + 100);
        });
        stopEasterEggMusic();
        if (destination === 'archive') location.href = '/ai-archive?llmt=1';
        else send({type:'llmt-return', destination:'motion'});
    }
    // 사진 교체 간격 4초, 각 페이드 1초. 지연 시 연속 급속 전환하지 않는다.
    function scheduleNext(index) {
        if (leaving) return;
        // 실제 표시 시점 기준으로 다음 사진을 예약하여 지연 후 급속 넘김 방지.
        const deadline = performance.now() + interval;
        if (index === easterEggImages.length - 1) {
            timer = setTimeout(() => void leave('archive'), Math.max(0, deadline - performance.now()));
            return;
        }
        timer = setTimeout(() => {
            if (leaving) return;
            image.classList.add('is-changing');
            imageTimer = setTimeout(() => {
                if (leaving) return;
                const n = index + 1;
                image.src = easterEggImages[n];
                image.classList.remove('is-changing');
                scheduleNext(n);
            }, Math.max(0, deadline - performance.now()));
        }, Math.max(0, deadline - performance.now() - photoFade));
    }
    window.addEventListener('message', e => {
        if (e.origin !== origin || e.source !== window.parent || e.data?.type !== 'llmt-leave' || !ready || leaving) return;
        // 부모도 10초를 검사하지만 자식에서도 최초 10초 동안 전환을 거부한다.
        if (performance.now() - startedAt < 10000) return;
        if (e.data.destination === 'archive' || e.data.destination === 'motion') void leave(e.data.destination);
    });
    window.addEventListener('pagehide', () => { leaving = true; clearAutoTimers(); stopEasterEggMusic(); }, {once:true});
    async function beginAutoEgg() {
        // 최초 사진 및 기존 페이지 페이드 준비 완료 후 36초/10초 카운트 시작.
        await Promise.race([preloaded[0].decode().catch(()=>{}), new Promise(resolve=>setTimeout(resolve,2500))]);
        if (leaving) return;
        startEasterEggMusic();
        const waitStart = performance.now();
        while (document.documentElement.dataset.memoryPageFade && performance.now() - waitStart < 7200) {
            await new Promise(resolve=>setTimeout(resolve,50));
        }
        if (leaving) return;
        startedAt = performance.now();
        ready = true;
        send({type:'llmt-ready', phase:'main'});
        scheduleNext(0);
    }
    void beginAutoEgg();
} else if(window.parent!==window && new URLSearchParams(location.search).get('llmt')==='1'){
    const origin=`${location.protocol}//${location.hostname}:5173`;
    const app=document.getElementById('app');
    let leaving=false;
    // 메인 화면 음악은 공통 음량 및 페이드 설정을 따른다.
    // 공통 문서 페이드가 화면과 음악을 함께 제어한다.
    window.parent.postMessage({type:'llmt-phase',phase:'main'},origin);
    let readySent=false;
    function notifyReady(){if(!readySent&&!leaving&&!mainScreen.hidden){readySent=true;window.parent.postMessage({type:'llmt-ready',phase:'main'},origin);}}
    const entryObserver = new MutationObserver(()=>{if(!document.documentElement.dataset.memoryPageFade){entryObserver.disconnect();notifyReady();}});
    entryObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-memory-page-fade']});
    if(!document.documentElement.dataset.memoryPageFade)notifyReady();
    setTimeout(notifyReady,MEDIA_TIMEOUT_MS+TRANSITION_MS+500);
    async function openArchive(){
        if(leaving || mainScreen.hidden)return;
        leaving=true;
        if(window.MemoryPageTransition) await window.MemoryPageTransition.go('/ai-archive?llmt=1');
        else location.href='/ai-archive?llmt=1';
    }
    document.querySelectorAll('.ai-archive-link').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();void openArchive();}));
    window.addEventListener('message',e=>{if(e.origin===origin&&e.source===window.parent&&e.data?.type==='llmt-leave'&&e.data.destination==='archive')void openArchive();});
    // 검색 및 로그인 중에는 가림 트리거를 비활성화한다.
    new MutationObserver(()=>{if(mainScreen.hidden){readySent=false;window.parent.postMessage({type:'llmt-inactive'},origin);}else if(!leaving){notifyReady();}}).observe(mainScreen,{attributes:true,attributeFilter:['hidden']});
}
