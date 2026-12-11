-- LLMT 프로젝트의 AI 상상 결과를 저장하는 전용 테이블
-- 기존 회원 및 롤링페이퍼 테이블에는 영향을 주지 않습니다.

CREATE TABLE IF NOT EXISTS ai_archive (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT
        COMMENT 'AI 기록 번호',

    capture_id VARCHAR(64) NOT NULL
        COMMENT '모션 캡처 고유 번호',

    skeleton_image MEDIUMBLOB NOT NULL
        COMMENT '스켈레톤 PNG 이미지',

    gpt_content TEXT
        COMMENT 'ChatGPT의 상상',

    gemini_content TEXT
        COMMENT 'Gemini의 상상',

    claude_content TEXT
        COMMENT 'Claude의 상상',

    captured_at DATETIME(3) NULL
        COMMENT '모션 캡처 시간',

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        COMMENT '저장 시간',

    PRIMARY KEY (id),
    UNIQUE KEY uq_ai_capture_id (capture_id)

) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;