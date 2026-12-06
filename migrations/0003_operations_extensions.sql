PRAGMA foreign_keys = ON;

-- Additive operations extensions. Existing task and activity rows are untouched.
CREATE TABLE IF NOT EXISTS task_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  department_id TEXT NOT NULL REFERENCES departments(id),
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  checklist_json TEXT NOT NULL DEFAULT '[]',
  created_by TEXT NOT NULL REFERENCES employees(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_task_templates_department ON task_templates(department_id);

CREATE TABLE IF NOT EXISTS recurring_task_rules (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  department_id TEXT NOT NULL REFERENCES departments(id),
  assignee_id TEXT NOT NULL REFERENCES employees(id),
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  frequency TEXT NOT NULL CHECK (frequency IN ('DAILY','WEEKLY','MONTHLY')),
  next_run_on TEXT NOT NULL,
  due_offset_days INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_by TEXT NOT NULL REFERENCES employees(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_recurring_rules_due ON recurring_task_rules(is_active,next_run_on);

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
CREATE INDEX IF NOT EXISTS idx_notifications_employee_date ON app_notifications(employee_id,created_at DESC);

CREATE TABLE IF NOT EXISTS sales_leads (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  service_interest TEXT,
  source TEXT,
  stage TEXT NOT NULL DEFAULT 'NEW' CHECK (stage IN ('NEW','CONTACTED','PROPOSAL','NEGOTIATION','WON','LOST')),
  owner_id TEXT NOT NULL REFERENCES employees(id),
  next_follow_up TEXT,
  estimated_value REAL,
  notes TEXT,
  created_by TEXT NOT NULL REFERENCES employees(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_sales_leads_owner_stage ON sales_leads(owner_id,stage,next_follow_up);

CREATE TABLE IF NOT EXISTS sales_activities (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL REFERENCES sales_leads(id),
  actor_id TEXT NOT NULL REFERENCES employees(id),
  activity_type TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_sales_activities_lead_date ON sales_activities(lead_id,created_at DESC);
