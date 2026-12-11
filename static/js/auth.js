/**
 * 한장의 추억 - 회원 인증 및 관리자 Excel 다운로드
 * 업데이트: 2026년 12월 9일
 */

import { authApi } from './api.js';


// ==================================================
// 1. 기존 회원 인증 화면 설정
// ==================================================

const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('loginId');
const passwordInput = document.getElementById('loginPassword');
const nicknameInput = document.getElementById('registerNickname');
const submitButton = document.getElementById('loginSubmit');
const modeButton = document.getElementById('authModeButton');
const logoutButton = document.getElementById('logoutButton');
const messageElement = document.getElementById('loginMessage');
const formTitle = document.getElementById('authFormTitle');

let registerMode = false;
let currentUser = null;
let showScreen = () => {};


// ==================================================
// 2. 관리자 꽃 모양 Excel 다운로드 버튼
// ==================================================

function updateAdminFlower() {

    const flower = document.getElementById(
        'excelFlowerButton'
    );

    if (!flower) return;

    flower.hidden = false;

    flower.onclick = event => {

        event.preventDefault();
        event.stopPropagation();

        if (document.getElementById('adminExportDialog')) {
            return;
        }

        const dialog = document.createElement('dialog');

        dialog.id = 'adminExportDialog';

        dialog.style.cssText = `
            border: 1px solid #c5ad8e;
            border-radius: 16px;
            padding: 28px;
            background: #f8f1e6;
            color: #60462f;
            width: min(340px, 85vw);
            box-shadow: 0 12px 50px #0004;
        `;

        dialog.innerHTML = `

            <h3 style="margin-top:0">
                추억 보관함
            </h3>

            <p style="font-size:14px">
                관리자 비밀번호를 입력해 주세요.
            </p>

            <input
                id="adminExportPassword"
                type="password"
                autocomplete="off"
                aria-label="관리자 비밀번호"
                style="
                    width:100%;
                    box-sizing:border-box;
                    padding:12px;
                    border:1px solid #c5ad8e;
                    border-radius:8px;
                    background:#fffaf2;
                    font-size:16px;
                "
            >

            <p
                id="adminExportStatus"
                role="status"
                style="
                    min-height:20px;
                    font-size:13px;
                    margin:10px 0;
                    overflow-wrap:anywhere;
                "
            ></p>

            <div style="
                display:flex;
                justify-content:flex-end;
                gap:10px;
            ">

                <button
                    id="adminExportCancel"
                    type="button"
                    style="
                        padding:10px 18px;
                        border:0;
                        border-radius:6px;
                        background:#e6d9c7;
                        cursor:pointer;
                    "
                >취소</button>

                <button
                    id="adminExportConfirm"
                    type="button"
                    style="
                        padding:10px 18px;
                        border:0;
                        border-radius:6px;
                        background:#aa8459;
                        color:white;
                        cursor:pointer;
                    "
                >다운로드</button>

            </div>
        `;

        document.body.appendChild(dialog);

        const passwordField = dialog.querySelector(
            '#adminExportPassword'
        );

        const status = dialog.querySelector(
            '#adminExportStatus'
        );

        const confirm = dialog.querySelector(
            '#adminExportConfirm'
        );

        const cancel = dialog.querySelector(
            '#adminExportCancel'
        );

        let downloading = false;

        dialog.addEventListener('close', () => {

            dialog.remove();

        }, { once: true });

        dialog.addEventListener('cancel', event => {

            if (downloading) {
                event.preventDefault();
            }
        });

        cancel.addEventListener('click', () => {

            dialog.close();
        });


        // ==================================================
        // 3. 비밀번호 확인 후 서버에 직접 다운로드 요청
        //
        // 기존 방식과 달리 입력창을 먼저 닫지 않는다.
        // 서버 응답과 오류를 입력창에 직접 표시한다.
        // ==================================================

        async function downloadExcel() {

            if (downloading) return;

            const password = passwordField.value;

            if (!password) {

                status.textContent =
                    '비밀번호를 입력해 주세요.';

                passwordField.focus();

                return;
            }

            downloading = true;

            confirm.disabled = true;
            cancel.disabled = true;
            passwordField.disabled = true;

            status.style.color = '#60462f';

            status.textContent =
                'Excel 파일을 생성하고 있습니다...';

            try {

                console.log('Excel 다운로드 요청 시작');

                const response = await fetch(
                    '/api/admin/export',
                    {
                        method: 'POST',

                        headers: {
                            'Content-Type': 'application/json'
                        },

                        body: JSON.stringify({
                            password: password
                        }),

                        credentials: 'same-origin',
                        cache: 'no-store'
                    }
                );

                console.log(
                    'Excel 서버 응답:',
                    response.status
                );

                if (!response.ok) {

                    const data = await response.json()
                        .catch(() => ({}));

                    throw new Error(
                        data.error ||
                        data.detail ||
                        `서버 오류: ${response.status}`
                    );
                }

                const contentType =
                    response.headers.get('content-type') || '';

                if (!contentType.includes(
                    'spreadsheetml.sheet'
                )) {

                    throw new Error(
                        '서버에서 Excel 파일을 반환하지 않았습니다.'
                    );
                }

                const blob = await response.blob();

                if (blob.size === 0) {

                    throw new Error(
                        '다운로드 파일이 비어 있습니다.'
                    );
                }

                const url = URL.createObjectURL(blob);

                const link = document.createElement('a');

                link.href = url;

                link.download =
                    'A_MEMORY_BACKUP.xlsx';

                document.body.appendChild(link);

                link.click();

                link.remove();

                setTimeout(() => {

                    URL.revokeObjectURL(url);

                }, 60000);

                status.style.color = '#50734d';

                status.textContent =
                    'Excel 다운로드 요청 완료!';

                passwordField.value = '';

                confirm.textContent = '완료';

                cancel.textContent = '닫기';

            } catch (error) {

                console.error(
                    'Excel 다운로드 오류:',
                    error
                );

                status.style.color = '#a33b32';

                status.textContent = error.message;

                passwordField.value = '';

            } finally {

                downloading = false;

                confirm.disabled = false;
                cancel.disabled = false;
                passwordField.disabled = false;

                if (confirm.textContent === '완료') {

                    confirm.onclick = () => {
                        dialog.close();
                    };

                } else {

                    passwordField.focus();
                }
            }
        }

        confirm.addEventListener('click', () => {

            if (confirm.textContent !== '완료') {
                downloadExcel();
            }
        });

        passwordField.addEventListener(
            'keydown',
            event => {

                if (event.key === 'Enter') {

                    event.preventDefault();

                    downloadExcel();
                }
            }
        );

        dialog.showModal();

        passwordField.focus();
    };
}


