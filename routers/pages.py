"""기존 HTML 화면을 FastAPI 템플릿으로 전달합니다."""

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates

from config import BASE_DIR


# ==================================================
# 1. 화면 라우터 및 HTML 템플릿 설정
# ==================================================

router = APIRouter(tags=["화면"])
templates = Jinja2Templates(directory=BASE_DIR / "templates")


# ==================================================
# 2. 시작 화면
# ==================================================

@router.get("/", response_class=HTMLResponse, include_in_schema=False)
def choice_page(request: Request):
    """추억 검색과 기록 중에서 먼저 선택하는 시작 화면입니다."""
    # LLMT_ROOT_REDIRECT_V2: 루트 재시도도 준비 신호가 있는 검색 화면으로 이동.
    if request.query_params.get("llmt") == "1":
        query = request.url.query
        return RedirectResponse(url="/search?" + query, status_code=307,
                                headers={"Cache-Control": "no-store"})
    return templates.TemplateResponse(
        request=request,
        name="choice.html"
    )


# ==================================================
# 3. 한장의 추억 검색 및 메모리 화면
# ==================================================

@router.get("/search", response_class=HTMLResponse, include_in_schema=False)
def index_page(request: Request):
    """로그인과 추억 검색 화면을 표시합니다."""
    return templates.TemplateResponse(
        request=request,
        name="index.html"
    )


# ==================================================
# 4. 추억 작성 화면
# ==================================================

@router.get("/write", response_class=HTMLResponse, include_in_schema=False)
def write_page(request: Request):
    """익명 추억 작성 화면을 표시합니다."""
    return templates.TemplateResponse(
        request=request,
        name="write.html"
    )


# ==================================================
# 5. LLMT AI 아카이브 화면
# ==================================================
# 저장된 모션 캡처 이미지와 세 AI의 상상 내용을
# 별도의 아카이브 화면에서 열람할 수 있도록 연결합니다.

@router.get("/ai-archive", response_class=HTMLResponse, include_in_schema=False)
def ai_archive_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="ai_archive.html"
    )