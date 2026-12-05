PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('OWNER','MD','MANAGER','EXECUTIVE')),
  department_id TEXT REFERENCES departments(id),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('CLIENT_SERVICES','SALES_MARKETING','INTERNAL_OPERATIONS','BUSINESS_GROWTH')),
  client_id TEXT REFERENCES clients(id),
  department_id TEXT NOT NULL REFERENCES departments(id),
  created_by TEXT NOT NULL REFERENCES employees(id),
  assignee_id TEXT NOT NULL REFERENCES employees(id),
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW','ASSIGNED','IN_PROGRESS','ON_HOLD','UNDER_REVIEW','REWORK_REQUIRED','COMPLETED','CANCELLED')),
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW','MEDIUM','HIGH','URGENT')),
  original_due_date TEXT,
  due_date TEXT,
  completed_at TEXT,
  approved_by TEXT REFERENCES employees(id),
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS task_activity (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id),
  actor_id TEXT NOT NULL REFERENCES employees(id),
  event_type TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tasks_department_status ON tasks(department_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee_due ON tasks(assignee_id, due_date);
CREATE INDEX IF NOT EXISTS idx_task_activity_task_date ON task_activity(task_id, created_at);

INSERT OR IGNORE INTO departments (id, name) VALUES
 ('dept-audit','Auditing'),
 ('dept-tax','Tax'),
 ('dept-sales','Sales & Marketing'),
 ('dept-solutions','Business Solutions');

-- Append-only activity log: updates and deletes are intentionally blocked.
CREATE TRIGGER IF NOT EXISTS task_activity_no_update
BEFORE UPDATE ON task_activity BEGIN
  SELECT RAISE(ABORT, 'Task activity is append-only');
END;
CREATE TRIGGER IF NOT EXISTS task_activity_no_delete
BEFORE DELETE ON task_activity BEGIN
  SELECT RAISE(ABORT, 'Task activity cannot be deleted');
END;