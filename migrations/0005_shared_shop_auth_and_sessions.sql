-- RAAKKY CHICKEN - SHARED SHOP LOGIN & MULTI-DEVICE SESSIONS
-- Migration: 0005_shared_shop_auth_and_sessions.sql
-- Supports simultaneous multi-device sessions (4+ devices) under a single shared shop account.

-- 1. Consolidate to ONE shared active shop account (no separate multi-role passwords)
UPDATE staff_users
SET is_active = 0,
    phone = CASE
      WHEN phone = '+919843599030' THEN '+919843599030-legacy'
      ELSE phone
    END,
    updated_at = CURRENT_TIMESTAMP
WHERE id IN ('stf_owner', 'stf_manager', 'stf_cutting')
  AND username != 'raakky';

INSERT OR IGNORE INTO staff_users (
  id, username, phone, full_name, password_hash, salt, role, is_active
) VALUES (
  'stf_shop_shared',
  'raakky',
  '+919843599030',
  'Raakky Shop Counter',
  '3a2f5abf0458e844b7b130f5d60073c8e6e50ff24d8e69a70e9616ffdd6ce16d',
  'rk_salt_2026_shared',
  'OWNER',
  1
);

-- 2. Active multi-device sessions registry (allows >= 4 simultaneous devices without mutual logout)
CREATE TABLE IF NOT EXISTS staff_sessions (
  id TEXT PRIMARY KEY,
  staff_id TEXT NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  device_label TEXT DEFAULT 'Shop Device',
  user_agent TEXT,
  is_active BOOLEAN DEFAULT 1,
  last_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_staff_sessions_lookup
  ON staff_sessions(staff_id, is_active, expires_at DESC);
