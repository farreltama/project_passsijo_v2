-- 00 Bangun database TANPA data demo · BIONS ERD v1.1 (awalan BNS_, 119 tabel)
-- Panduan developer D17: hanya data referensi (peran, kalender, saham, kebijakan, katalog). Tidak ada pengguna,
-- akun, order, postingan, atau data uji 04. Pengguna staf pertama dibuat sesudahnya dengan `npm run staff:create`.
-- Seperti 00-run-all.sql, file ini MENGHAPUS semua objek BNS_ lama dulu (01-ddl.sql), jadi semua data hilang.
-- Dari backend: npm run db:build -- --yes --reference (DEV) atau npm run db:build:test -- --reference (TEST).

@@01-ddl.sql
@@02a-reference.sql
@@05-laporan.sql
@@07-index.sql
@@08-trigger.sql

-- Ringkasan jumlah baris tiap tabel BNS_ (urut domain ERD)
SELECT 'BNS_APP_USERS' AS tabel, COUNT(*) AS jumlah FROM bns_app_users
UNION ALL SELECT 'BNS_AUTH_IDENTITY' AS tabel, COUNT(*) AS jumlah FROM bns_auth_identity
UNION ALL SELECT 'BNS_ROLE' AS tabel, COUNT(*) AS jumlah FROM bns_role
UNION ALL SELECT 'BNS_USER_ROLE' AS tabel, COUNT(*) AS jumlah FROM bns_user_role
UNION ALL SELECT 'BNS_DEVICE' AS tabel, COUNT(*) AS jumlah FROM bns_device
UNION ALL SELECT 'BNS_DEVICE_VERIFICATION' AS tabel, COUNT(*) AS jumlah FROM bns_device_verification
UNION ALL SELECT 'BNS_USER_PREFERENCE' AS tabel, COUNT(*) AS jumlah FROM bns_user_preference
UNION ALL SELECT 'BNS_AUTH_SESSION' AS tabel, COUNT(*) AS jumlah FROM bns_auth_session
UNION ALL SELECT 'BNS_REFRESH_TOKEN' AS tabel, COUNT(*) AS jumlah FROM bns_refresh_token
UNION ALL SELECT 'BNS_PUSH_REGISTRATION' AS tabel, COUNT(*) AS jumlah FROM bns_push_registration
UNION ALL SELECT 'BNS_CONSENT_POLICY' AS tabel, COUNT(*) AS jumlah FROM bns_consent_policy
UNION ALL SELECT 'BNS_CONSENT_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_consent_event
UNION ALL SELECT 'BNS_ACCOUNT_APPLICATION' AS tabel, COUNT(*) AS jumlah FROM bns_account_application
UNION ALL SELECT 'BNS_APPLICATION_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_application_event
UNION ALL SELECT 'BNS_RISK_ASSESSMENT' AS tabel, COUNT(*) AS jumlah FROM bns_risk_assessment
UNION ALL SELECT 'BNS_VENUE' AS tabel, COUNT(*) AS jumlah FROM bns_venue
UNION ALL SELECT 'BNS_TRADING_SESSION' AS tabel, COUNT(*) AS jumlah FROM bns_trading_session
UNION ALL SELECT 'BNS_SESSION_PHASE' AS tabel, COUNT(*) AS jumlah FROM bns_session_phase
UNION ALL SELECT 'BNS_INSTRUMENT' AS tabel, COUNT(*) AS jumlah FROM bns_instrument
UNION ALL SELECT 'BNS_INSTRUMENT_RULE' AS tabel, COUNT(*) AS jumlah FROM bns_instrument_rule
UNION ALL SELECT 'BNS_INSTRUMENT_SUSPENSION' AS tabel, COUNT(*) AS jumlah FROM bns_instrument_suspension
UNION ALL SELECT 'BNS_SECTOR' AS tabel, COUNT(*) AS jumlah FROM bns_sector
UNION ALL SELECT 'BNS_INSTRUMENT_SECTOR_ASSIGNMENT' AS tabel, COUNT(*) AS jumlah FROM bns_instrument_sector_assignment
UNION ALL SELECT 'BNS_LISTING_BOARD' AS tabel, COUNT(*) AS jumlah FROM bns_listing_board
UNION ALL SELECT 'BNS_INSTRUMENT_BOARD_ASSIGNMENT' AS tabel, COUNT(*) AS jumlah FROM bns_instrument_board_assignment
UNION ALL SELECT 'BNS_SPECIAL_NOTATION' AS tabel, COUNT(*) AS jumlah FROM bns_special_notation
UNION ALL SELECT 'BNS_INSTRUMENT_NOTATION_ASSIGNMENT' AS tabel, COUNT(*) AS jumlah FROM bns_instrument_notation_assignment
UNION ALL SELECT 'BNS_MARKET_DATASET' AS tabel, COUNT(*) AS jumlah FROM bns_market_dataset
UNION ALL SELECT 'BNS_MARKET_QUOTE' AS tabel, COUNT(*) AS jumlah FROM bns_market_quote
UNION ALL SELECT 'BNS_MARKET_DAILY_BAR' AS tabel, COUNT(*) AS jumlah FROM bns_market_daily_bar
UNION ALL SELECT 'BNS_MARKET_INDEX' AS tabel, COUNT(*) AS jumlah FROM bns_market_index
UNION ALL SELECT 'BNS_INDEX_DAILY_BAR' AS tabel, COUNT(*) AS jumlah FROM bns_index_daily_bar
UNION ALL SELECT 'BNS_INDEX_CONSTITUENT' AS tabel, COUNT(*) AS jumlah FROM bns_index_constituent
UNION ALL SELECT 'BNS_ORDER_BOOK_SNAPSHOT' AS tabel, COUNT(*) AS jumlah FROM bns_order_book_snapshot
UNION ALL SELECT 'BNS_ORDER_BOOK_LEVEL' AS tabel, COUNT(*) AS jumlah FROM bns_order_book_level
UNION ALL SELECT 'BNS_WATCHLIST' AS tabel, COUNT(*) AS jumlah FROM bns_watchlist
UNION ALL SELECT 'BNS_WATCHLIST_ITEM' AS tabel, COUNT(*) AS jumlah FROM bns_watchlist_item
UNION ALL SELECT 'BNS_COMPANY_FINANCIAL_SNAPSHOT' AS tabel, COUNT(*) AS jumlah FROM bns_company_financial_snapshot
UNION ALL SELECT 'BNS_FINANCIAL_METRIC_DEFINITION' AS tabel, COUNT(*) AS jumlah FROM bns_financial_metric_definition
UNION ALL SELECT 'BNS_FINANCIAL_METRIC_VALUE' AS tabel, COUNT(*) AS jumlah FROM bns_financial_metric_value
UNION ALL SELECT 'BNS_DIVIDEND_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_dividend_event
UNION ALL SELECT 'BNS_INVESTMENT_ACCOUNT' AS tabel, COUNT(*) AS jumlah FROM bns_investment_account
UNION ALL SELECT 'BNS_SIMULATION_POLICY' AS tabel, COUNT(*) AS jumlah FROM bns_simulation_policy
UNION ALL SELECT 'BNS_PAPER_RUN' AS tabel, COUNT(*) AS jumlah FROM bns_paper_run
UNION ALL SELECT 'BNS_PAPER_CASH_ACCOUNT' AS tabel, COUNT(*) AS jumlah FROM bns_paper_cash_account
UNION ALL SELECT 'BNS_LEDGER_ACCOUNT' AS tabel, COUNT(*) AS jumlah FROM bns_ledger_account
UNION ALL SELECT 'BNS_LEDGER_JOURNAL' AS tabel, COUNT(*) AS jumlah FROM bns_ledger_journal
UNION ALL SELECT 'BNS_LEDGER_ENTRY' AS tabel, COUNT(*) AS jumlah FROM bns_ledger_entry
UNION ALL SELECT 'BNS_PAPER_TRANSFER' AS tabel, COUNT(*) AS jumlah FROM bns_paper_transfer
UNION ALL SELECT 'BNS_POSITION' AS tabel, COUNT(*) AS jumlah FROM bns_position
UNION ALL SELECT 'BNS_PORTFOLIO_SNAPSHOT' AS tabel, COUNT(*) AS jumlah FROM bns_portfolio_snapshot
UNION ALL SELECT 'BNS_SNAPSHOT_HOLDING' AS tabel, COUNT(*) AS jumlah FROM bns_snapshot_holding
UNION ALL SELECT 'BNS_FEE_SCHEDULE' AS tabel, COUNT(*) AS jumlah FROM bns_fee_schedule
UNION ALL SELECT 'BNS_TRADE_ORDER' AS tabel, COUNT(*) AS jumlah FROM bns_trade_order
UNION ALL SELECT 'BNS_ORDER_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_order_event
UNION ALL SELECT 'BNS_EXECUTION_FILL' AS tabel, COUNT(*) AS jumlah FROM bns_execution_fill
UNION ALL SELECT 'BNS_FILL_CHARGE' AS tabel, COUNT(*) AS jumlah FROM bns_fill_charge
UNION ALL SELECT 'BNS_ORDER_RESERVATION' AS tabel, COUNT(*) AS jumlah FROM bns_order_reservation
UNION ALL SELECT 'BNS_TRADE_SETTLEMENT' AS tabel, COUNT(*) AS jumlah FROM bns_trade_settlement
UNION ALL SELECT 'BNS_GENERATED_DOCUMENT' AS tabel, COUNT(*) AS jumlah FROM bns_generated_document
UNION ALL SELECT 'BNS_DOCUMENT_GENERATION_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_document_generation_event
UNION ALL SELECT 'BNS_STORED_FILE' AS tabel, COUNT(*) AS jumlah FROM bns_stored_file
UNION ALL SELECT 'BNS_PUBLIC_PROFILE' AS tabel, COUNT(*) AS jumlah FROM bns_public_profile
UNION ALL SELECT 'BNS_COMMUNITY_POST' AS tabel, COUNT(*) AS jumlah FROM bns_community_post
UNION ALL SELECT 'BNS_POST_REVISION' AS tabel, COUNT(*) AS jumlah FROM bns_post_revision
UNION ALL SELECT 'BNS_POST_INSTRUMENT' AS tabel, COUNT(*) AS jumlah FROM bns_post_instrument
UNION ALL SELECT 'BNS_POST_ATTACHMENT' AS tabel, COUNT(*) AS jumlah FROM bns_post_attachment
UNION ALL SELECT 'BNS_POST_REACTION' AS tabel, COUNT(*) AS jumlah FROM bns_post_reaction
UNION ALL SELECT 'BNS_POST_BOOKMARK' AS tabel, COUNT(*) AS jumlah FROM bns_post_bookmark
UNION ALL SELECT 'BNS_PROFILE_RELATION' AS tabel, COUNT(*) AS jumlah FROM bns_profile_relation
UNION ALL SELECT 'BNS_COMMUNITY_TOPIC' AS tabel, COUNT(*) AS jumlah FROM bns_community_topic
UNION ALL SELECT 'BNS_TOPIC_FOLLOW' AS tabel, COUNT(*) AS jumlah FROM bns_topic_follow
UNION ALL SELECT 'BNS_POST_TOPIC' AS tabel, COUNT(*) AS jumlah FROM bns_post_topic
UNION ALL SELECT 'BNS_POST_RESEARCH_LINK' AS tabel, COUNT(*) AS jumlah FROM bns_post_research_link
UNION ALL SELECT 'BNS_CONTENT_REPORT' AS tabel, COUNT(*) AS jumlah FROM bns_content_report
UNION ALL SELECT 'BNS_AUTOMATED_CONTENT_FLAG' AS tabel, COUNT(*) AS jumlah FROM bns_automated_content_flag
UNION ALL SELECT 'BNS_MODERATION_ACTION' AS tabel, COUNT(*) AS jumlah FROM bns_moderation_action
UNION ALL SELECT 'BNS_USER_RESTRICTION_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_user_restriction_event
UNION ALL SELECT 'BNS_RESEARCH_DOCUMENT' AS tabel, COUNT(*) AS jumlah FROM bns_research_document
UNION ALL SELECT 'BNS_DOCUMENT_VERSION' AS tabel, COUNT(*) AS jumlah FROM bns_document_version
UNION ALL SELECT 'BNS_DOCUMENT_CHUNK' AS tabel, COUNT(*) AS jumlah FROM bns_document_chunk
UNION ALL SELECT 'BNS_DOCUMENT_INSTRUMENT' AS tabel, COUNT(*) AS jumlah FROM bns_document_instrument
UNION ALL SELECT 'BNS_RESEARCH_ACCESS_GRANT' AS tabel, COUNT(*) AS jumlah FROM bns_research_access_grant
UNION ALL SELECT 'BNS_RESEARCH_AUTHOR' AS tabel, COUNT(*) AS jumlah FROM bns_research_author
UNION ALL SELECT 'BNS_DOCUMENT_AUTHOR' AS tabel, COUNT(*) AS jumlah FROM bns_document_author
UNION ALL SELECT 'BNS_RESEARCH_WORKFLOW_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_research_workflow_event
UNION ALL SELECT 'BNS_TRADING_IDEA' AS tabel, COUNT(*) AS jumlah FROM bns_trading_idea
UNION ALL SELECT 'BNS_AI_CONVERSATION' AS tabel, COUNT(*) AS jumlah FROM bns_ai_conversation
UNION ALL SELECT 'BNS_AI_MESSAGE' AS tabel, COUNT(*) AS jumlah FROM bns_ai_message
UNION ALL SELECT 'BNS_AI_MODEL_RELEASE' AS tabel, COUNT(*) AS jumlah FROM bns_ai_model_release
UNION ALL SELECT 'BNS_AI_RUN' AS tabel, COUNT(*) AS jumlah FROM bns_ai_run
UNION ALL SELECT 'BNS_AI_TOOL_CALL' AS tabel, COUNT(*) AS jumlah FROM bns_ai_tool_call
UNION ALL SELECT 'BNS_AI_ANSWER_PART' AS tabel, COUNT(*) AS jumlah FROM bns_ai_answer_part
UNION ALL SELECT 'BNS_AI_CITATION' AS tabel, COUNT(*) AS jumlah FROM bns_ai_citation
UNION ALL SELECT 'BNS_AI_FEEDBACK' AS tabel, COUNT(*) AS jumlah FROM bns_ai_feedback
UNION ALL SELECT 'BNS_AI_FEEDBACK_REVIEW' AS tabel, COUNT(*) AS jumlah FROM bns_ai_feedback_review
UNION ALL SELECT 'BNS_AI_CAPABILITY' AS tabel, COUNT(*) AS jumlah FROM bns_ai_capability
UNION ALL SELECT 'BNS_AI_CAPABILITY_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_ai_capability_event
UNION ALL SELECT 'BNS_AI_EVALUATION_RUN' AS tabel, COUNT(*) AS jumlah FROM bns_ai_evaluation_run
UNION ALL SELECT 'BNS_AI_EVALUATION_RESULT' AS tabel, COUNT(*) AS jumlah FROM bns_ai_evaluation_result
UNION ALL SELECT 'BNS_NOTIFICATION_TYPE' AS tabel, COUNT(*) AS jumlah FROM bns_notification_type
UNION ALL SELECT 'BNS_NOTIFICATION_PREFERENCE' AS tabel, COUNT(*) AS jumlah FROM bns_notification_preference
UNION ALL SELECT 'BNS_NOTIFICATION' AS tabel, COUNT(*) AS jumlah FROM bns_notification
UNION ALL SELECT 'BNS_NOTIFICATION_DELIVERY' AS tabel, COUNT(*) AS jumlah FROM bns_notification_delivery
UNION ALL SELECT 'BNS_SUPPORT_CASE' AS tabel, COUNT(*) AS jumlah FROM bns_support_case
UNION ALL SELECT 'BNS_SUPPORT_MESSAGE' AS tabel, COUNT(*) AS jumlah FROM bns_support_message
UNION ALL SELECT 'BNS_AUDIT_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_audit_event
UNION ALL SELECT 'BNS_OUTBOX_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_outbox_event
UNION ALL SELECT 'BNS_API_IDEMPOTENCY' AS tabel, COUNT(*) AS jumlah FROM bns_api_idempotency
UNION ALL SELECT 'BNS_SERVICE_CONTROL_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_service_control_event
UNION ALL SELECT 'BNS_INCIDENT' AS tabel, COUNT(*) AS jumlah FROM bns_incident
UNION ALL SELECT 'BNS_INCIDENT_EVENT' AS tabel, COUNT(*) AS jumlah FROM bns_incident_event
UNION ALL SELECT 'BNS_ANALYTICS_BUCKET' AS tabel, COUNT(*) AS jumlah FROM bns_analytics_bucket
UNION ALL SELECT 'BNS_INTEGRATION_PROVIDER' AS tabel, COUNT(*) AS jumlah FROM bns_integration_provider
UNION ALL SELECT 'BNS_EXTERNAL_ACCOUNT_LINK' AS tabel, COUNT(*) AS jumlah FROM bns_external_account_link
UNION ALL SELECT 'BNS_EXTERNAL_ORDER_MAP' AS tabel, COUNT(*) AS jumlah FROM bns_external_order_map
UNION ALL SELECT 'BNS_EXTERNAL_BALANCE_SNAPSHOT' AS tabel, COUNT(*) AS jumlah FROM bns_external_balance_snapshot
UNION ALL SELECT 'BNS_INTEGRATION_INBOX' AS tabel, COUNT(*) AS jumlah FROM bns_integration_inbox
UNION ALL SELECT 'BNS_RECONCILIATION_ISSUE' AS tabel, COUNT(*) AS jumlah FROM bns_reconciliation_issue;
