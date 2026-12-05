# Al Maase Operations Hub

Internal task-management and operations platform for AL MAASE.

## Architecture
- React + TypeScript + Vite frontend
- Cloudflare Workers API
- Cloudflare D1 as the primary database
- Google Sheets as a secondary scheduled backup/reporting destination

## Project status
Repository initialized. The application is being built in stages. Do not use with live company data until authentication, role-based access control, database migrations, backup workflows, and deployment configuration have been completed and tested.

## Planned modules
- Employee, department, and client management
- Task assignment, progress updates, review, and approval
- Append-only task activity history
- Role-based dashboards and reports
- Excel export/import
- Weekly and monthly Google Sheets backup
- Responsive installable PWA
