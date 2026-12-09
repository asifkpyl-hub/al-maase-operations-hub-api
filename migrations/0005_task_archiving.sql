PRAGMA foreign_keys = ON;

-- Soft archive keeps task and append-only activity history intact.
ALTER TABLE tasks ADD COLUMN archived_at TEXT;
ALTER TABLE tasks ADD COLUMN archived_by TEXT REFERENCES employees(id);
CREATE INDEX IF NOT EXISTS idx_tasks_archived_status ON tasks(archived_at,status);
