/**
 * 한장의 추억 - 인쇄 및 다운로드
 * 업데이트: 2026년 12월 8일
 *
 * 기존 메모리 화면과 배경은 변경하지 않는다.
 */

import {
    getMemoryExportData
} from './memory-board.js?v=20261208-1';


// ==================================================
// 1. 화면 요소와 기본 설정
// ==================================================

const $ = id => document.getElementById(id);

const dialog = $('memoryExportDialog');
const submitButton = $('exportSubmitButton');
const statusMessage = $('exportStatus');

const designCards = [
    ...document.querySelectorAll('.export-design-card')
];

const formatButtons = [
    ...document.querySelectorAll('.export-format-button')
];

const rangeOptions = [
    ...document.querySelectorAll('[name="exportRange"]')
];

let selectedDesign = 'portrait-four';
let selectedFormat = 'pdf';
let selectedRange = 'current';

const PRINT_BACKGROUND =
    '/static/assets/print/memory_print.png?v=20261208-1';

const MEMORY_BACKGROUND =
    '/static/assets/images/memory-poster.jpg?v=20260913-2';

const imageCache = new Map();


// ==================================================
// 2. 배경 이미지 불러오기
// ==================================================

function loadImage(src) {

    if (!imageCache.has(src)) {

        const promise = new Promise((resolve, reject) => {

            const image = new Image();

            image.onload = () => resolve(image);

            image.onerror = () => reject(
                new Error('배경 이미지를 불러오지 못했습니다.')
            );

            image.src = src;
        });

        imageCache.set(src, promise);

        promise.catch(() => imageCache.delete(src));
    }

    return imageCache.get(src);
}


// ==================================================
// 3. 출력 범위에 해당하는 실제 추억 가져오기
// ==================================================

export function getSelectedMemories() {

    const data = getMemoryExportData();

    let memories = data.memories;

    if (selectedRange === 'current') {

        const start =
            (data.currentPage - 1) * data.notesPerPage;

        memories = memories.slice(
            start,
            start + data.notesPerPage
        );
    }

    if (selectedRange === 'range') {

        const first = Number($('exportStartPage').value);
        const last = Number($('exportEndPage').value);

        if (
            !Number.isInteger(first) ||
            !Number.isInteger(last) ||
            first < 1 ||
            last > data.totalPages ||
            first > last
        ) {
            throw new Error(
                '페이지 범위를 올바르게 입력해 주세요.'
            );
        }

        memories = memories.slice(
            (first - 1) * data.notesPerPage,
            last * data.notesPerPage
        );
    }

    return {
        targetName: data.targetName,
        design: selectedDesign,
        format: selectedFormat,
        range: selectedRange,
        memories
    };
}


// ==================================================
// 4. 메모지 글자 크기와 줄바꿈 조정
// ==================================================

function wrapText(ctx, text, maxWidth) {

    const lines = [];

    String(text || '').split('\n').forEach(paragraph => {

        let line = '';

        for (const char of paragraph) {

            const candidate = line + char;

            if (
                ctx.measureText(candidate).width > maxWidth &&
                line
            ) {
                lines.push(line);
                line = char;
            } else {
                line = candidate;
            }
        }

        lines.push(line);
    });

    return lines;
}


function drawMemoryText(
    ctx,
    text,
    x,
    y,
    width,
    height,
    fontSize = 76
) {

    if (!text) return;

    ctx.save();

    ctx.fillStyle = '#493b2e';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    let size = fontSize;
    let lines;
    let lineHeight;

    while (true) {

        ctx.font =
            `${size}px Gaegu, "Malgun Gothic", sans-serif`;

        lineHeight = size * 1.4;

        lines = wrapText(ctx, text, width);

        if (lines.length * lineHeight <= height) {
            break;
        }

        if (size <= 22) {
            ctx.restore();
            throw new Error('메모 내용이 출력 영역보다 깁니다.');
        }

        size -= 2;
    }

    lines.forEach((line, index) => {

        ctx.fillText(
            line,
            x,
            y + index * lineHeight
        );
    });

    ctx.restore();
}


// ==================================================
// 5. 원본 이미지 비율 유지
// ==================================================

