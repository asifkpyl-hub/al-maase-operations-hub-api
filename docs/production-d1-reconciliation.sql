-- Production D1 migration-history reconciliation
-- PURPOSE: Record the four already-present migrations and restore two missing append-only task_activity triggers.
-- Run ONLY after confirming the live schema matches migrations 0001-0003.
-- Do NOT run the original migrations against production before this script.
-- This script does not insert, update, or delete employee/task/activity data.
-- Run in the production D1 SQL Console as one transaction.
-- After success, Wrangler should report only 0004_notifications.sql as pending.

BEGIN TRANSACTION;

INSERT OR IGNORE INTO d1_migrations (name) VALUES
  ('0001_initial.sql'),
  ('0002_authentication.sql'),
  ('0002_task_assignees.sql'),
  ('0003_backup_runs.sql');

CREATE TRIGGER IF NOT EXISTS task_activity_no_update
BEFORE UPDATE ON task_activity BEGIN
  SELECT RAISE(ABORT, 'Task activity is append-only');
END;

CREATE TRIGGER IF NOT EXISTS task_activity_no_delete
BEFORE DELETE ON task_activity BEGIN
  SELECT RAISE(ABORT, 'Task activity cannot be deleted');
END;

COMMIT;

SELECT id, name, applied_at
FROM d1_migrations
WHERE name IN (
  '0001_initial.sql',
  '0002_authentication.sql',
  '0002_task_assignees.sql',
  '0003_backup_runs.sql'
)
ORDER BY id;

SELECT name
FROM sqlite_master
WHERE type = 'trigger'
  AND name IN ('task_activity_no_update','task_activity_no_delete','task_assignees_no_update')
ORDER BY name;
