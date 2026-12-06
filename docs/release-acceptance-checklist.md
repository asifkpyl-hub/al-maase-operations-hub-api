# Al Maase Operations Hub release acceptance checklist

Run these checks after Cloudflare has deployed the latest `main` commit and after the required D1 migration has been applied.

## Roles and data visibility

- [ ] Owner can see company-wide tasks, employee performance, department performance, reports, and backup administration.
- [ ] MD can see company-wide task and performance data and generate company reports.
- [ ] Manager sees only their department's tasks and team performance.
- [ ] Executive sees only tasks assigned to them and their own scoped performance/report data.
- [ ] Non-Owner users cannot open backup administration or invoke backup endpoints.

## Task lifecycle

- [ ] Create a task and assign one or more active employees in the selected department.
- [ ] Assigned employee starts work and adds progress remarks.
- [ ] Assigned employee submits work for review.
- [ ] Manager approves the task; only then does it count as completed.
- [ ] Manager requests rework with a reason and the task returns to the rework state.
- [ ] Deadline change stores the previous and new deadline in the activity history.
- [ ] Cancelled tasks remain in the database and history.

## Performance

- [ ] Overview counts match the task register for the user's access scope.
- [ ] Department totals and employee totals reflect multi-assignee tasks.
- [ ] Overdue counts exclude completed and cancelled tasks.
- [ ] On-time rate uses completed tasks that had a deadline.
- [ ] Average completion days is based on creation to manager-approved completion.

## Reports

- [ ] Generate reports with date range, department, employee, status, and overdue filters.
- [ ] Download task CSV and open it in Excel.
- [ ] Download activity CSV and verify task IDs and activity IDs are present.
- [ ] Use Print / Save PDF and confirm the report table is readable.

## Google Sheets backups

- [ ] Apply `migrations/0003_backup_runs.sql` to production D1.
- [ ] Configure the Google service-account JSON secret and spreadsheet ID in Cloudflare.
- [ ] Create and share the four exact tab names documented in `google-sheets-backup-setup.md`.
- [ ] Run a manual weekly backup and confirm a SUCCESS record.
- [ ] Run the same period again and confirm no duplicate task/activity IDs are appended.
- [ ] Confirm a failed run displays an error and can be retried.
- [ ] Confirm scheduled Monday and first-of-month runs appear in backup history.

## Deployment and data safety

- [ ] GitHub Actions build verification passes.
- [ ] Cloudflare deployment is Healthy.
- [ ] Existing employee and task records remain present after migration.
- [ ] A separate D1 backup/restore procedure is configured; Google Sheets is not the database backup.
