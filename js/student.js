/*
  student.js
  ----------------------------------------------------------
  All the actions a STUDENT can take:
    - report a lost item
    - browse approved found items (with search + filters)
    - view one item's details
    - submit a claim (with the rules that protect the workflow)
    - view their own claims
    - view their own reported items
    - count things for the dashboard

  Every function here builds on the shared helpers from storage.js
  (getItems, saveItems, getClaims, saveClaims, createId) and auth.js
  (getCurrentUser). Keeping the rules in this one file means the page
  code stays short, and the logic is easy to test and explain.
*/

/* =========================================================
   1. REPORT A LOST ITEM
   ========================================================= */

/*
  reportLostItem(details)
  ----------------------------------------------------------
  Creates a new LOST item report for the logged-in student.

  "details" is a plain object with the fields the form collected:
    { name, category, description, location, date }

  Returns:
    { success: true,  item: <the new item> }
    { success: false, message: "<why it failed>" }

  Every new report starts as:
    moderationStatus = "pending"  (admin must approve it)
    itemStatus       = "lost"
*/
function reportLostItem(details) {
  const user = getCurrentUser();

  // Safety check: only a logged-in student may report.
  if (user === null || user.role !== "student") {
    return { success: false, message: "You must be logged in as a student." };
  }

  // Required-field validation. trim() removes accidental spaces so a
  // field of only spaces still counts as empty.
  if (details.name.trim() === "") {
    return { success: false, message: "Please enter the item name." };
  }
  if (details.category === "") {
    return { success: false, message: "Please choose a category." };
  }
  if (details.location === "") {
    return { success: false, message: "Please choose a location." };
  }
  if (details.date === "") {
    return { success: false, message: "Please enter the date you lost the item." };
  }
  if (!isValidReportDate(details.date)) {
    return { success: false, message: "Please enter a valid date that is not in the future." };
  }
  if (details.description.trim() === "") {
    return { success: false, message: "Please enter a short description." };
  }

  // Build the new item, linking it to the student by their id.
  const items = getItems();
  const newItem = {
    id: createId("i"),
    name: details.name.trim(),
    category: details.category,
    description: details.description.trim(),
    location: details.location,
    date: details.date,
    reportType: "lost",
    reportedBy: user.id,          // <-- the ID link to the student
    imageName: "",
    moderationStatus: "pending",  // waits for admin review
    itemStatus: "lost",
    createdAt: new Date().toISOString()
  };

  items.push(newItem);
  saveItems(items);

  return { success: true, item: newItem };
}

/* =========================================================
   2. BROWSE ITEMS (search + filter)
   ========================================================= */

/*
  getBrowsableItems(filters)
  ----------------------------------------------------------
  Returns the list of items a student is allowed to see while
  browsing, after applying any search text and filters.

  WHAT IS PUBLIC?
  Only items the admin has APPROVED are shown. Pending and rejected
  reports never appear here. This is the rule that keeps unverified
  or rejected reports out of the public listing.

  "filters" is optional and may contain any of:
    { keyword, category, location, status }
  Any filter left blank ("") is ignored.
*/
function getBrowsableItems(filters) {
  // If no filters object was passed, use an empty one.
  if (!filters) {
    filters = {};
  }

  const keyword = (filters.keyword || "").trim().toLowerCase();
  const category = filters.category || "";
  const location = filters.location || "";
  const status = filters.status || "";

  const allItems = getItems();
  const results = [];

  for (let i = 0; i < allItems.length; i++) {
    const item = allItems[i];

    // Only approved found reports are visible in the public browse page.
    if (item.reportType !== "found" || item.moderationStatus !== "approved") {
      continue;
    }

    // Keyword search: match against the name OR the description.
    if (keyword !== "") {
      const inName = item.name.toLowerCase().indexOf(keyword) !== -1;
      const inDesc = item.description.toLowerCase().indexOf(keyword) !== -1;
      if (!inName && !inDesc) {
        continue;
      }
    }

    // Category filter.
    if (category !== "" && item.category !== category) {
      continue;
    }

    // Location filter.
    if (location !== "" && item.location !== location) {
      continue;
    }

    // Item-status filter (e.g. show only "found" or only "returned").
    if (status !== "" && item.itemStatus !== status) {
      continue;
    }

    // Passed every active filter - keep it.
    results.push(item);
  }

  return results;
}

/*
  NOTE: getItemById() used to live here. Because the admin pages need it
  too (and they do not load student.js), it was moved to the shared file
  js/app.js - the same reason fillSelect() lives there. Look for
  getItemById() in js/app.js.
*/

/* =========================================================
   3. CLAIM ELIGIBILITY
   ========================================================= */

/*
  canStudentClaim(item, student)
  ----------------------------------------------------------
  Decides whether a given student is allowed to claim a given item.
  It returns an object so the UI can both check the result AND show
  a helpful reason when claiming is not allowed:

    { allowed: true }
    { allowed: false, reason: "<why not>" }

  The rules (straight from the requirements):
    - The item must exist.
    - The item must be an approved FOUND item.
    - Found items can only be claimed while their status is "found"
      (not once they are claim_requested, claimed, or returned).
    - A student cannot claim their own found-item report.
    - A student cannot have an existing PENDING claim on the same item.
*/
function canStudentClaim(item, student) {
  if (item === null) {
    return { allowed: false, reason: "This item no longer exists." };
  }

  // Only found items are claimable, and only once approved.
  if (item.reportType !== "found" || item.moderationStatus !== "approved") {
    return { allowed: false, reason: "Only approved found items can be claimed." };
  }

  // The item must still be available (status exactly "found").
  // This single check blocks claims on returned, claimed, or
  // already-claim-requested items.
  if (item.itemStatus !== "found") {
    return { allowed: false, reason: "This item is not available to claim right now." };
  }

  // A student cannot claim an item they themselves reported.
  if (item.reportedBy === student.id) {
    return { allowed: false, reason: "You cannot claim an item you reported." };
  }

  // No duplicate pending claim by the same student on the same item.
  const claims = getClaims();
  for (let i = 0; i < claims.length; i++) {
    const claim = claims[i];
    if (claim.itemId === item.id &&
        claim.studentId === student.id &&
        claim.status === "pending") {
      return { allowed: false, reason: "You already have a pending claim for this item." };
    }
  }

  return { allowed: true };
}

