/*
  admin.js
  ----------------------------------------------------------
  Everything the ADMINISTRATOR can do:
    - see summary statistics
    - view all reports (lost and found) and approve/reject them
    - view all claims, review the submitted details, approve/reject
    - update item statuses (mark an item returned)
    - view users and disable/reactivate them

  This file is where the STATUS TRANSITIONS live. Each action below
  changes a status in a controlled way and explains, in comments, which
  transition it performs - this is exactly what the Software Engineering
  "activity diagram" / "state transition" sections describe.

  SECURITY REMINDER (for the documentation):
  Every function checks that the current user is an admin, but this is a
  client-side check only. It demonstrates the permission model; it is not
  real security, because all data and code live in the browser.
*/

/* =========================================================
   SMALL LOOKUP HELPERS
   ========================================================= */

/*
  getUserById(userId)
  ----------------------------------------------------------
  Returns the user with this id, or null. Used to show the name of
  whoever reported an item or made a claim.
*/
function getUserById(userId) {
  const users = getUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].id === userId) {
      return users[i];
    }
  }
  return null;
}

/*
  getUserName(userId)
  ----------------------------------------------------------
  Returns a user's name, or a safe fallback if the user is missing.
*/
function getUserName(userId) {
  const user = getUserById(userId);
  if (user === null) {
    return "(unknown user)";
  }
  return user.name;
}

/*
  isAdminLoggedIn()
  ----------------------------------------------------------
  A tiny guard the action functions use so the rules are enforced in
  one place. Returns true only if the current user is an admin.
*/
function isAdminLoggedIn() {
  const user = getCurrentUser();
  return user !== null && user.role === "admin";
}

/* =========================================================
   1. SUMMARY STATISTICS (dashboard)
   ========================================================= */

/*
  getAdminStats()
  ----------------------------------------------------------
  Produces the numbers shown on the admin dashboard:
    totalReports     - every item report in the system
    pendingReports   - reports waiting for review
    approvedListings - reports that have been approved (now public)
    pendingClaims    - claims waiting for review
    returnedItems    - items that have been handed back
    totalUsers       - registered users
*/
function getAdminStats() {
  const items = getItems();
  const claims = getClaims();
  const users = getUsers();

  let pendingReports = 0;
  let approvedListings = 0;
  let returnedItems = 0;

  for (let i = 0; i < items.length; i++) {
    if (items[i].moderationStatus === "pending") {
      pendingReports++;
    }
    if (items[i].moderationStatus === "approved" && items[i].reportType === "found") {
      approvedListings++;
    }
    if (items[i].itemStatus === "returned") {
      returnedItems++;
    }
  }

  let pendingClaims = 0;
  for (let i = 0; i < claims.length; i++) {
    if (claims[i].status === "pending") {
      pendingClaims++;
    }
  }

  return {
    totalReports: items.length,
    pendingReports: pendingReports,
    approvedListings: approvedListings,
    pendingClaims: pendingClaims,
    returnedItems: returnedItems,
    totalUsers: users.length
  };
}

/* =========================================================
   2. VIEW ALL REPORTS (with optional filters)
   ========================================================= */

/*
  getAllReports(filters)
  ----------------------------------------------------------
  Returns every item report (lost AND found), newest first, after
  applying optional filters:
    { reportType, moderationStatus }
  Any filter left blank ("") is ignored.

  Unlike the student browse function, this returns items of ALL
  moderation statuses, because the admin needs to see pending and
  rejected reports in order to act on them.
*/
function getAllReports(filters) {
  if (!filters) {
    filters = {};
  }
  const reportType = filters.reportType || "";
  const moderationStatus = filters.moderationStatus || "";

  const items = getItems();
  const results = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    if (reportType !== "" && item.reportType !== reportType) {
      continue;
    }
    if (moderationStatus !== "" && item.moderationStatus !== moderationStatus) {
      continue;
    }
    results.push(item);
  }

  // Newest first.
  results.sort(function (a, b) {
    return b.createdAt.localeCompare(a.createdAt);
  });

  return results;
}

