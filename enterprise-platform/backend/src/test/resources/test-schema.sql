-- Haizhou Tourism Complaint Platform Core Schema (Schema Owner: haizhou-admin-service)
-- Compatible with MySQL 8.0+ and H2 (MODE=MySQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE t_complaint_case (
    id                          BIGINT         PRIMARY KEY,
    case_no                     VARCHAR(32)    NOT NULL,
    title                       VARCHAR(160)   NOT NULL,
    category                    VARCHAR(32)    NOT NULL,
    status                      VARCHAR(16)    NOT NULL,
    district                    VARCHAR(16)    NOT NULL,
    department_name             VARCHAR(64)    NOT NULL,
    department_reason           VARCHAR(300)   NOT NULL DEFAULT '',
    department_phone            VARCHAR(32)    NOT NULL,
    respondent_name             VARCHAR(128)   NOT NULL,
    respondent_type             VARCHAR(32)    NOT NULL DEFAULT '涉旅经营企业',
    respondent_address          VARCHAR(255)   NOT NULL DEFAULT '',
    incident_date               DATE           NOT NULL,
    claim_amount                DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    summary                     VARCHAR(300)   NOT NULL,
    description                 TEXT           NOT NULL,
    demands                     VARCHAR(500)   NOT NULL DEFAULT '',
    complainant_name            VARCHAR(64)    NOT NULL,
    complainant_phone_enc       VARCHAR(255)   NOT NULL,
    complainant_phone_masked    VARCHAR(24)    NOT NULL,
    complainant_phone_hash      VARCHAR(64)    NOT NULL,
    assignee_name               VARCHAR(64)    NOT NULL DEFAULT '',
    urgency                     VARCHAR(16)    NOT NULL DEFAULT 'normal',
    time_text                   VARCHAR(32)    NOT NULL DEFAULT '剩余 2 工作日',
    remaining_hours             INT            NOT NULL DEFAULT 48,
    deadline_due_at             DATETIME       NOT NULL,
    clock_paused                TINYINT(1)     NOT NULL DEFAULT 0,
    clock_paused_at             DATETIME       NULL,
    clock_pause_reason          VARCHAR(255)   NULL,
    paused_total_seconds        BIGINT         NOT NULL DEFAULT 0,
    enterprise_token            VARCHAR(96)    NOT NULL,
    enterprise_responded        TINYINT(1)     NOT NULL DEFAULT 0,
    enterprise_response_summary VARCHAR(500)   NULL,
    investigation_note          VARCHAR(500)   NULL,
    transfer_note               VARCHAR(500)   NULL,
    ai_ext_json                 TEXT           NULL,
    version                     INT            NOT NULL DEFAULT 0,
    deleted                     TINYINT(1)     NOT NULL DEFAULT 0,
    created_at                  DATETIME       NOT NULL,
    updated_at                  DATETIME       NOT NULL,
    CONSTRAINT uk_case_no UNIQUE (case_no),
    CONSTRAINT uk_enterprise_token UNIQUE (enterprise_token)
);

CREATE INDEX idx_case_status_urgency ON t_complaint_case (status, urgency, remaining_hours);
CREATE INDEX idx_case_district_status ON t_complaint_case (district, status);
CREATE INDEX idx_case_phone_hash ON t_complaint_case (complainant_phone_hash);

CREATE TABLE t_complaint_draft (
    id                       BIGINT       PRIMARY KEY,
    client_key               VARCHAR(128) NOT NULL,
    step                     INT          NOT NULL DEFAULT 1,
    narrative                TEXT         NULL,
    title                    VARCHAR(160) NULL,
    category                 VARCHAR(32)  NULL,
    district                 VARCHAR(16)  NULL,
    respondent_name          VARCHAR(128) NULL,
    incident_date            VARCHAR(32)  NULL,
    claim_amount             VARCHAR(32)  NULL,
    demands                  VARCHAR(500) NULL,
    complainant_name         VARCHAR(64)  NULL,
    complainant_phone_enc    VARCHAR(255) NULL,
    complainant_phone_masked VARCHAR(24)  NULL,
    evidences_json           TEXT         NULL,
    consent_checked          TINYINT(1)   NOT NULL DEFAULT 0,
    extracted_fields_json    TEXT         NULL,
    deleted                  TINYINT(1)   NOT NULL DEFAULT 0,
    created_at               DATETIME     NOT NULL,
    updated_at               DATETIME     NOT NULL,
    CONSTRAINT uk_draft_client_key UNIQUE (client_key)
);

CREATE TABLE t_case_evidence (
    id                BIGINT       PRIMARY KEY,
    evidence_uid      VARCHAR(64)  NOT NULL,
    case_id           BIGINT       NOT NULL,
    source_side       VARCHAR(16)  NOT NULL,
    title             VARCHAR(160) NOT NULL,
    kind              VARCHAR(32)  NOT NULL,
    type_label        VARCHAR(32)  NOT NULL,
    summary           VARCHAR(300) NOT NULL DEFAULT '',
    file_name         VARCHAR(255) NULL,
    storage_key       VARCHAR(255) NULL,
    mime_type         VARCHAR(128) NULL,
    size_bytes        BIGINT       NOT NULL DEFAULT 0,
    size_label        VARCHAR(32)  NOT NULL DEFAULT '0 KB',
    preview_meta_json TEXT         NULL,
    captured_at       VARCHAR(32)  NOT NULL,
    deleted           TINYINT(1)   NOT NULL DEFAULT 0,
    created_at        DATETIME     NOT NULL,
    updated_at        DATETIME     NOT NULL
);

CREATE INDEX idx_evidence_case_side ON t_case_evidence (case_id, source_side);

CREATE TABLE t_case_timeline (
    id           BIGINT       PRIMARY KEY,
    timeline_uid VARCHAR(64)  NOT NULL,
    case_id      BIGINT       NOT NULL,
    event_time   DATETIME     NOT NULL,
    actor        VARCHAR(64)  NOT NULL,
    actor_role   VARCHAR(32)  NOT NULL,
    actor_type   VARCHAR(16)  NOT NULL,
    action       VARCHAR(128) NOT NULL,
    detail       TEXT         NOT NULL,
    visibility   VARCHAR(16)  NOT NULL DEFAULT 'PUBLIC',
    is_system    TINYINT(1)   NOT NULL DEFAULT 0,
    deleted      TINYINT(1)   NOT NULL DEFAULT 0,
    created_at   DATETIME     NOT NULL,
    updated_at   DATETIME     NOT NULL
);

CREATE INDEX idx_timeline_case_time ON t_case_timeline (case_id, event_time);
CREATE INDEX idx_timeline_visibility ON t_case_timeline (case_id, visibility);

CREATE TABLE t_enterprise_response (
    id                 BIGINT         PRIMARY KEY,
    case_id            BIGINT         NOT NULL,
    receipt_no         VARCHAR(64)    NOT NULL,
    responder_unit     VARCHAR(128)   NOT NULL,
    statement          TEXT           NOT NULL,
    settlement_plan    VARCHAR(24)    NOT NULL,
    proposed_amount    DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    attachments_json   TEXT           NULL,
    confirmed_truthful TINYINT(1)     NOT NULL DEFAULT 1,
    submitted_at       DATETIME       NOT NULL,
    version            INT            NOT NULL DEFAULT 0,
    deleted            TINYINT(1)     NOT NULL DEFAULT 0,
    created_at         DATETIME       NOT NULL,
    updated_at         DATETIME       NOT NULL,
    CONSTRAINT uk_ent_resp_case UNIQUE (case_id),
    CONSTRAINT uk_ent_resp_receipt UNIQUE (receipt_no)
);

CREATE TABLE t_mediation_agreement (
    id                    BIGINT         PRIMARY KEY,
    case_id               BIGINT         NOT NULL,
    doc_no                VARCHAR(64)    NOT NULL,
    complainant_name      VARCHAR(64)    NOT NULL,
    respondent_name       VARCHAR(128)   NOT NULL,
    dispute_summary       VARCHAR(500)   NOT NULL,
    terms_json            TEXT           NOT NULL,
    refund_amount         DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    signed_status         VARCHAR(16)    NOT NULL DEFAULT '待签章',
    tourist_signed        TINYINT(1)     NOT NULL DEFAULT 0,
    tourist_signed_at     DATETIME       NULL,
    signature_storage_key VARCHAR(255)   NULL,
    signature_data_url    TEXT           NULL,
    version               INT            NOT NULL DEFAULT 0,
    deleted               TINYINT(1)     NOT NULL DEFAULT 0,
    created_at            DATETIME       NOT NULL,
    updated_at            DATETIME       NOT NULL,
    CONSTRAINT uk_mediation_case UNIQUE (case_id),
    CONSTRAINT uk_mediation_doc UNIQUE (doc_no)
);

CREATE TABLE t_case_evaluation (
    id                  BIGINT       PRIMARY KEY,
    case_id             BIGINT       NOT NULL,
    speed_rating        INT          NOT NULL DEFAULT 0,
    attitude_rating     INT          NOT NULL DEFAULT 0,
    result_rating       INT          NOT NULL DEFAULT 0,
    comment             VARCHAR(500) NOT NULL DEFAULT '',
    submitted           TINYINT(1)   NOT NULL DEFAULT 0,
    submitted_at        DATETIME     NULL,
    review_requested    TINYINT(1)   NOT NULL DEFAULT 0,
    review_reason       VARCHAR(500) NULL,
    review_requested_at DATETIME     NULL,
    version             INT          NOT NULL DEFAULT 0,
    deleted             TINYINT(1)   NOT NULL DEFAULT 0,
    created_at          DATETIME     NOT NULL,
    updated_at          DATETIME     NOT NULL,
    CONSTRAINT uk_eval_case UNIQUE (case_id)
);

CREATE TABLE t_audit_log (
    id            BIGINT       PRIMARY KEY,
    case_id       BIGINT       NULL,
    case_no       VARCHAR(32)  NULL,
    operator_name VARCHAR(64)  NOT NULL,
    operator_role VARCHAR(32)  NOT NULL,
    action_type   VARCHAR(64)  NOT NULL,
    target_type   VARCHAR(32)  NOT NULL,
    target_id     VARCHAR(64)  NOT NULL,
    detail        VARCHAR(500) NOT NULL,
    client_ip     VARCHAR(64)  NOT NULL,
    trace_id      VARCHAR(64)  NOT NULL,
    deleted       TINYINT(1)   NOT NULL DEFAULT 0,
    created_at    DATETIME     NOT NULL,
    updated_at    DATETIME     NOT NULL
);

CREATE INDEX idx_audit_case_time ON t_audit_log (case_id, created_at);
CREATE INDEX idx_audit_action_time ON t_audit_log (action_type, created_at);

CREATE TABLE t_sys_holiday (
    id           BIGINT      PRIMARY KEY,
    holiday_date DATE        NOT NULL,
    day_type     VARCHAR(16) NOT NULL,
    remark       VARCHAR(64) NOT NULL DEFAULT '',
    deleted      TINYINT(1)  NOT NULL DEFAULT 0,
    created_at   DATETIME    NOT NULL,
    updated_at   DATETIME    NOT NULL,
    CONSTRAINT uk_holiday_date UNIQUE (holiday_date)
);
