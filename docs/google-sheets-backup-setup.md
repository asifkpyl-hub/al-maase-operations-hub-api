# Google Sheets backup setup

The application stores live records in Cloudflare D1. Google Sheets is a secondary reporting/backup destination only.

## 1. Apply the backup-log migration

In Cloudflare Dashboard, open **Storage & Databases → D1 SQL Database → al-maase-operations-hub → Console** and execute the complete contents of `migrations/0003_backup_runs.sql`.

Verify:

```sql
SELECT name FROM sqlite_master
WHERE type='table' AND name='backup_runs';
```

## 2. Create the Google spreadsheet and tabs

Create one Google spreadsheet for Al Maase Operations Hub. Create these four tabs (tab names must match exactly):

- `AlMaase_Weekly_Tasks`
- `AlMaase_Weekly_Activity`
- `AlMaase_Monthly_Tasks`
- `AlMaase_Monthly_Activity`

The Worker automatically creates the correct header row the first time it writes to an empty tab. You may also add these headers manually if you prefer.

**Both Tasks tabs**

`Record ID | Task title | Department | Assignees | Category | Status | Priority | Created at | Original deadline | Current deadline | Completed at`

**Both Activity tabs**

`Activity ID | Task ID | Actor | Event type | Previous value | New value | Reason | Created at`

The first column is a stable record ID used to avoid appending the same task/activity ID twice during retries.

## 3. Create and share a Google service account

1. In Google Cloud Console, create or select a project.
2. Enable the **Google Sheets API**.
3. Create a service account and a JSON key.
4. Copy the service account email (the `client_email` field).
5. Share the spreadsheet with that email as an **Editor**.

Treat the JSON key as a password. Do not commit it to GitHub or paste it into chat.

## 4. Add Cloudflare Worker variables

Open **Workers & Pages → al-maase-operations-hub-api → Settings → Variables and Secrets**.

Add:

- Secret: `GOOGLE_SERVICE_ACCOUNT_JSON` — paste the complete service-account JSON file contents.
- Variable: `GOOGLE_SHEETS_SPREADSHEET_ID` — the spreadsheet ID from its URL.

Save and deploy the Worker so the new binding is available.

## 5. Scheduled schedule

The repository's Wrangler configuration already contains:

- Weekly: Monday at 03:00 UTC.
- Monthly: first day of the month at 04:00 UTC.

Weekly runs export records created during the previous seven-day period. Monthly runs export records created during the previous calendar month. Task and activity rows are appended to separate tabs. The task/activity IDs are checked against the sheet before appending.

## 6. Verify from the application

Sign in as Owner and open **Data backups**.

- The page shows whether the integration credentials are configured.
- Run a weekly or monthly backup manually to test the connection.
- Review the run history and any error details.
- Failed periods can be retried from the same page.

A successful backup log means the Sheets API accepted the append operation. Keep independent D1 backups as well; Google Sheets is not a replacement for a database backup.

## Notes

- Do not rename the four tabs unless the Worker code is updated too.
- The service account needs Editor access to the spreadsheet.
- If Google returns a permission or missing-tab error, correct the spreadsheet sharing/tab names and retry.
- Existing D1 tasks and activity records are not deleted or changed by backup runs.