/* =========================================================
   3. APPROVE / REJECT A REPORT (moderation transition)
   ========================================================= */

/*
  approveReport(itemId)
  ----------------------------------------------------------
  TRANSITION: moderationStatus  pending -> approved
  After this, the item becomes visible in the student browse listing.

  Only a PENDING report can be approved. Returns {success, message}.
*/
function approveReport(itemId) {
  if (!isAdminLoggedIn()) {
    return { success: false, message: "Only an administrator can do this." };
  }

  const items = getItems();
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === itemId) {
      if (items[i].moderationStatus !== "pending") {
        return { success: false, message: "Only pending reports can be approved." };
      }
      items[i].moderationStatus = "approved";
      saveItems(items);
      return { success: true, message: "Report approved." };
    }
  }
  return { success: false, message: "Report not found." };
}

/*
  rejectReport(itemId)
  ----------------------------------------------------------
  TRANSITION: moderationStatus  pending -> rejected
  A rejected report never appears in the public listing (the browse
  function only shows approved items), so no extra work is needed.

  Only a PENDING report can be rejected. Returns {success, message}.
*/
function rejectReport(itemId) {
  if (!isAdminLoggedIn()) {
    return { success: false, message: "Only an administrator can do this." };
  }

  const items = getItems();
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === itemId) {
      if (items[i].moderationStatus !== "pending") {
        return { success: false, message: "Only pending reports can be rejected." };
      }
      items[i].moderationStatus = "rejected";
      saveItems(items);
      return { success: true, message: "Report rejected." };
    }
  }
  return { success: false, message: "Report not found." };
}

/* =========================================================
   4. VIEW ALL CLAIMS (joined with item + student)
   ========================================================= */

/*
  getAllClaimsDetailed()
  ----------------------------------------------------------
  Returns every claim, newest first, each joined with the item it is
  for and the name of the student who made it, so the admin can review
  the full picture in one table:

    { claim, item, studentName }

  (item may be null if the item was somehow removed.)
*/
function getAllClaimsDetailed() {
  const claims = getClaims();
  const results = [];

  for (let i = 0; i < claims.length; i++) {
    const claim = claims[i];
    results.push({
      claim: claim,
      item: getItemById(claim.itemId),
      studentName: getUserName(claim.studentId)
    });
  }

  results.sort(function (a, b) {
    return b.claim.createdAt.localeCompare(a.claim.createdAt);
  });

  return results;
}

/* =========================================================
   5. APPROVE / REJECT A CLAIM (claim + item transitions)
   ========================================================= */

/*
  approveClaim(claimId)
  ----------------------------------------------------------
  TRANSITIONS:
    claim.status            pending -> approved
    item.itemStatus         claim_requested -> claimed
    other pending claims on the SAME item: pending -> rejected
      (because the item is now going to this claimant, the others
       can no longer succeed - this keeps the data consistent)

  Only a PENDING claim can be approved. Returns {success, message}.
*/
function approveClaim(claimId) {
  if (!isAdminLoggedIn()) {
    return { success: false, message: "Only an administrator can do this." };
  }

  const claims = getClaims();

  // Find the claim we are approving.
  let target = null;
  for (let i = 0; i < claims.length; i++) {
    if (claims[i].id === claimId) {
      target = claims[i];
      break;
    }
  }
  if (target === null) {
    return { success: false, message: "Claim not found." };
  }
  if (target.status !== "pending") {
    return { success: false, message: "Only pending claims can be approved." };
  }

  const item = getItemById(target.itemId);
  if (item === null || item.reportType !== "found" ||
      item.moderationStatus !== "approved" || item.itemStatus !== "claim_requested") {
    return { success: false, message: "The item is no longer available for this claim." };
  }

  // Approve this claim, and reject any OTHER pending claims on the same item.
  for (let i = 0; i < claims.length; i++) {
    if (claims[i].id === target.id) {
      claims[i].status = "approved";
    } else if (claims[i].itemId === target.itemId && claims[i].status === "pending") {
      claims[i].status = "rejected";
    }
  }
  saveClaims(claims);

  // Move the item to "claimed".
  const items = getItems();
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === target.itemId) {
      items[i].itemStatus = "claimed";
      break;
    }
  }
  saveItems(items);

  return { success: true, message: "Claim approved. Item marked as claimed." };
}