function drawContainedImage(ctx, image, x, y, width, height) {

    const scale = Math.min(
        width / image.naturalWidth,
        height / image.naturalHeight
    );

    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;

    const left = x + (width - w) / 2;
    const top = y + (height - h) / 2;

    ctx.drawImage(image, left, top, w, h);

    return {
        x: left,
        y: top,
        width: w,
        height: h
    };
}


// ==================================================
// 6. 기존 세로형 이미지 - 메모 4개
// ==================================================

async function drawPortraitFour(ctx, memories, w, h) {

    const image = await loadImage(PRINT_BACKGROUND);

    const area = drawContainedImage(
        ctx, image, 0, 0, w, h
    );

    const positions = [
        [0.08, 0.25, 0.37, 0.27],
        [0.54, 0.25, 0.37, 0.27],
        [0.08, 0.61, 0.37, 0.27],
        [0.54, 0.61, 0.37, 0.27]
    ];

    memories.forEach((memory, index) => {

        const [x, y, width, height] = positions[index];

        drawMemoryText(
            ctx,
            memory.memory_content,
            area.x + x * area.width,
            area.y + y * area.height,
            width * area.width,
            height * area.height,
            80
        );
    });
}


// ==================================================
// 7. 기존 가로형 화면 - 메모 8개
// ==================================================

async function drawLandscapeEight(ctx, memories, w, h) {

    const image = await loadImage(MEMORY_BACKGROUND);

    const area = drawContainedImage(
        ctx, image, 0, 0, w, h
    );

    const positions = [
        [17, 11.5, 23, 20, -7],
        [48.5, 11.5, 16, 22, 3],
        [79.5, 13, 13, 22, -6.5],
        [35.5, 46, 13, 20, 1],
        [52.5, 50, 13, 20, 0],
        [72.5, 47.5, 17, 20, 0],
        [4, 79, 20, 15, 2],
        [53, 81, 20, 17, -1]
    ];

    memories.forEach((memory, index) => {

        const [x, y, width, height, rotation] =
            positions[index];

        const left = area.x + area.width * x / 100;
        const top = area.y + area.height * y / 100;

        const noteWidth = area.width * width / 100;
        const noteHeight = area.height * height / 100;

        ctx.save();

        ctx.translate(
            left + noteWidth / 2,
            top + noteHeight / 2
        );

        ctx.rotate(rotation * Math.PI / 180);

        drawMemoryText(
            ctx,
            memory.memory_content,
            -noteWidth * 0.43,
            -noteHeight * 0.40,
            noteWidth * 0.86,
            noteHeight * 0.80,
            55
        );

        ctx.restore();
    });
}


// ==================================================
// 8. 세로 모아보기 꽃 장식
// ==================================================

