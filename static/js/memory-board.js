/** 추억을 8개씩 최대 200페이지에 표시하는 화면 로직입니다. */


// ==================================================
// 1. 메모리 페이지 기본 설정
// ==================================================

const NOTES_PER_PAGE = 8;
const MAX_PAGES = 200;

const WIKIMEDIA_BASE =
    'https://upload.wikimedia.org/wikipedia/commons/';


// ==================================================
// 2. 기존 장식용 서명 이미지
// ==================================================

const SIGNATURES = [
    [`${WIKIMEDIA_BASE}c/cd/Vincent_van_Gogh_signature_%28Vincent%29.svg`, 0.90],
    [`${WIKIMEDIA_BASE}7/70/Edvard_Munch%2C_signature.svg`, 0.95],
    [`${WIKIMEDIA_BASE}0/01/A._Einstein%27s_Signature.png`, 0.95],
    [`${WIKIMEDIA_BASE}5/57/Signature_Marie_Curie.svg`, 0.90],
    [`${WIKIMEDIA_BASE}b/b1/TeslaSignature.svg`, 0.90],
    [`${WIKIMEDIA_BASE}e/eb/Picasso_signature.svg`, 0.95],
    [`${WIKIMEDIA_BASE}a/a3/Sign_of_Taejong_of_Joseon.svg`, 1.05],
    [`${WIKIMEDIA_BASE}d/df/King_Sejo_of_Joseon_Sugyeol_%28Kao%29.svg`, 1.00],
    [`${WIKIMEDIA_BASE}4/45/Sign_of_Jeongjo_of_Joseon.svg`, 1.05],
    [`${WIKIMEDIA_BASE}2/25/SunjoSignature.png`, 0.95]
].map(([src, scale]) => ({ src, scale }));

const shuffledSignatures =
    [...SIGNATURES].sort(() => Math.random() - 0.5);


// ==================================================
// 3. PC 및 모바일 화면 요소
// ==================================================

const memoryView =
    document.getElementById('memoryView');

const noteBodies =
    [...document.querySelectorAll('.memory-body')];

const mobileNoteBodies =
    [...document.querySelectorAll('.mobile-memory-body')];

const pageIndicator =
    document.getElementById('pageIndicator');

const previousButton =
    document.getElementById('prevPage');

const nextButton =
    document.getElementById('nextPage');

let pages = createPages([]);

let currentPageIndex = 0;


// 출력 및 다운로드에 사용할 원본 데이터

let originalMemories = [];

let currentTargetName = '';


// ==================================================
// 4. 메모를 8개씩 200페이지로 분리
// ==================================================

function createPages(memories) {

    const result = Array.from(
        { length: MAX_PAGES },
        () => Array(NOTES_PER_PAGE).fill('')
    );

    memories
        .slice(0, NOTES_PER_PAGE * MAX_PAGES)
        .forEach((memory, index) => {

            const pageIndex =
                Math.floor(index / NOTES_PER_PAGE);

            const noteIndex =
                index % NOTES_PER_PAGE;

            result[pageIndex][noteIndex] = memory;
        });

    return result;
}


// ==================================================
// 5. PC 메모지 글자 크기 자동 조정
// ==================================================

function fitTextToNote(textElement) {

    const stageWidth =
        memoryView.getBoundingClientRect().width;

    let fontSize = Math.max(
        16,
        Math.min(20, stageWidth * 0.012)
    );

    const minimumSize = 13;

    textElement.style.fontSize = `${fontSize}px`;

    while (
        (
            textElement.scrollHeight >
            textElement.clientHeight ||

            textElement.scrollWidth >
            textElement.clientWidth
        ) &&
        fontSize > minimumSize
    ) {

        fontSize -= 0.5;

        if (fontSize < minimumSize) {

            fontSize = minimumSize;
        }

        textElement.style.fontSize =
            `${fontSize}px`;
    }
}


// ==================================================
// 6. 모바일 메모지 글자 크기 자동 조정
// ==================================================

function fitTextToMobileNote(textElement) {

    let fontSize = 8;

    const minimumSize = 6;

    textElement.style.fontSize = `${fontSize}px`;

    textElement.style.textAlign = 'left';

    textElement.style.whiteSpace = 'pre-wrap';

    textElement.style.wordBreak = 'keep-all';

    textElement.style.overflowWrap = 'break-word';

    textElement.style.lineHeight = '';

    while (
        (
            textElement.scrollHeight >
            textElement.clientHeight ||

            textElement.scrollWidth >
            textElement.clientWidth
        ) &&
        fontSize > minimumSize
    ) {

        fontSize -= 0.25;

        textElement.style.fontSize =
            `${fontSize}px`;
    }
}


