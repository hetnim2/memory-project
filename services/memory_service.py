"""추억 저장과 이름 검색에 필요한 SQL 처리 로직입니다."""

from database import open_cursor
from schemas.memory import MemoryCreateRequest


# ==================================================
# 1. 메모리창 최대 페이지 및 메모 개수 설정
# ==================================================

MAX_MEMORY_PAGES = 200
MEMORIES_PER_PAGE = 8

# 200페이지 × 8개 = 최대 1,600개 조회

MAX_MEMORY_RESULTS = MAX_MEMORY_PAGES * MEMORIES_PER_PAGE


# ==================================================
# 2. 이름별 추억 조회
# ==================================================
# 같은 이름에 저장된 추억을 최신순으로 가져온다.
# 기존 데이터는 삭제하거나 변경하지 않는다.

def find_memories_by_name(target_name: str) -> list[dict]:

    with open_cursor(dictionary=True) as cursor:

        cursor.execute(
            """
            SELECT
                id,
                target_name,
                memory_content,
                created_at
            FROM memories
            WHERE target_name = %s
            ORDER BY created_at DESC, id DESC
            LIMIT %s
            """,
            (target_name, MAX_MEMORY_RESULTS),
        )

        return cursor.fetchall()


# ==================================================
# 3. 익명 추억 저장
# ==================================================
# 기존 추억 저장 기능을 그대로 유지한다.

def create_memory(data: MemoryCreateRequest) -> int:

    with open_cursor(commit=True) as cursor:

        cursor.execute(
            """
            INSERT INTO memories (
                target_name,
                memory_content
            )
            VALUES (%s, %s)
            """,
            (data.target_name, data.memory_content),
        )

        return cursor.lastrowid