// ==================================================
// 4. 기존 로그인 안내 메시지
// ==================================================

export function showAuthMessage(message) {

    if (messageElement) {
        messageElement.textContent = message;
    }
}


// ==================================================
// 5. 기존 회원가입 및 로그인 화면 전환
// ==================================================

function setRegisterMode(enabled) {

    registerMode = enabled;

    loginForm.classList.toggle(
        'register-mode',
        registerMode
    );

    nicknameInput.hidden = !registerMode;
    nicknameInput.required = registerMode;

    passwordInput.autocomplete = registerMode
        ? 'new-password'
        : 'current-password';

    submitButton.textContent = registerMode
        ? '회원가입 →'
        : '로그인 →';

    modeButton.textContent = registerMode
        ? '이미 회원이신가요? 로그인'
        : '처음이신가요? 회원가입';

    formTitle.textContent = registerMode
        ? '회원가입'
        : '로그인';

    showAuthMessage('');
}


// ==================================================
// 6. 기존 로그인 상태 관리
// ==================================================

function renderAuthState() {

    const authenticated = Boolean(currentUser);

    usernameInput.hidden = authenticated;
    passwordInput.hidden = authenticated;

    nicknameInput.hidden =
        authenticated || !registerMode;

    submitButton.hidden = authenticated;
    modeButton.hidden = authenticated;
    logoutButton.hidden = !authenticated;

    if (authenticated) {

        showAuthMessage(
            `${currentUser.nickname}님으로 로그인되어 있습니다.`
        );
    }
}


// ==================================================
// 7. 기존 회원가입 및 로그인
// ==================================================

async function submitAuthForm(event) {

    event.preventDefault();

    submitButton.disabled = true;

    showAuthMessage(
        registerMode
            ? '회원가입 중입니다...'
            : '로그인 중입니다...'
    );

    try {

        const commonPayload = {
            username: usernameInput.value.trim(),
            password: passwordInput.value.trim()
        };

        const data = registerMode

            ? await authApi.register({
                ...commonPayload,
                nickname: nicknameInput.value.trim()
            })

            : await authApi.login(commonPayload);

        currentUser = data.user;

        loginForm.reset();

        setRegisterMode(false);

        renderAuthState();

        showScreen('main');

    } catch (error) {

        showAuthMessage(error.message);

        passwordInput.value = '';

        passwordInput.focus();

    } finally {

        submitButton.disabled = false;
    }
}


// ==================================================
// 8. 기존 로그아웃
// ==================================================

async function logout() {

    logoutButton.disabled = true;

    try {

        await authApi.logout();

        currentUser = null;

        renderAuthState();

        showAuthMessage('로그아웃되었습니다.');

    } catch (error) {

        showAuthMessage(error.message);

    } finally {

        logoutButton.disabled = false;
    }
}


// ==================================================
// 9. 기존 로그인 세션 복원
// ==================================================

async function restoreSession() {

    try {

        const data = await authApi.currentUser();

        currentUser = data.authenticated
            ? data.user
            : null;

    } catch (error) {

        currentUser = null;

        showAuthMessage(error.message);
    }

    renderAuthState();
}


// ==================================================
// 10. 초기 실행
// ==================================================

export function initializeAuth(screenController) {

    showScreen = screenController;

    updateAdminFlower();

    if (
        loginForm &&
        usernameInput &&
        passwordInput &&
        nicknameInput &&
        submitButton &&
        modeButton &&
        logoutButton &&
        formTitle
    ) {

        loginForm.addEventListener(
            'submit',
            submitAuthForm
        );

        modeButton.addEventListener(
            'click',
            () => setRegisterMode(!registerMode)
        );

        logoutButton.addEventListener(
            'click',
            logout
        );

        restoreSession();
    }
}