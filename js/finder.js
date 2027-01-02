/*
  finder.js
  ----------------------------------------------------------
  All the actions a FINDER can take:
    - report an item they have found
    - view their own submitted found-item reports
    - see claim-related information for their own items (where permitted)
    - count things for the finder dashboard

  Like student.js, this builds on the shared helpers from storage.js
  and auth.js, and keeps every rule in one place so the pages stay simple.

  IMPORTANT WORKFLOW RULE:
  A finder's report starts as "pending" and does NOT appear in the public
  browse listing until an administrator approves it. That rule is enforced
  by getBrowsableItems() in student.js (it only returns approved items),
  so simply saving new reports as "pending" here is enough.
*/

/* =========================================================
   1. REPORT A FOUND ITEM
   ========================================================= */

function validateFoundReportDetails(details) {
  if (details.name.trim() === "") {
    return { success: false, message: "Please enter the item name." };
  }
  if (details.category === "") {
    return { success: false, message: "Please choose a category." };
  }
  if (details.location === "") {
    return { success: false, message: "Please choose where you found it." };
  }
  if (details.date === "") {
    return { success: false, message: "Please enter the date you found it." };
  }
  if (!isValidReportDate(details.date)) {
    return { success: false, message: "Please enter a valid date that is not in the future." };
  }
  if (details.description.trim() === "") {
    return { success: false, message: "Please enter a short description." };
  }

  const imageData = details.imageData || "";
  if (imageData !== "" &&
      (!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(imageData) ||
       imageData.length > 1000000)) {
    return { success: false, message: "The photo is too large or could not be processed. Choose a smaller image." };
  }
  return { success: true };
}

/*
  reportFoundItem(details)
  ----------------------------------------------------------
  Creates a new FOUND item report for the logged-in finder.

  "details" is a plain object:
    { name, category, description, location, date, imageName, imageData }

  Image details are optional; imageData is a resized JPEG data URL.

  Returns:
    { success: true,  item: <the new item> }
    { success: false, message: "<why it failed>" }

  Every new report starts as:
    moderationStatus = "pending"  (admin must approve it)
    itemStatus       = "found"
*/
function reportFoundItem(details) {
  const user = getCurrentUser();

  // Safety check: only a logged-in finder may report a found item.
  if (user === null || user.role !== "finder") {
    return { success: false, message: "You must be logged in as a finder." };
  }

  const validation = validateFoundReportDetails(details);
  if (!validation.success) {
    return validation;
  }
  const imageData = details.imageData || "";

  // Build the new item, linking it to the finder by their id.
  const items = getItems();
  const newItem = {
    id: createId("i"),
    name: details.name.trim(),
    category: details.category,
    description: details.description.trim(),
    location: details.location,
    date: details.date,
    reportType: "found",
    reportedBy: user.id,                 // <-- the ID link to the finder
    imageName: details.imageName || "",  // optional filename, "" if none
    imageData: imageData,
    moderationStatus: "pending",         // waits for admin review
    itemStatus: "found",
    createdAt: new Date().toISOString()
  };

  items.push(newItem);
  try {
    saveItems(items);
  } catch (error) {
    if (error && (error.name === "QuotaExceededError" || error.code === 22)) {
      return { success: false, message: "Browser storage is full. Clear space or submit the report without a photo." };
    }
    throw error;
  }

  return { success: true, item: newItem };
}

/*
  updateMyFoundReport(itemId, details)
  ----------------------------------------------------------
  Lets a finder update their own found report while the item is available.
  Changed reports return to pending moderation; claims are blocked while an
  item is already claimed or being claimed.
*/
function updateMyFoundReport(itemId, details) {
  const user = getCurrentUser();
  if (user === null || user.role !== "finder") {
    return { success: false, message: "You must be logged in as a finder." };
  }

  const item = getItemById(itemId);
  if (item === null || item.reportType !== "found" || item.reportedBy !== user.id) {
    return { success: false, message: "This found report was not found in your reports." };
  }
  if (item.itemStatus !== "found") {
    return { success: false, message: "This report cannot be changed while a claim is pending or the item has been claimed." };
  }

  const validation = validateFoundReportDetails(details);
  if (!validation.success) {
    return validation;
  }

  item.name = details.name.trim();
  item.category = details.category;
  item.description = details.description.trim();
  item.location = details.location;
  item.date = details.date;
  item.imageName = details.imageName || "";
  item.imageData = details.imageData || "";
  item.moderationStatus = "pending";
  item.updatedAt = new Date().toISOString();
  try {
    saveItems(getItems().map(function (storedItem) {
      return storedItem.id === item.id ? item : storedItem;
    }));
  } catch (error) {
    if (error && (error.name === "QuotaExceededError" || error.code === 22)) {
      return { success: false, message: "Browser storage is full. Clear space or update the report without a photo." };
    }
    throw error;
  }
  return { success: true, item: item };
}

