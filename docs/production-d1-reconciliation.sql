-- Production D1 migration-history reconciliation
-- Run only after confirming the live schema matches migrations 0001-0003.
-- These statements do not insert, update, or delete employee/task/activity data.
-- D1 manages transaction boundaries; do not use explicit BEGIN/COMMIT here.
-- Run the statements in order in the production D1 SQL Console.

-- 1) Record migrations whose resulting schema and data were verified in production.
INSERT OR IGNORE INTO d1_migrations (name) VALUES
  ('0001_initial.sql'),
  ('0002_authentication.sql'),
  ('0002_task_assignees.sql'),
  ('0003_backup_runs.sql');

-- 2) Restore the two missing append-only activity protections.
CREATE TRIGGER IF NOT EXISTS task_activity_no_update
BEFORE UPDATE ON task_activity BEGIN
  SELECT RAISE(ABORT, 'Task activity is append-only');
END;

CREATE TRIGGER IF NOT EXISTS task_activity_no_delete
BEFORE DELETE ON task_activity BEGIN
  SELECT RAISE(ABORT, 'Task activity cannot be deleted');
END;

-- 3) Verify four migration-history entries.
SELECT id, name, applied_at
FROM d1_migrations
WHERE name IN (
  '0001_initial.sql',
  '0002_authentication.sql',
  '0002_task_assignees.sql',
  '0003_backup_runs.sql'
)
ORDER BY id;

-- 4) Verify all three append-only triggers.
SELECT name
FROM sqlite_master
WHERE type = 'trigger'
  AND name IN ('task_activity_no_update','task_activity_no_delete','task_assignees_no_update')
ORDER BY name;
