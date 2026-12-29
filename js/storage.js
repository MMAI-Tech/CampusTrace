/*
  storage.js
  ----------------------------------------------------------
  This file is the ONLY place that talks to localStorage directly.
  Every other file (auth.js, student.js, finder.js, admin.js) calls
  the small helper functions here instead of using localStorage on
  its own.

  Why do it this way?
  - One place to look when something about saving/loading goes wrong.
  - The rest of the code reads like plain English: getUsers(), saveItems(), etc.
  - If we ever switched to a real database, only this file would change.

  WHAT IS localStorage?
  localStorage is a small storage box built into the browser. It keeps
  text (strings) even after the page is refreshed or the browser is closed.
  Because it only stores text, we convert our arrays to text with
  JSON.stringify() when saving, and back to arrays with JSON.parse()
  when reading.

  IMPORTANT LIMITATION (for the documentation):
  localStorage belongs to ONE browser on ONE computer. It is not shared
  between devices and is not a real multi-user database. This project is
  a front-end demonstration only.
*/

// The "keys" are just the labels localStorage uses to find our data.
const USERS_KEY = "campustrace_users";
const ITEMS_KEY = "campustrace_items";
const CLAIMS_KEY = "campustrace_claims";
const SESSION_KEY = "campustrace_session"; // stores the id of the logged-in user
const LEGACY_DATA_KEY = "campustrace_legacy_demo_removed";

/*
  seedDataIfEmpty()
  ----------------------------------------------------------
  Initializes empty collections on the first visit. Accounts and
  reports are created through the normal application workflow.
*/
function seedDataIfEmpty() {
  if (localStorage.getItem(USERS_KEY) === null) {
    localStorage.setItem(USERS_KEY, JSON.stringify([]));
  }
  if (localStorage.getItem(ITEMS_KEY) === null) {
    localStorage.setItem(ITEMS_KEY, JSON.stringify([]));
  }
  if (localStorage.getItem(CLAIMS_KEY) === null) {
    localStorage.setItem(CLAIMS_KEY, JSON.stringify([]));
  }

  // Remove only the exact starter fixtures from earlier versions, keeping
  // every account and record created by a user.
  if (localStorage.getItem(LEGACY_DATA_KEY) === null) {
    const starterUserIds = ["u1", "u2", "u3", "u4"];
    const starterItemIds = ["i1", "i2", "i3", "i4", "i5", "i6"];
    const users = getUsers().filter(function (user) {
      return starterUserIds.indexOf(user.id) === -1;
    });
    const items = getItems().filter(function (item) {
      return starterItemIds.indexOf(item.id) === -1;
    });
    const claims = getClaims().filter(function (claim) {
      return claim.id !== "c1" &&
             starterItemIds.indexOf(claim.itemId) === -1 &&
             starterUserIds.indexOf(claim.studentId) === -1;
    });
    saveUsers(users);
    saveItems(items);
    saveClaims(claims);
    localStorage.setItem(LEGACY_DATA_KEY, "1");
  }
}

/*
  resetAllData()
  ----------------------------------------------------------
  Clears locally stored application data and returns the browser to
  a clean first-run state.
*/
function resetAllData() {
  localStorage.setItem(USERS_KEY, JSON.stringify([]));
  localStorage.setItem(ITEMS_KEY, JSON.stringify([]));
  localStorage.setItem(CLAIMS_KEY, JSON.stringify([]));
  localStorage.removeItem(SESSION_KEY);
}

/* ---------- USERS ---------- */

// Read the users list (always returns an array).
function getUsers() {
  const text = localStorage.getItem(USERS_KEY);
  if (text === null) {
    return [];
  }
  return JSON.parse(text);
}

// Save the whole users list back to localStorage.
function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

/* ---------- ITEMS ---------- */

function getItems() {
  const text = localStorage.getItem(ITEMS_KEY);
  if (text === null) {
    return [];
  }
  return JSON.parse(text);
}

function saveItems(items) {
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

/* ---------- CLAIMS ---------- */

function getClaims() {
  const text = localStorage.getItem(CLAIMS_KEY);
  if (text === null) {
    return [];
  }
  return JSON.parse(text);
}

function saveClaims(claims) {
  localStorage.setItem(CLAIMS_KEY, JSON.stringify(claims));
}

/* ---------- SESSION (who is logged in) ---------- */

// Remember which user is logged in by storing their id.
function setSession(userId) {
  localStorage.setItem(SESSION_KEY, userId);
}

// Get the id of the logged-in user (or null if nobody is logged in).
function getSessionUserId() {
  return localStorage.getItem(SESSION_KEY);
}

// Forget the logged-in user (used when logging out).
function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

/*
  idCounter
  ----------------------------------------------------------
  A simple number that goes up by one every time we make an id. Because
  it always increases, two ids made in the very same millisecond still
  end up different. It starts over at 0 each time the page loads, which
  is fine because the time + random parts keep ids from different page
  loads apart.
*/
let idCounter = 0;

/*
  createId(prefix)
  ----------------------------------------------------------
  Builds a unique id like "u1700000000000-7-48271".
  It combines three things:
    - Date.now()      the current time in milliseconds
    - idCounter       a count that increases on every call (unique within
                      this page load, even in the same millisecond)
    - a small random  keeps ids from two separate page loads apart

  Together these make a clash practically impossible. The prefix
  ("u", "i", "c") just makes ids easier to read.

  This is how new users, items, and claims get their unique id,
  which is what links the three entities together.
*/
function createId(prefix) {
  idCounter = idCounter + 1;
  const randomPart = Math.floor(Math.random() * 100000);
  return prefix + Date.now() + "-" + idCounter + "-" + randomPart;
}
