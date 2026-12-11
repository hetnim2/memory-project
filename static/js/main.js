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


// 모바일 브라우저의 음악 재생 권한 확보

mobileSearchButton.addEventListener(
    'pointerdown',
    () => {

        const isMobile =
            window.matchMedia(
                '(max-width: 767px)'
            ).matches;

        if (!isMobile) return;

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

function showScreen(
    screenName,
    pushHistory = true
) {

    const isMobile =
        window.matchMedia(
            '(max-width: 767px)'
        ).matches;


    // 메모리 화면에서는 배경음악 재생

    if (screenName === 'memory') {

        memoryBgm.currentTime = 0;

        memoryBgm.volume = 1;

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

        showScreen('memory');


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

    memoryBgm.currentTime = 0;

    memoryBgm.volume = 1;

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

        }, 4500);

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

    }, 250);
}


// ==================================================
// 14. PC 이스터에그 시작 및 종료
// ==================================================

easterEggTrigger.addEventListener(
    'click',
    () => {

        easterEggIndex = 0;

        startEasterEggMusic();

        easterEggViewer.classList.add(
            'is-open'
        );

        easterEggViewer.setAttribute(
            'aria-hidden',
            'false'
        );

        showEasterEggImage(0);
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

            stopEasterEggMusic();

            window.location.href = '/';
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

    }, 250);
}


// ==================================================
// 18. 모바일 이스터에그 시작 및 종료
// ==================================================

mobileEasterEggTrigger.addEventListener(
    'click',
    () => {

        mobileEasterEggIndex = 0;

        startEasterEggMusic();

        mobileEasterEggViewer.classList.add(
            'active'
        );

        mobileEasterEggViewer.setAttribute(
            'aria-hidden',
            'false'
        );

        showMobileEasterEggImage(0);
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

            stopEasterEggMusic();

            history.back();
        }
    }
);
// ==================================================
// 19. LLMT 체험 전용 연결 (일반 웹 방문은 기존 동작 유지)
// ==================================================
if(window.parent!==window && new URLSearchParams(location.search).get('llmt')==='1'){
    const origin=`${location.protocol}//${location.hostname}:5173`;
    const app=document.getElementById('app');
    let leaving=false;
    // 메인 화면은 기존과 동일하게 무음으로 유지한다.
    app.style.transition='opacity 650ms ease';app.style.opacity='0';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{app.style.opacity='1';}));
    window.parent.postMessage({type:'llmt-phase',phase:'main'},origin);
    let readySent=false;
    function notifyReady(){if(!readySent&&!leaving&&!mainScreen.hidden){readySent=true;window.parent.postMessage({type:'llmt-ready',phase:'main'},origin);}}
    app.addEventListener('transitionend',e=>{if(e.target===app&&e.propertyName==='opacity')notifyReady();});
    setTimeout(notifyReady,850);
    async function openArchive(){
        if(leaving || mainScreen.hidden)return;
        leaving=true;app.style.opacity='0';
        // 현재는 메인 음악이 없다. 나중에 추가된 음악도 함께 페이드아웃한다.
        await Promise.all([new Promise(resolve=>setTimeout(resolve,650)),window.MemoryVolume?.fadeOutAll(650)]);
        location.href='/ai-archive?llmt=1';
    }
    document.querySelectorAll('.ai-archive-link').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();void openArchive();}));
    window.addEventListener('message',e=>{if(e.origin===origin&&e.source===window.parent&&e.data?.type==='llmt-leave'&&e.data.destination==='archive')void openArchive();});
    // 검색 및 로그인 중에는 가림 트리거를 비활성화한다.
    new MutationObserver(()=>{if(mainScreen.hidden){readySent=false;window.parent.postMessage({type:'llmt-inactive'},origin);}else if(!leaving){notifyReady();}}).observe(mainScreen,{attributes:true,attributeFilter:['hidden']});
}