/*
  rejectClaim(claimId)
  ----------------------------------------------------------
  TRANSITIONS:
    claim.status            pending -> rejected
    item.itemStatus         claim_requested -> found
      (ONLY if the item was waiting on this claim and there are no
       other pending claims left; this makes the item available to
       claim again instead of being stuck)

  Only a PENDING claim can be rejected. Returns {success, message}.
*/
function rejectClaim(claimId) {
  if (!isAdminLoggedIn()) {
    return { success: false, message: "Only an administrator can do this." };
  }

  const claims = getClaims();

  let target = null;
  for (let i = 0; i < claims.length; i++) {
    if (claims[i].id === claimId) {
      target = claims[i];
      break;
    }
  }
  if (target === null) {
    return { success: false, message: "Claim not found." };
  }
  if (target.status !== "pending") {
    return { success: false, message: "Only pending claims can be rejected." };
  }

  // Reject the claim.
  target.status = "rejected";
  saveClaims(claims);

  // If the item was waiting on a claim and nothing else is pending,
  // return it to "found" so another student can claim it.
  const item = getItemById(target.itemId);
  if (item !== null && item.itemStatus === "claim_requested") {
    let anotherPending = false;
    for (let i = 0; i < claims.length; i++) {
      if (claims[i].itemId === item.id &&
          claims[i].status === "pending" &&
          claims[i].id !== target.id) {
        anotherPending = true;
        break;
      }
    }

    if (!anotherPending) {
      const items = getItems();
      for (let i = 0; i < items.length; i++) {
        if (items[i].id === item.id) {
          items[i].itemStatus = "found";
          break;
        }
      }
      saveItems(items);
    }
  }

  return { success: true, message: "Claim rejected." };
}

/* =========================================================
   6. UPDATE ITEM STATUS (mark returned)
   ========================================================= */

/*
  markItemReturned(itemId)
  ----------------------------------------------------------
  TRANSITION: item.itemStatus  claimed -> returned
  Used after the item has been physically handed back to its owner.

  Only a CLAIMED item can be marked returned, which keeps the flow
  sensible (you cannot "return" something that was never claimed).
  Returns {success, message}.
*/
function markItemReturned(itemId) {
  if (!isAdminLoggedIn()) {
    return { success: false, message: "Only an administrator can do this." };
  }

  const items = getItems();
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === itemId) {
      if (items[i].itemStatus !== "claimed") {
        return { success: false, message: "Only a claimed item can be marked returned." };
      }
      items[i].itemStatus = "returned";
      saveItems(items);
      return { success: true, message: "Item marked as returned." };
    }
  }
  return { success: false, message: "Item not found." };
}

/* =========================================================
   7. USER MANAGEMENT
   ========================================================= */

/*
  getAllUsers()
  ----------------------------------------------------------
  Returns all registered users for the user-management table.
*/
function getAllUsers() {
  return getUsers();
}

/*
  setUserActive(userId, makeActive)
  ----------------------------------------------------------
  Disables (makeActive = false) or reactivates (makeActive = true) a
  user. A disabled user cannot log in (checked in auth.js loginUser).

  Rule: administrator accounts cannot be disabled, so the system can
  never be locked out of its own admin tools. Returns {success, message}.
*/
function setUserActive(userId, makeActive) {
  if (!isAdminLoggedIn()) {
    return { success: false, message: "Only an administrator can do this." };
  }

  const users = getUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].id === userId) {
      if (users[i].role === "admin") {
        return { success: false, message: "Administrator accounts cannot be disabled." };
      }
      users[i].active = makeActive;
      saveUsers(users);
      const word = makeActive ? "reactivated" : "disabled";
      return { success: true, message: "User " + word + "." };
    }
  }
  return { success: false, message: "User not found." };
}
