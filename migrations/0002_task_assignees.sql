PRAGMA foreign_keys = ON;

-- Multi-assignee support. Existing single assignees are copied without changing task records.
CREATE TABLE IF NOT EXISTS task_assignees (
  task_id TEXT NOT NULL REFERENCES tasks(id),
  employee_id TEXT NOT NULL REFERENCES employees(id),
  assigned_by TEXT NOT NULL REFERENCES employees(id),
  assigned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (task_id, employee_id)
);

INSERT OR IGNORE INTO task_assignees (task_id, employee_id, assigned_by)
SELECT id, assignee_id, created_by FROM tasks WHERE assignee_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_task_assignees_employee ON task_assignees(employee_id, task_id);

CREATE TRIGGER IF NOT EXISTS task_assignees_no_update
BEFORE UPDATE ON task_assignees BEGIN
  SELECT RAISE(ABORT, 'Task assignments must be changed through the task workflow');
END;
