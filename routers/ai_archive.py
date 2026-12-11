import os
import base64
import binascii
import secrets

from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel, Field

from database import open_cursor


# ==================================================
# 1. AI 아카이브 전용 라우터 및 페이지 설정
# ==================================================

router = APIRouter(
    prefix="/api/ai-archive",
    tags=["AI Archive"]
)

# AI 아카이브 화면에서 열람할 최대 페이지 수
# 데이터베이스의 실제 저장 개수는 제한하지 않는다.

MAX_ARCHIVE_PAGES = 500


# ==================================================
# 2. LLMT에서 전달받을 데이터 구조
# ==================================================

class ArchiveData(BaseModel):

    capture_id: str = Field(
        min_length=1,
        max_length=64
    )

    image: str = Field(max_length=8_000_000)

    gpt_content: str = Field(max_length=20000)
    gemini_content: str = Field(max_length=20000)
    claude_content: str = Field(max_length=20000)

    captured_at: datetime | None = None


# ==================================================
# 3. AI 기록 수신 및 데이터베이스 저장
# ==================================================

@router.post("")
def save_ai_archive(
    data: ArchiveData,
    x_archive_key: str = Header(default="")
):

    # 허가된 LLMT 서버만 데이터를 저장할 수 있도록 확인

    expected_key = os.getenv("AI_ARCHIVE_KEY")

    if not expected_key:

        raise HTTPException(
            status_code=503,
            detail="아카이브 인증 키가 설정되지 않았습니다."
        )

    if not secrets.compare_digest(
        x_archive_key.encode(),
        expected_key.encode()
    ):

        raise HTTPException(
            status_code=403,
            detail="접근 권한이 없습니다."
        )


    # PNG 이미지 형식 확인

    prefix = "data:image/png;base64,"

    if not data.image.startswith(prefix):

        raise HTTPException(
            status_code=400,
            detail="PNG 이미지가 필요합니다."
        )

    try:

        image_bytes = base64.b64decode(
            data.image[len(prefix):],
            validate=True
        )

    except (ValueError, binascii.Error):

        raise HTTPException(
            status_code=400,
            detail="이미지 변환에 실패했습니다."
        )

    if not image_bytes.startswith(
        b"\x89PNG\r\n\x1a\n"
    ):

        raise HTTPException(
            status_code=400,
            detail="잘못된 PNG 이미지입니다."
        )


    # 시간대가 포함된 날짜는 UTC로 통일

    captured_at = data.captured_at

    if captured_at and captured_at.tzinfo:

        captured_at = captured_at.astimezone(
            timezone.utc
        ).replace(tzinfo=None)


    # AI 전용 테이블에 저장
    # 동일한 캡처 번호의 중복 저장을 방지한다.
    # 500페이지를 초과하더라도 계속 저장한다.

    with open_cursor(commit=True) as cursor:

        cursor.execute(
            """
            INSERT INTO ai_archive (
                capture_id,
                skeleton_image,
                gpt_content,
                gemini_content,
                claude_content,
                captured_at
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
                capture_id = capture_id
            """,
            (
                data.capture_id,
                image_bytes,
                data.gpt_content,
                data.gemini_content,
                data.claude_content,
                captured_at
            )
        )

    return {
        "success": True,
        "capture_id": data.capture_id,
        "message": "AI 아카이브 저장 완료"
    }


# ==================================================
# 4. AI 아카이브 기록 목록 조회
# ==================================================
# 최신 기록부터 최대 500개만 불러온다.
# 이미지 데이터는 개별 조회에서 불러온다.
# 500개를 초과한 기존 기록은 삭제하지 않는다.

@router.get("")
def get_ai_archives():

    with open_cursor(dictionary=True) as cursor:

        cursor.execute(
            """
            SELECT
                id,
                capture_id,
                captured_at,
                created_at
            FROM ai_archive
            ORDER BY id DESC
            LIMIT %s
            """,
            (MAX_ARCHIVE_PAGES,)
        )

        records = cursor.fetchall()

    return {
        "success": True,
        "total": len(records),
        "max_pages": MAX_ARCHIVE_PAGES,
        "records": records
    }


# ==================================================
# 5. 개별 AI 아카이브 상세 조회
# ==================================================
# 선택한 기록의 스켈레톤 이미지와
# 세 인공지능의 상상 내용을 함께 불러온다.

@router.get("/{archive_id}")
def get_ai_archive(archive_id: int):

    with open_cursor(dictionary=True) as cursor:

        cursor.execute(
            """
            SELECT
                id,
                capture_id,
                skeleton_image,
                gpt_content,
                claude_content,
                gemini_content,
                captured_at,
                created_at
            FROM ai_archive
            WHERE id = %s
            """,
            (archive_id,)
        )

        record = cursor.fetchone()


    # 존재하지 않는 기록 확인

    if not record:

        raise HTTPException(
            status_code=404,
            detail="AI 기록을 찾을 수 없습니다."
        )


    # MySQL 이미지 데이터를 브라우저에서
    # 표시할 수 있는 PNG 형식으로 변환한다.

    record["image"] = (
        "data:image/png;base64,"
        + base64.b64encode(
            record.pop("skeleton_image")
        ).decode("ascii")
    )

    return {
        "success": True,
        "record": record
    }