function drawFlower(ctx, x, y, size) {

    ctx.save();

    ctx.translate(x, y);

    ctx.strokeStyle = '#87977a';
    ctx.lineWidth = size * 0.035;

    ctx.beginPath();
    ctx.moveTo(0, size * 0.8);

    ctx.quadraticCurveTo(
        size * 0.2,
        size * 0.3,
        0,
        0
    );

    ctx.stroke();

    for (let i = 0; i < 5; i++) {

        ctx.save();

        ctx.rotate(i * Math.PI * 2 / 5);

        ctx.fillStyle = '#d8b7a0';

        ctx.beginPath();

        ctx.ellipse(
            0,
            -size * 0.16,
            size * 0.11,
            size * 0.17,
            0,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();
    }

    ctx.fillStyle = '#bc9a61';

    ctx.beginPath();

    ctx.arc(
        0, 0,
        size * 0.085,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();
}


// ==================================================
// 9. 세로 모아보기 - 메모 8개
// ==================================================

async function drawPortraitEight(ctx, memories, w, h) {

    const gradient = ctx.createLinearGradient(
        0, 0, w, h
    );

    gradient.addColorStop(0, '#fffaf1');
    gradient.addColorStop(1, '#efe0c9');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#b49a78';
    ctx.lineWidth = 5;

    ctx.strokeRect(
        70, 70,
        w - 140,
        h - 140
    );

    ctx.lineWidth = 2;

    ctx.strokeRect(
        90, 90,
        w - 180,
        h - 180
    );

    ctx.fillStyle = '#60462f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 155px Gaegu, sans-serif';

    ctx.fillText(
        '한장의 추억',
        w / 2,
        250
    );

    ctx.font = '65px Gaegu, sans-serif';

    ctx.fillText(
        '그리고, 우리들의 기억',
        w / 2,
        390
    );

    drawFlower(ctx, 300, 260, 130);
    drawFlower(ctx, w - 300, 260, 130);

    const margin = 150;
    const gapX = 65;
    const gapY = 50;
    const startY = 550;

    const cardWidth =
        (w - margin * 2 - gapX) / 2;

    const cardHeight =
        (h - startY - 150 - gapY * 3) / 4;

    const paperColors = [
        '#fffaf0',
        '#f4ead8',
        '#f8eee4',
        '#f7edda',
        '#fbf4e9',
        '#f2ecdf',
        '#faf0df',
        '#fff7e9'
    ];

    for (let i = 0; i < 8; i++) {

        const col = i % 2;
        const row = Math.floor(i / 2);

        const x =
            margin + col * (cardWidth + gapX);

        const y =
            startY + row * (cardHeight + gapY);

        ctx.save();

        ctx.shadowColor = 'rgba(94,65,36,0.15)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;

        ctx.fillStyle = paperColors[i];

        ctx.beginPath();

        ctx.roundRect(
            x, y,
            cardWidth,
            cardHeight,
            35
        );

        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#c9b394';
        ctx.lineWidth = 3;

        ctx.beginPath();

        ctx.roundRect(
            x + 15,
            y + 15,
            cardWidth - 30,
            cardHeight - 30,
            25
        );

        ctx.stroke();

        ctx.save();

        ctx.translate(x + 130, y + 20);
        ctx.rotate(-0.10);

        ctx.fillStyle = 'rgba(183,157,119,0.25)';
        ctx.fillRect(-85, -20, 170, 42);

        ctx.restore();

        drawFlower(
            ctx,
            x + cardWidth - 105,
            y + cardHeight - 120,
            90
        );

        if (memories[i]) {

            drawMemoryText(
                ctx,
                memories[i].memory_content,
                x + 65,
                y + 65,
                cardWidth - 145,
                cardHeight - 155,
                72
            );
        }
    }
}


// ==================================================
// 10. A4 고해상도 이미지 생성
// ==================================================

async function createPrintCanvas(design, memories) {

    await document.fonts.ready;

    const landscape = design === 'landscape-eight';

    const canvas = document.createElement('canvas');

    canvas.width = landscape ? 3508 : 2480;
    canvas.height = landscape ? 2480 : 3508;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';

    ctx.fillRect(
        0, 0,
        canvas.width,
        canvas.height
    );

    const draw = {
        'portrait-four': drawPortraitFour,
        'landscape-eight': drawLandscapeEight,
        'portrait-eight': drawPortraitEight
    }[design];

    if (!draw) {
        throw new Error('출력 디자인이 올바르지 않습니다.');
    }

    await draw(
        ctx,
        memories,
        canvas.width,
        canvas.height
    );
    // 검색한 사람의 이름을 출력물 상단에 자동으로 표시한다.
    // 개구 Bold 손글씨체와 따뜻한 갈색을 적용한다.

    const { targetName } = getMemoryExportData();

    if (design === 'portrait-four' && targetName) {

        ctx.save();

        ctx.font = 'bold 100px Gaegu, "Malgun Gothic", sans-serif';
        ctx.fillStyle = '#60462f';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillText(
            `To. ${targetName}`,
            canvas.width / 2,
            canvas.height * 0.17,
            canvas.width * 0.8
        );

        ctx.restore();
    }
    return canvas;
}


// ==================================================
// 11. 실제 추억 미리보기 생성
// ==================================================

let previewRequest = 0;

async function updatePreviews() {

    const request = ++previewRequest;

    const data = getMemoryExportData();

    const offset =
        (data.currentPage - 1) * data.notesPerPage;

    const memories = data.memories.slice(
        offset,
        offset + 8
    );

    const previews = [
        ['portrait-four', 'previewPortraitFour', 4],
        ['landscape-eight', 'previewLandscapeEight', 8],
        ['portrait-eight', 'previewPortraitEight', 8]
    ];

    for (const [design, id, count] of previews) {

        let canvas;

        try {

            canvas = await createPrintCanvas(
                design,
                memories.slice(0, count)
            );

            if (request !== previewRequest) return;

            const element = $(id);

            if (!element) continue;

            const small = document.createElement('canvas');

            small.width = 400;

            small.height = Math.round(
                400 * canvas.height / canvas.width
            );

            small.getContext('2d').drawImage(
                canvas,
                0, 0,
                small.width,
                small.height
            );

            if (element.tagName === 'CANVAS') {

                element.width = small.width;
                element.height = small.height;

                element.getContext('2d').drawImage(
                    small, 0, 0
                );

            } else {

                element.src =
                    small.toDataURL('image/jpeg', 0.9);
            }

        } catch (error) {

            console.warn('미리보기 오류:', error);

        } finally {

            if (canvas) {
                canvas.width = 1;
                canvas.height = 1;
            }
        }
    }
}


// ==================================================
// 12. 출력 선택창
// ==================================================

function openExportDialog() {

    const data = getMemoryExportData();

    $('exportStartPage').value = data.currentPage;
    $('exportEndPage').value = data.currentPage;

    $('exportStartPage').max = data.totalPages;
    $('exportEndPage').max = data.totalPages;

    selectedRange = 'current';

    rangeOptions.forEach(option => {
        option.checked = option.value === 'current';
    });

    $('exportRangeInputs').hidden = true;

    statusMessage.textContent = '';

    if (!dialog.open) {
        dialog.showModal();
    }

    updatePreviews();
}


function selectDesign(card) {

    selectedDesign = card.dataset.design;

    designCards.forEach(item => {

        const selected = item === card;

        item.classList.toggle(
            'selected',
            selected
        );

        item.setAttribute(
            'aria-pressed',
            String(selected)
        );
    });
}


function selectFormat(button) {

    selectedFormat = button.dataset.format;

    formatButtons.forEach(item => {

        const selected = item === button;

        item.classList.toggle(
            'selected',
            selected
        );

        item.setAttribute(
            'aria-pressed',
            String(selected)
        );
    });

    const labels = {
        pdf: 'PDF 저장하기',
        png: 'PNG 다운로드',
        print: '추억 인쇄하기'
    };

    submitButton.textContent =
        labels[selectedFormat];

    statusMessage.textContent = '';
}


// ==================================================
// 13. PNG 다운로드
// ==================================================

function downloadBlob(blob, filename) {

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(
        () => URL.revokeObjectURL(url),
        60000
    );
}


function canvasToBlob(canvas) {

    return new Promise((resolve, reject) => {

        canvas.toBlob(blob => {

            if (blob) {
                resolve(blob);
            } else {
                reject(
                    new Error('이미지 생성 실패')
                );
            }

        }, 'image/png');
    });
}


function safeFilename(name) {

    return String(name || '한장의 추억')
        .replace(/[\\/:*?"<>|]/g, '_');
}


// ==================================================
// 14. 여러 PNG를 ZIP 파일로 저장
// ==================================================

const crcTable = Array.from(
    { length: 256 },
    (_, index) => {

        let crc = index;

        for (let i = 0; i < 8; i++) {

            crc = (crc & 1)
                ? 0xedb88320 ^ (crc >>> 1)
                : crc >>> 1;
        }

        return crc >>> 0;
    }
);


function crc32(bytes) {

    let crc = 0xffffffff;

    for (const byte of bytes) {

        crc =
            crcTable[(crc ^ byte) & 255] ^
            (crc >>> 8);
    }

    return (crc ^ 0xffffffff) >>> 0;
}


async function createZip(files) {

    const localParts = [];
    const centralParts = [];

    let offset = 0;
    let centralSize = 0;

    for (const file of files) {

        const name =
            new TextEncoder().encode(file.name);

        const bytes =
            new Uint8Array(
                await file.blob.arrayBuffer()
            );

        const crc = crc32(bytes);

        const local =
            new Uint8Array(30 + name.length);

        const lv = new DataView(local.buffer);

        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, bytes.length, true);
        lv.setUint32(22, bytes.length, true);
        lv.setUint16(26, name.length, true);

        local.set(name, 30);

        localParts.push(local, file.blob);

        const central =
            new Uint8Array(46 + name.length);

        const cv = new DataView(central.buffer);

        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, bytes.length, true);
        cv.setUint32(24, bytes.length, true);
        cv.setUint16(28, name.length, true);
        cv.setUint32(42, offset, true);

        central.set(name, 46);

        centralParts.push(central);

        centralSize += central.length;

        offset += local.length + bytes.length;

        if (offset > 2000000000) {

            throw new Error(
                '파일이 너무 큽니다. 출력 범위를 나누어 주세요.'
            );
        }
    }

    const end = new Uint8Array(22);

    const ev = new DataView(end.buffer);

    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);

    return new Blob(
        [...localParts, ...centralParts, end],
        { type: 'application/zip' }
    );
}


// ==================================================
// 15. 인쇄 전용 창 생성
// ==================================================

function createPrintWindow(landscape, filename) {

    const popup = window.open(
        '',
        '_blank',
        'width=1000,height=850'
    );

    if (!popup) {

        throw new Error(
            '팝업 차단을 해제해 주세요.'
        );
    }

    const doc = popup.document;

    doc.open();

    doc.write(`
        <!DOCTYPE html>
        <html lang="ko">
        <head>
            <meta charset="UTF-8">

            <style>

                @page {
                    size: A4 ${landscape ? 'landscape' : 'portrait'};
                    margin: 0;
                }

                * {
                    box-sizing: border-box;
                }

                body {
                    margin: 0;
                    background: #e5e0d8;
                    font-family: sans-serif;
                }

                #loading {
                    padding: 30px;
                    text-align: center;
                }

                #printToolbar {
                    display: none;
                    padding: 15px;
                    text-align: center;
                }

                #printToolbar button {
                    padding: 10px 30px;
                    cursor: pointer;
                }

                .print-page {
                    width: ${landscape ? '297mm' : '210mm'};
                    height: ${landscape ? '210mm' : '297mm'};
                    margin: 12px auto;
                    background: white;
                    break-after: page;
                    overflow: hidden;
                }

                .print-page:last-child {
                    break-after: auto;
                }

                .print-page img {
                    display: block;
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                }

                @media print {

                    body {
                        background: white;
                        print-color-adjust: exact;
                        -webkit-print-color-adjust: exact;
                    }

                    #loading,
                    #printToolbar {
                        display: none !important;
                    }

                    .print-page {
                        margin: 0;
                    }
                }

            </style>
        </head>

        <body>

            <div id="loading">
                추억 이미지를 준비하고 있습니다.
            </div>

            <div id="printToolbar">
                <button id="printNow">
                    인쇄 / PDF 저장
                </button>
            </div>

            <main id="printPages"></main>

        </body>
        </html>
    `);

    doc.close();

    doc.title = filename;

    return popup;
}


// ==================================================
// 16. 인쇄 이미지 로딩 완료 확인
//
// 기존 오류 방지:
// 이미지 주소를 로딩 직후 삭제하지 않는다.
// 인쇄 전용 창에서 모든 이미지가 준비된 뒤 인쇄한다.
// ==================================================

async function appendPrintPage(popup, canvas) {

    if (popup.closed) {

        throw new Error(
            '인쇄 창이 닫혔습니다.'
        );
    }

    const doc = popup.document;

    const sheet = doc.createElement('div');

    sheet.className = 'print-page';

    const image = doc.createElement('img');

    // 인쇄용 이미지를 직접 포함하여
    // 임시 이미지 주소가 사라지는 문제를 방지한다.

    image.src = canvas.toDataURL(
        'image/jpeg',
        0.97
    );

    sheet.appendChild(image);

    doc.getElementById('printPages')
        .appendChild(sheet);

    // 이미지 해석이 끝날 때까지 기다린다.

    await image.decode();

    if (
        !image.complete ||
        image.naturalWidth === 0
    ) {

        throw new Error(
            '인쇄 이미지 로딩 실패'
        );
    }
}


// ==================================================
// 17. 실제 인쇄 및 다운로드 실행
// ==================================================

let exporting = false;

async function prepareExport() {

    if (exporting) return;

    let popup = null;

    exporting = true;
    submitButton.disabled = true;

    try {

        const data = getSelectedMemories();

        if (data.memories.length === 0) {

            throw new Error(
                '선택한 범위에 저장된 추억이 없습니다.'
            );
        }

        const notesPerSheet =
            data.design === 'portrait-four'
                ? 4
                : 8;

        const total = Math.ceil(
            data.memories.length / notesPerSheet
        );

        if (total > 30) {

            throw new Error(
                '한 번에 30장까지 출력할 수 있습니다. ' +
                '페이지 범위를 나누어 주세요.'
            );
        }

        const filename =
            safeFilename(data.targetName) +
            '_한장의추억';

        if (data.format !== 'png') {

            popup = createPrintWindow(
                data.design === 'landscape-eight',
                filename
            );
        }

        const files = [];

        for (let page = 0; page < total; page++) {

            statusMessage.textContent =
                `출력 이미지 생성 중 ${page + 1} / ${total}`;

            const memories = data.memories.slice(
                page * notesPerSheet,
                (page + 1) * notesPerSheet
            );

            const canvas = await createPrintCanvas(
                data.design,
                memories
            );

            try {

                if (data.format === 'png') {

                    const blob =
                        await canvasToBlob(canvas);

                    files.push({
                        name: `${filename}_${page + 1}.png`,
                        blob
                    });

                } else {

                    await appendPrintPage(
                        popup,
                        canvas
                    );
                }

            } finally {

                canvas.width = 1;
                canvas.height = 1;
            }
        }


        // PNG 다운로드

        if (data.format === 'png') {

            if (files.length === 1) {

                downloadBlob(
                    files[0].blob,
                    files[0].name
                );

            } else {

                const zip = await createZip(files);

                downloadBlob(
                    zip,
                    `${filename}.zip`
                );
            }

            statusMessage.textContent =
                `PNG ${total}장 다운로드 요청 완료.`;

            return;
        }


        // 모든 이미지가 준비된 후 인쇄 실행

        if (popup.closed) {

            throw new Error(
                '인쇄 창이 닫혔습니다.'
            );
        }

        const doc = popup.document;

        doc.getElementById('loading').remove();

        doc.getElementById('printToolbar')
            .style.display = 'block';

        doc.getElementById('printNow')
            .addEventListener('click', () => {

                popup.focus();
                popup.print();
            });

        popup.focus();

        // 인쇄 화면의 렌더링을 위한 추가 여유

        await new Promise(resolve => {
            setTimeout(resolve, 700);
        });

        if (!popup.closed) {

            popup.print();
        }

        statusMessage.textContent =
            data.format === 'pdf'
                ? '인쇄 창에서 PDF로 저장을 선택하세요.'
                : '연결된 프린터를 선택하세요.';

    } catch (error) {

        if (popup && !popup.closed) {
            popup.close();
        }

        statusMessage.textContent =
            error.message;

    } finally {

        exporting = false;

        submitButton.disabled = false;
    }
}


// ==================================================
// 18. 모든 버튼 연결
// ==================================================

export function initializeMemoryExport() {

    $('memoryDownloadButton')?.addEventListener(
        'click',
        openExportDialog
    );

    $('mobileMemoryDownloadButton')?.addEventListener(
        'click',
        openExportDialog
    );

    $('exportCloseButton')?.addEventListener(
        'click',
        () => dialog.close()
    );

    designCards.forEach(card => {

        card.addEventListener(
            'click',
            () => selectDesign(card)
        );
    });

    formatButtons.forEach(button => {

        button.addEventListener(
            'click',
            () => selectFormat(button)
        );
    });

    rangeOptions.forEach(option => {

        option.addEventListener('change', () => {

            if (!option.checked) return;

            selectedRange = option.value;

            $('exportRangeInputs').hidden =
                selectedRange !== 'range';

            statusMessage.textContent = '';
        });
    });

    submitButton?.addEventListener(
        'click',
        prepareExport
    );
}