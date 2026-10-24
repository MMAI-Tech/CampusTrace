# CampusTrace — Campus Lost & Found Management System

A web-based lost and found system for a university campus, built as a
Software Engineering semester project using **only HTML5, CSS3, and
vanilla JavaScript**. Data is stored in the browser's `localStorage`.

> This is a front-end demonstration. There is no backend or database
> server, and the login/role checks are for demonstration only — they are
> **not real security**.

## How to run

1. Unzip the project folder.
2. Open `index.html` in any modern browser (Chrome, Firefox, or Edge).

No installation, build step, npm, or internet connection is required.

## Demo accounts

| Role          | Email                | Password     |
|---------------|----------------------|--------------|
| Student       | student@campus.edu   | student123   |
| Finder        | finder@campus.edu    | finder123    |
| Administrator | admin@campus.edu     | admin123     |
| Student (2nd) | sara@campus.edu      | student123   |

A **Reset demo data** button on the login page (two clicks to confirm)
restores the original sample data at any time.

## The three roles

- **Student** — reports lost items, browses/searches approved listings,
  claims found items, tracks their claims and reports.
- **Finder** — reports found items (with an image preview), tracks their
  reports and any claims on them.
- **Administrator** — reviews and approves/rejects reports and claims,
  updates item statuses, and manages users.

## Project structure

```
CampusTrace/
├── index.html, login.html, register.html        (public pages)
├── student-dashboard.html, report-lost.html,
│   browse-items.html, my-reported.html, my-claims.html   (student)
├── finder-dashboard.html, report-found.html, my-reports.html  (finder)
├── admin-dashboard.html, manage-reports.html,
│   manage-claims.html, manage-users.html         (admin)
├── css/   style.css · forms.css · dashboard.css
├── js/    sample-data.js · storage.js · auth.js · app.js
│           student.js · finder.js · admin.js
└── assets/images/
```

## Documentation

A detailed project document (in Roman Urdu) is included:
**`CampusTrace-Documentation-RomanUrdu.docx`** — covering the overview,
requirements, use cases, workflow, status transitions, data model,
testing, and limitations.

## Data model (summary)

Three entities linked by unique IDs:

- **User** — `id, name, email, password, role, active, createdAt`
- **Item** — `id, name, category, description, location, date, reportType,
  reportedBy, imageName, moderationStatus, itemStatus, createdAt`
- **Claim** — `id, itemId, studentId, description, status, createdAt`

## Known limitations

- Client-side only; `localStorage` is per-browser and not shared between devices.
- Passwords are stored in plain text (demo only).
- Images are previewed but not stored (only the filename is kept).
