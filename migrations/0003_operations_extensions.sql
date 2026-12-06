PRAGMA foreign_keys = ON;

-- Notifications-only extension. Calendar data is read from the existing tasks table.
-- This migration adds no changes to existing task, employee or activity records.
CREATE TABLE IF NOT EXISTS app_notifications (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL REFERENCES employees(id),
  task_id TEXT REFERENCES tasks(id),
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_notifications_employee_date
ON app_notifications(employee_id,created_at DESC);
