CREATE TABLE IF NOT EXISTS genidoc_cards (
  card_uid TEXT PRIMARY KEY,
  genidoc_enfant_id INTEGER NOT NULL,
  issued_by_user_id INTEGER NULL,
  card_label TEXT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  expires_at TEXT NOT NULL,
  last_scanned_at TEXT NULL,
  revoked_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_genidoc_cards_patient_status
  ON genidoc_cards (genidoc_enfant_id, status);

CREATE TABLE IF NOT EXISTS genidoc_card_audit_logs (
  audit_id TEXT PRIMARY KEY,
  card_uid TEXT NULL,
  genidoc_enfant_id INTEGER NULL,
  viewer_user_id INTEGER NULL,
  viewer_role TEXT NULL,
  access_level TEXT NOT NULL,
  scan_context TEXT NULL,
  event_name TEXT NOT NULL,
  outcome TEXT NOT NULL DEFAULT 'SUCCESS',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_genidoc_card_audit_patient_created
  ON genidoc_card_audit_logs (genidoc_enfant_id, created_at);
