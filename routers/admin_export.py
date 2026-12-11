"""관리자 비밀번호를 이용한 전체 Excel 다운로드 기능입니다."""

import os
import secrets
from io import BytesIO

from dotenv import dotenv_values
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

from config import BASE_DIR
from database import open_cursor

router = APIRouter(
    prefix="/api/admin",
    tags=["관리자"]
)


# ==================================================
# 1. 관리자 비밀번호 확인
# ==================================================

class ExportRequest(BaseModel):
    password: str


def verify_admin(password):

    env = dotenv_values(BASE_DIR / ".env")

    expected = os.environ.get(
        "ADMIN_EXPORT_PASSWORD",
        env.get("ADMIN_EXPORT_PASSWORD") or ""
    )

    if not expected:
        raise HTTPException(
            status_code=503,
            detail="관리자 비밀번호가 설정되지 않았습니다."
        )

    if not secrets.compare_digest(
        password.encode("utf-8"),
        expected.encode("utf-8")
    ):
        raise HTTPException(
            status_code=403,
            detail="관리자 비밀번호가 맞지 않습니다."
        )


# ==================================================
# 2. Excel 디자인 설정
# ==================================================

def prepare_sheet(sheet, headers, widths):

    sheet.append(headers)
    sheet.freeze_panes = "A2"

    for cell in sheet[1]:

        cell.font = Font(
            bold=True,
            color="FFFFFF"
        )

        cell.fill = PatternFill(
            "solid",
            fgColor="80664B"
        )

        cell.alignment = Alignment(
            horizontal="center",
            vertical="center"
        )

    sheet.row_dimensions[1].height = 28

    for column, width in widths.items():
        sheet.column_dimensions[column].width = width


def append_record(sheet, values):

    sheet.append(values)

    for cell in sheet[sheet.max_row]:

        # 추억 내용이 Excel 수식으로 실행되지 않도록 한다.
        if isinstance(cell.value, str):
            cell.data_type = "s"

        cell.alignment = Alignment(
            vertical="top",
            wrap_text=True
        )


# ==================================================
# 3. 관리자 비밀번호 확인 후 Excel 생성
# ==================================================

@router.post("/export")
def export_all(data: ExportRequest):

    verify_admin(data.password)

    workbook = Workbook()

    memory_sheet = workbook.active
    memory_sheet.title = "한장의 추억"

    prepare_sheet(
        memory_sheet,
        ["번호", "받는 사람", "추억 내용", "작성 시간"],
        {"A": 12, "B": 22, "C": 85, "D": 25}
    )

    # 일반 추억 전체 조회

    with open_cursor(dictionary=True) as cursor:

        cursor.execute("""
            SELECT id, target_name,
                   memory_content, created_at
            FROM memories
            ORDER BY target_name, id
        """)

        for row in cursor.fetchall():

            append_record(
                memory_sheet,
                [
                    row["id"],
                    row["target_name"],
                    row["memory_content"],
                    str(row["created_at"])
                ]
            )

    memory_sheet.auto_filter.ref = memory_sheet.dimensions


    # ==================================================
    # 4. AI 아카이브 전체 조회
    # ==================================================

    ai_sheet = workbook.create_sheet("AI 아카이브")

    prepare_sheet(
        ai_sheet,
        [
            "번호",
            "캡처 ID",
            "ChatGPT",
            "Claude",
            "Gemini",
            "촬영 시간",
            "저장 시간"
        ],
        {
            "A": 12,
            "B": 38,
            "C": 75,
            "D": 75,
            "E": 75,
            "F": 25,
            "G": 25
        }
    )

    with open_cursor(dictionary=True) as cursor:

        cursor.execute("""
            SELECT id, capture_id,
                   gpt_content, claude_content,
                   gemini_content,
                   captured_at, created_at
            FROM ai_archive
            ORDER BY id
        """)

        for row in cursor.fetchall():

            append_record(
                ai_sheet,
                [
                    row["id"],
                    row["capture_id"],
                    row["gpt_content"],
                    row["claude_content"],
                    row["gemini_content"],
                    str(row["captured_at"]),
                    str(row["created_at"])
                ]
            )

    ai_sheet.auto_filter.ref = ai_sheet.dimensions


    # ==================================================
    # 5. 기록 통계
    # ==================================================

    summary = workbook.create_sheet("기록 통계")

    prepare_sheet(
        summary,
        ["구분", "저장된 기록 수"],
        {"A": 30, "B": 22}
    )

    summary.append([
        "일반 추억",
        memory_sheet.max_row - 1
    ])

    summary.append([
        "AI 아카이브",
        ai_sheet.max_row - 1
    ])


    # ==================================================
    # 6. Excel 파일 다운로드
    # ==================================================

    output = BytesIO()

    workbook.save(output)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type=(
            "application/vnd.openxmlformats-"
            "officedocument.spreadsheetml.sheet"
        ),
        headers={
            "Content-Disposition":
                'attachment; filename="A_MEMORY_BACKUP.xlsx"',
            "Cache-Control": "no-store"
        }
    )