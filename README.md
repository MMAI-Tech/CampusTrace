# CampusTrace — Campus Lost & Found Management System

CampusTrace is a campus lost-and-found application built with HTML, CSS,
and vanilla JavaScript. It supports separate Student, Finder, and
Administrator workflows. Data is saved in the current browser's
`localStorage`.

> This is a front-end semester project, not a production service. Accounts,
> passwords, and role checks are stored and evaluated in the browser. Do not
> use real passwords or sensitive personal information.

## Run locally

Open `index.html` in a modern browser. No build step or external service is
required. Data is isolated to that browser and device.

## First use

1. Register a Student or Finder account.
2. Log in using the credentials just registered.
3. To enable the single Administrator account, create a local-only
   `js/admin-config.local.js` file (it is ignored by Git) containing:

   ```js
   const CAMPUS_ADMIN_CREDENTIALS = {
     email: "your-local-admin-email",
     password: "replace-with-your-local-admin-password"
   };
   ```

   Set your chosen local credentials in that file. The account is initialized
   on the first successful admin login; Admin is not a public registration
   role.

Registration does not automatically sign the new account in. Use **Clear
local data** on the login page only when you intentionally want to erase all
accounts, reports, claims, and the current session from this browser.

The local admin config is not included in repository copies. The browser-only
login is for the semester-project demo and is not production authentication.

## Roles and workflows

- **Student:** submit lost-item reports, browse approved found items, submit
  identifying details for a claim, and track personal reports and claims.
- **Finder:** submit found-item reports with an optional photo, and track
  report moderation and claim status. Finders can edit or delete their own
  reports while no claim is pending or completed; edited reports go back for
  administrator review.
- **Administrator:** approve or reject reports and claims, mark approved
  claims' items returned, and disable or reactivate Student and Finder
  accounts.

New reports require administrator review. Public browsing only includes
approved found-item reports. A found item becomes unavailable while a claim
is pending, then moves through claimed and returned states if approved.
Registration names accept letters and spaces only. Lost/found report dates
must be valid and cannot be in the future. Item categories include Books and
Personal Items alongside the other shared categories used by reports and
browse filters.

## Project structure

```text
CampusTrace/
├── index.html, login.html, register.html
├── student-dashboard.html, report-lost.html, browse-items.html
├── my-reported.html, my-claims.html
├── finder-dashboard.html, report-found.html, my-reports.html
├── admin-dashboard.html, manage-reports.html
├── manage-claims.html, manage-users.html
├── css/
├── assets/images/   CampusTrace mark and original campus cover illustration
└── js/
```

## Data and limitations

- All application records are stored in browser `localStorage`; they are not
  shared across devices and can be cleared by browser settings.
- Passwords are plain text in browser storage. A production deployment needs
  a backend, secure password hashing, server-side authorization, and a shared
  database.
- Optional found-item photos are resized in the browser and stored with the
  report as JPEG data. Storage capacity depends on the browser. Older
  starter demo accounts, reports, and claims are removed on first launch
  after upgrading; other locally saved records are retained.
- Once both a Student and Finder account exist, a one-time showcase set
  creates four found reports, four lost reports, and three pending claims
  linked to those registered actors. This gives the Admin review pages sample
  work without adding demo login accounts.
