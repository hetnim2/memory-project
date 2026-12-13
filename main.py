"""FastAPI 앱을 조립하고 웹 서버가 불러오는 시작 파일입니다."""

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from config import BASE_DIR, get_settings, validate_production_settings
from routers import auth, health, memories, pages, ai_archive, admin_export

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    """서버 시작 시 배포용 비밀값 누락을 먼저 확인합니다."""
    validate_production_settings(settings)
    yield


app = FastAPI(
    title="한장의 추억 API",
    description="회원 인증과 추억 저장·조회 기능을 제공하는 FastAPI 서버",
    version="1.0.0",
    lifespan=lifespan,
)


# ==================================================
# 1. 로그인 세션 및 보안 설정
# ==================================================

app.add_middleware(
    SessionMiddleware,
    secret_key=settings.session_secret,
    session_cookie="memory_book_session",
    max_age=settings.session_max_age_seconds,
    same_site="lax",
    https_only=settings.session_https_only,
)

if settings.allowed_hosts != ("*",):
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=list(settings.allowed_hosts),
    )


# ==================================================
# 2. 정적 파일 및 기존 API 연결
# ==================================================

app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static"
)

app.include_router(pages.router)
app.include_router(auth.router)
app.include_router(memories.router)
app.include_router(health.router)


# ==================================================
# 3. LLMT AI 아카이브 API
# ==================================================

app.include_router(ai_archive.router)


# ==================================================
# 4. 관리자 전용 Excel 다운로드 API
#
# 일반 추억과 AI 아카이브 전체 기록을
# 관리자만 Excel 파일로 다운로드할 수 있다.
# ==================================================

app.include_router(admin_export.router)


# ==================================================
# 5. 브라우저 보안 헤더
# ==================================================

@app.middleware("http")
async def add_security_headers(request: Request, call_next):

    response = await call_next(request)

    response.headers["X-Content-Type-Options"] = "nosniff"
    # LLMT_FRAME_POLICY_V2: 같은 로컬/LAN 호스트의 LLMT(5173)만 허용한다.
    # 로컬/LAN 화면만 허용하며 관리자 API 및 외부 인터넷 호스트에는 DENY를 유지한다.
    from ipaddress import ip_address, ip_network

    host = (request.url.hostname or "").lower()
    trusted_local = host == "localhost"
    if not trusted_local:
        try:
            address = ip_address(host)
            trusted_local = address.is_loopback or any(
                address in ip_network(network)
                for network in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "fc00::/7")
            )
        except ValueError:
            trusted_local = False
    if (
        trusted_local
        and request.url.scheme in ("http", "https")
        and request.method in ("GET", "HEAD")
        and request.url.path in ("/", "/search", "/write", "/ai-archive")
        and response.headers.get("content-type", "").startswith("text/html")
        and 200 <= response.status_code < 300
    ):
        frame_host = f"[{host}]" if ":" in host else host
        parent = f"{request.url.scheme}://{frame_host}:5173"
        # X-Frame-Options DENY와 충돌하지 않도록 이 응답에만 제거하고
        # CSP frame-ancestors로 정확한 부모 출처를 지정한다.
        if "X-Frame-Options" in response.headers:
            del response.headers["X-Frame-Options"]
        existing = response.headers.get("Content-Security-Policy")
        policy = f"frame-ancestors {parent}"
        response.headers["Content-Security-Policy"] = f"{existing}, {policy}" if existing else policy
    else:
        response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"

    # HTML/코드만 최신 응답 사용. 이미지, 영상, 음악의 캐시는 유지한다.
    content_type = response.headers.get("content-type", "").lower()
    if (content_type.startswith("text/html") or
        (request.url.path.startswith("/static/") and
         request.url.path.lower().endswith((".js", ".mjs", ".css")))):
        response.headers["Cache-Control"] = "no-store, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"

    return response


# ==================================================
# 6. 오류 처리
# ==================================================

@app.exception_handler(HTTPException)
async def http_error_handler(_: Request, exc: HTTPException):

    return JSONResponse(
        status_code=exc.status_code,
        content={"error": str(exc.detail)},
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError):

    first_error = exc.errors()[0] if exc.errors() else {}
    message = first_error.get("msg", "입력값을 확인해 주세요.")

    return JSONResponse(
        status_code=422,
        content={"error": message}
    )