/*
  app.js
  ----------------------------------------------------------
  Shared helpers used across many pages:
    - starting the app (seeding data)
    - building the top navigation bar for the logged-in user
    - showing success / error messages
    - formatting dates and status badges

  Keeping these here avoids copying the same code into every page.
  Each function does one small job and is safe to call from anywhere.
*/

/*
  initApp()
  ----------------------------------------------------------
  Call this once near the top of every page's script.
  It makes sure the local data collections exist before anything else runs.
*/
function initApp() {
  seedDataIfEmpty();
}

function isValidReportDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(value + "T00:00:00");
  if (isNaN(date.getTime()) ||
      date.getFullYear() !== Number(value.slice(0, 4)) ||
      date.getMonth() + 1 !== Number(value.slice(5, 7)) ||
      date.getDate() !== Number(value.slice(8, 10))) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date <= today;
}

function todayDateInputValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

/*
  showMessage(elementId, text, type)
  ----------------------------------------------------------
  Puts a message inside a message box on the page.
    elementId - the id of the <div> that will hold the message
    text      - the words to show
    type      - "success" or "error" (controls the colour via CSS)

  Pages include an empty <div id="message" class="message"></div>
  and this function fills it in when something happens.
*/
function showMessage(elementId, text, type) {
  const box = document.getElementById(elementId);
  if (box === null) {
    return; // the page did not include a message box
  }

  box.textContent = text;

  // Reset to the base class, then add the colour class for this type.
  box.className = "message";
  if (type === "success") {
    box.classList.add("message-success");
  } else {
    box.classList.add("message-error");
  }

  box.style.display = "block";
}

/*
  formatDate(isoOrDateString)
  ----------------------------------------------------------
  Turns a stored date into something friendlier to read,
  for example "18 Oct 2026". If the value cannot be read as a
  date, it is returned unchanged so nothing ever breaks.
*/
function formatDate(value) {
  const date = new Date(value);
  if (isNaN(date.getTime())) {
    return value;
  }

  const day = date.getDate();
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];
  const month = months[date.getMonth()];
  const year = date.getFullYear();

  return day + " " + month + " " + year;
}

/*
  statusLabel(status)
  ----------------------------------------------------------
  Turns a stored status value into a nicer label for display.
  For example "claim_requested" becomes "Claim Requested".

  Stored values stay lowercase and consistent (good for logic);
  only what the user SEES is prettified here.
*/
function statusLabel(status) {
  if (status === "claim_requested") {
    return "Claim Requested";
  }
  // Capitalise the first letter of simple one-word statuses.
  return status.charAt(0).toUpperCase() + status.slice(1);
}

/*
  statusBadge(status)
  ----------------------------------------------------------
  Returns a small chunk of HTML for a coloured status badge.
  The CSS class is chosen from the status so, for example,
  "approved" is green and "rejected" is red.

  Using one helper for every badge keeps badges looking the
  same everywhere in the app.
*/
function statusBadge(status) {
  const label = statusLabel(status);
  const cssClass = "badge badge-" + status; // e.g. "badge badge-approved"
  return '<span class="' + cssClass + '">' + label + "</span>";
}

/*
  buildNav(activePage)
  ----------------------------------------------------------
  Builds the links shown in the top navigation bar, based on who
  is logged in. Each page passes the name of the current page so
  that link can be highlighted.

  The page must contain: <nav id="main-nav"> ... </nav> with an
  inner element <div id="nav-links"></div> that this fills in.
*/
function buildNav(activePage) {
  const container = document.getElementById("nav-links");
  if (container === null) {
    return;
  }

  const user = getCurrentUser();
  let links = [];

  if (user === null) {
    // Logged-out visitor: only public links.
    links = [
      { href: "index.html", text: "Home" },
      { href: "login.html", text: "Login" },
      { href: "register.html", text: "Register" }
    ];
  } else if (user.role === "student") {
    links = [
      { href: "student-dashboard.html", text: "Dashboard" },
      { href: "report-lost.html", text: "Report Lost" },
      { href: "browse-items.html", text: "Browse Items" },
      { href: "my-reported.html", text: "My Reports" },
      { href: "my-claims.html", text: "My Claims" }
    ];
  } else if (user.role === "finder") {
    links = [
      { href: "finder-dashboard.html", text: "Dashboard" },
      { href: "report-found.html", text: "Report Found" },
      { href: "my-reports.html", text: "My Reports" }
    ];
  } else if (user.role === "admin") {
    links = [
      { href: "admin-dashboard.html", text: "Dashboard" },
      { href: "manage-reports.html", text: "Reports" },
      { href: "manage-claims.html", text: "Claims" },
      { href: "manage-users.html", text: "Users" }
    ];
  }

  // Build the link elements one by one.
  let html = "";
  for (let i = 0; i < links.length; i++) {
    const link = links[i];
    let linkClass = "nav-link";
    if (link.href === activePage) {
      linkClass = linkClass + " nav-link-active";
    }
    html += '<a class="' + linkClass + '" href="' + link.href + '">' + link.text + "</a>";
  }

  // If logged in, add the person's name and a logout button.
  if (user !== null) {
    html += '<span class="nav-user">' + escapeHtml(user.name) + " (" + statusLabel(user.role) + ")</span>";
    html += '<button class="nav-logout" id="logout-btn" type="button">Log out</button>';
  }

  container.innerHTML = html;

  // Wire up the logout button if it was added.
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn !== null) {
    logoutBtn.addEventListener("click", logoutUser);
  }
}

/*
  escapeHtml(text)
  ----------------------------------------------------------
  Makes user-typed text safe to drop into HTML. For example it
  turns "<" into "&lt;" so that a description someone typed cannot
  accidentally (or deliberately) inject HTML into the page.

  We call this whenever we show text that a user entered.
*/
function escapeHtml(text) {
  if (text === null || text === undefined) {
    return "";
  }
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/*
  itemImageMarkup(item)
  ----------------------------------------------------------
  Returns an image element only for locally generated JPEG data URLs.
*/
function itemImageMarkup(item) {
  if (item === null || typeof item.imageData !== "string" ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(item.imageData)) {
    return "";
  }
  return '<img class="item-photo" src="' + item.imageData +
         '" alt="Photo of ' + escapeHtml(item.name) + '">';
}

/*
  fillSelect(selectId, options, includeAllLabel)
  ----------------------------------------------------------
  Fills a <select> dropdown with <option> elements.
    selectId        - the id of the <select> to fill
    options         - an array of strings (e.g. ITEM_CATEGORIES)
    includeAllLabel - optional text for a first "show everything"
                      option with an empty value (used by filters).

  This is a SHARED helper: the student report form, the finder report
  form, and the browse filters all use it, so it lives here in app.js
  (which every page loads). That keeps the category and location lists
  identical everywhere in the app.
*/
function fillSelect(selectId, options, includeAllLabel) {
  const select = document.getElementById(selectId);
  if (select === null) {
    return;
  }

  let html = "";

  // Optional first entry, e.g. "All categories" (value stays "").
  if (includeAllLabel) {
    html += '<option value="">' + includeAllLabel + "</option>";
  }

  for (let i = 0; i < options.length; i++) {
    html += '<option value="' + options[i] + '">' + options[i] + "</option>";
  }

  select.innerHTML = html;
}

/*
  getItemById(itemId)
  ----------------------------------------------------------
  Finds a single item by its id, or returns null if not found.

  This is a SHARED lookup used by the student browse/claim pages and by
  the admin pages, so it lives here in app.js (which every page loads).
*/
function getItemById(itemId) {
  const items = getItems();
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === itemId) {
      return items[i];
    }
  }
  return null;
}