/* =========================================================
   4. SUBMIT A CLAIM
   ========================================================= */

/*
  submitClaim(itemId, description)
  ----------------------------------------------------------
  Creates a new claim for the logged-in student.

  Returns:
    { success: true,  claim: <the new claim> }
    { success: false, message: "<why it failed>" }

  Steps:
    1. Make sure a student is logged in.
    2. Make sure the identifying description is not empty.
    3. Re-check eligibility with canStudentClaim() - we check again
       here (not only in the UI) so the rule is enforced in one place
       and cannot be skipped.
    4. Save the claim and move the item to "claim_requested".
*/
function submitClaim(itemId, description) {
  const user = getCurrentUser();

  if (user === null || user.role !== "student") {
    return { success: false, message: "You must be logged in as a student." };
  }

  if (description.trim() === "") {
    return { success: false, message: "Please describe how you can identify the item." };
  }

  const item = getItemById(itemId);

  // Enforce all the claim rules here as the single source of truth.
  const eligibility = canStudentClaim(item, user);
  if (!eligibility.allowed) {
    return { success: false, message: eligibility.reason };
  }

  // Create and save the claim, linking it to the item and the student.
  const claims = getClaims();
  const newClaim = {
    id: createId("c"),
    itemId: item.id,        // <-- link to the item
    studentId: user.id,     // <-- link to the student
    description: description.trim(),
    status: "pending",
    createdAt: new Date().toISOString()
  };

  claims.push(newClaim);
  saveClaims(claims);

  // Move the item's status so it is no longer offered to others.
  // (The admin will later approve/reject the claim.)
  const items = getItems();
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === item.id) {
      items[i].itemStatus = "claim_requested";
      break;
    }
  }
  saveItems(items);

  return { success: true, claim: newClaim };
}

/* =========================================================
   5. MY CLAIMS (the logged-in student's claims)
   ========================================================= */

/*
  getMyClaims()
  ----------------------------------------------------------
  Returns the claims made by the logged-in student. Each result
  also includes the item's name so the page can show it without
  looking the item up again.

  Returns an array of objects like:
    { claim: <claim>, itemName: "Black Leather Wallet" }
*/
function getMyClaims() {
  const user = getCurrentUser();
  if (user === null) {
    return [];
  }

  const claims = getClaims();
  const results = [];

  for (let i = 0; i < claims.length; i++) {
    if (claims[i].studentId === user.id) {
      const item = getItemById(claims[i].itemId);
      // If the item was somehow removed, fall back to a label.
      const itemName = item !== null ? item.name : "(item removed)";
      results.push({ claim: claims[i], itemName: itemName });
    }
  }

  return results;
}

/* =========================================================
   6. MY REPORTED ITEMS (the logged-in student's reports)
   ========================================================= */

/*
  getMyReportedItems()
  ----------------------------------------------------------
  Returns only the items the logged-in student reported, so they
  can track the moderation status and item status of each one.
*/
function getMyReportedItems() {
  const user = getCurrentUser();
  if (user === null) {
    return [];
  }

  const items = getItems();
  const results = [];

  for (let i = 0; i < items.length; i++) {
    if (items[i].reportedBy === user.id) {
      results.push(items[i]);
    }
  }

  return results;
}

/* =========================================================
   7. DASHBOARD COUNTS
   ========================================================= */

/*
  getStudentStats()
  ----------------------------------------------------------
  Gathers the numbers shown on the student dashboard:
    myReports        - how many items this student reported
    myPendingReports - how many of those are still pending
    myClaims         - how many claims this student made
    myPendingClaims  - how many of those are still pending
    availableItems   - how many approved found items are available to claim
*/
function getStudentStats() {
  const myReports = getMyReportedItems();
  const myClaimsList = getMyClaims();

  // Count this student's pending reports.
  let myPendingReports = 0;
  for (let i = 0; i < myReports.length; i++) {
    if (myReports[i].moderationStatus === "pending") {
      myPendingReports++;
    }
  }

  // Count this student's pending claims.
  let myPendingClaims = 0;
  for (let i = 0; i < myClaimsList.length; i++) {
    if (myClaimsList[i].claim.status === "pending") {
      myPendingClaims++;
    }
  }

  // Count approved found items that are still available to claim.
  const available = getBrowsableItems({ status: "found" });
  let availableFound = 0;
  for (let i = 0; i < available.length; i++) {
    if (available[i].reportType === "found") {
      availableFound++;
    }
  }

  return {
    myReports: myReports.length,
    myPendingReports: myPendingReports,
    myClaims: myClaimsList.length,
    myPendingClaims: myPendingClaims,
    availableItems: availableFound
  };
}

/*
  NOTE: fillSelect() used to live here, but it is a SHARED helper that
  both the student forms and the finder form use. Shared helpers belong
  in app.js (which every page loads), so it was moved there. Look for
  fillSelect() in js/app.js.
*/