/*
  deleteMyFoundReport(itemId)
  ----------------------------------------------------------
  Lets a finder delete their own found report while it has no active or
  completed claim. Any old rejected claim records for the item are removed.
*/
function deleteMyFoundReport(itemId) {
  const user = getCurrentUser();
  if (user === null || user.role !== "finder") {
    return { success: false, message: "You must be logged in as a finder." };
  }

  const item = getItemById(itemId);
  if (item === null || item.reportType !== "found" || item.reportedBy !== user.id) {
    return { success: false, message: "This found report was not found in your reports." };
  }
  if (item.itemStatus !== "found") {
    return { success: false, message: "This report cannot be deleted while a claim is pending or the item has been claimed." };
  }

  saveItems(getItems().filter(function (storedItem) {
    return storedItem.id !== item.id;
  }));
  saveClaims(getClaims().filter(function (claim) {
    return claim.itemId !== item.id;
  }));
  return { success: true, message: "Found report deleted." };
}

/* =========================================================
   2. MY FOUND REPORTS (the logged-in finder's items)
   ========================================================= */

/*
  getMyFoundReports()
  ----------------------------------------------------------
  Returns only the items the logged-in finder reported, newest first,
  so they can track each report's status.
*/
function getMyFoundReports() {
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

  // Sort newest first using the createdAt timestamp.
  results.sort(function (a, b) {
    return b.createdAt.localeCompare(a.createdAt);
  });

  return results;
}

/* =========================================================
   3. CLAIM-RELATED INFORMATION (where permitted)
   ========================================================= */

/*
  getClaimSummaryForItem(itemId)
  ----------------------------------------------------------
  For one of the finder's items, returns a short summary of any claims
  made on it, so the finder can see whether someone has claimed the
  item and where that claim stands.

  We deliberately show only the CLAIM STATUS and count here - not the
  claiming student's private identifying text. That keeps the finder
  informed ("someone has claimed this, and it's approved") without
  exposing another user's personal claim details. The administrator is
  the one who reviews the full claim text.

  Returns:
    { count: <number of claims>, latestStatus: "pending"|"approved"|"rejected"|null }
*/
function getClaimSummaryForItem(itemId) {
  const claims = getClaims();
  let count = 0;
  let latestStatus = null;
  let latestTime = "";

  for (let i = 0; i < claims.length; i++) {
    if (claims[i].itemId === itemId) {
      count++;
      // Track the most recent claim's status by comparing timestamps.
      if (claims[i].createdAt.localeCompare(latestTime) > 0) {
        latestTime = claims[i].createdAt;
        latestStatus = claims[i].status;
      }
    }
  }

  return { count: count, latestStatus: latestStatus };
}

/* =========================================================
   4. DASHBOARD COUNTS
   ========================================================= */

/*
  getFinderStats()
  ----------------------------------------------------------
  Gathers the numbers shown on the finder dashboard:
    myReports      - total items this finder reported
    pendingReports - how many are still pending review
    approvedReports- how many have been approved (now public)
    rejectedReports- how many were rejected
    claimsOnMyItems- how many claims students have made on this
                     finder's items (any status)
*/
function getFinderStats() {
  const myItems = getMyFoundReports();

  let pending = 0;
  let approved = 0;
  let rejected = 0;

  for (let i = 0; i < myItems.length; i++) {
    const status = myItems[i].moderationStatus;
    if (status === "pending") {
      pending++;
    } else if (status === "approved") {
      approved++;
    } else if (status === "rejected") {
      rejected++;
    }
  }

  // Count claims that belong to this finder's items.
  let claimsOnMyItems = 0;
  for (let i = 0; i < myItems.length; i++) {
    const summary = getClaimSummaryForItem(myItems[i].id);
    claimsOnMyItems += summary.count;
  }

  return {
    myReports: myItems.length,
    pendingReports: pending,
    approvedReports: approved,
    rejectedReports: rejected,
    claimsOnMyItems: claimsOnMyItems
  };
}