// ==================================================
// 7. 기존 장식용 서명 표시
// ==================================================

function addSignature(noteBody, text, noteIndex) {

    const note =
        noteBody.closest('.memory-text');

    note.querySelectorAll('.memory-signature')
        .forEach(image => image.remove());

    if (!text || text.length > 50) {

        return;
    }

    const signatureIndex =
        currentPageIndex * NOTES_PER_PAGE + noteIndex;

    const signature =
        shuffledSignatures[
            signatureIndex % shuffledSignatures.length
        ];

    const image = document.createElement('img');

    image.className = 'memory-signature';

    image.src = signature.src;

    image.alt = '';

    image.setAttribute('aria-hidden', 'true');

    image.style.transform =
        `scale(${signature.scale})`;

    note.appendChild(image);
}


// ==================================================
// 8. 현재 페이지 화면 표시
// ==================================================

export function renderMemoryPage() {

    const currentPage =
        pages[currentPageIndex];


    // PC 메모지 8개 표시

    noteBodies.forEach((noteBody, index) => {

        const text = currentPage[index] ?? '';

        noteBody.textContent = text;

        addSignature(noteBody, text, index);
    });


    // 모바일 메모지 8개 표시

    mobileNoteBodies.forEach((noteBody, index) => {

        const text = currentPage[index] ?? '';

        noteBody.textContent = text;
    });


    // 현재 페이지 번호 표시

    pageIndicator.textContent =
        `${currentPageIndex + 1} / ${MAX_PAGES}`;

    previousButton.disabled =
        currentPageIndex === 0;

    nextButton.disabled =
        currentPageIndex === MAX_PAGES - 1;


    // 메모지에 맞춰 글자 크기를 조정한다.

    requestAnimationFrame(() => {

        noteBodies.forEach(fitTextToNote);

        mobileNoteBodies.forEach(fitTextToMobileNote);
    });
}


// ==================================================
// 9. 이름 검색 결과 저장
// ==================================================

export function setMemories(memories, targetName) {

    // 다운로드 기능에 사용할 실제 검색 결과 보관

    originalMemories = [...memories];

    currentTargetName = targetName;


    // 기존 화면에 표시할 메모 내용

    const memoryTexts = memories.map(
        memory => memory.memory_content
    );

    pages = createPages(memoryTexts);

    currentPageIndex = 0;

    if (memoryTexts.length === 0) {

        pages[0][0] =
            `${targetName}님에게 아직 남겨진 추억이 없습니다.`;
    }
}


// ==================================================
// 10. 출력 및 다운로드용 데이터 제공
// ==================================================
// 이후 인쇄, PDF, PNG 기능에서 사용한다.
// 화면의 빈 메모나 안내 문구는 실제 기록에 포함하지 않는다.

export function getMemoryExportData() {

    return {

        targetName: currentTargetName,

        memories: originalMemories.map(
            memory => ({ ...memory })
        ),

        currentPage: currentPageIndex + 1,

        totalPages: MAX_PAGES,

        notesPerPage: NOTES_PER_PAGE
    };
}


// ==================================================
// 11. 페이지 이동 기능
// ==================================================

export function initializeMemoryBoard() {

    previousButton.addEventListener('click', () => {

        if (currentPageIndex > 0) {

            currentPageIndex -= 1;

            renderMemoryPage();
        }
    });

    nextButton.addEventListener('click', () => {

        if (currentPageIndex < MAX_PAGES - 1) {

            currentPageIndex += 1;

            renderMemoryPage();
        }
    });


    // 기존 키보드 방향키 이동 기능

    window.addEventListener('keydown', event => {

        if (memoryView.hidden) {

            return;
        }

        // 입력창 사용 중에는 페이지를 이동하지 않는다.

        if (
            ['INPUT', 'TEXTAREA', 'SELECT'].includes(
                document.activeElement?.tagName
            )
        ) {

            return;
        }

        // 출력 선택창이 열려 있을 때도 이동하지 않는다.

        if (document.querySelector('dialog[open]')) {

            return;
        }

        if (event.key === 'ArrowLeft') {

            previousButton.click();
        }

        if (event.key === 'ArrowRight') {

            nextButton.click();
        }
    });


    // 기존 창 크기 변경 대응

    window.addEventListener('resize', () => {

        if (!memoryView.hidden) {

            requestAnimationFrame(() => {

                noteBodies.forEach(fitTextToNote);
            });
        }
    });
}