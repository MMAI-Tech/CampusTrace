/*
  sample-data.js
  ----------------------------------------------------------
  This file holds the STARTING data for the demonstration.
  It contains no logic - it is just plain data (arrays of objects).

  storage.js loads these arrays into localStorage the first time
  the app runs. After that, the app reads and writes localStorage,
  so any accounts you register or items you report are saved too.

  Keeping the seed data in its own file means the main application
  logic stays clean, and it is easy to see exactly what the demo
  starts with (useful for the project documentation).
*/

/*
  SAMPLE USERS
  ----------------------------------------------------------
  Three roles are shown: student, finder, admin.

  NOTE ON SECURITY (important for the documentation):
  Passwords are stored here as plain text. This is fine for a
  client-side classroom demo, but it is NOT secure and must never
  be described as real authentication. A real system would hash
  passwords on a server and never expose them to the browser.
*/
const SAMPLE_USERS = [
  {
    id: "u1",
    name: "Ayesha Khan",
    email: "student@campus.edu",
    password: "student123",
    role: "student",
    active: true,
    createdAt: "2026-09-01T09:00:00.000Z"
  },
  {
    id: "u2",
    name: "Bilal Ahmed",
    email: "finder@campus.edu",
    password: "finder123",
    role: "finder",
    active: true,
    createdAt: "2026-09-01T09:05:00.000Z"
  },
  {
    id: "u3",
    name: "System Administrator",
    email: "admin@campus.edu",
    password: "admin123",
    role: "admin",
    active: true,
    createdAt: "2026-09-01T09:10:00.000Z"
  },
  {
    id: "u4",
    name: "Sara Malik",
    email: "sara@campus.edu",
    password: "student123",
    role: "student",
    active: true,
    createdAt: "2026-09-02T10:00:00.000Z"
  }
];

/*
  SAMPLE ITEMS
  ----------------------------------------------------------
  One shape is used for BOTH lost and found reports.
  The "reportType" field ("lost" or "found") tells them apart.

  Fields:
    id               - unique id for this item
    name             - short item name
    category         - one of the shared categories
    description      - free text details
    location         - where it was lost or found
    date             - the date it was lost or found (YYYY-MM-DD)
    reportType       - "lost" or "found"
    reportedBy       - the id of the user who reported it
    imageName        - optional filename (used by finders)
    moderationStatus - "pending" | "approved" | "rejected"
    itemStatus       - "lost" | "found" | "claim_requested" | "claimed" | "returned"
    createdAt        - when the report was created

  The mix below gives the admin something to moderate (pending items)
  and gives students some already-approved found items to browse and claim.
*/
const SAMPLE_ITEMS = [
  {
    id: "i1",
    name: "Black Leather Wallet",
    category: "Wallet",
    description: "Black bi-fold wallet with a few cards inside. No cash.",
    location: "Cafeteria",
    date: "2026-10-18",
    reportType: "found",
    reportedBy: "u2",
    imageName: "",
    moderationStatus: "approved",
    itemStatus: "found",
    createdAt: "2026-10-18T13:30:00.000Z"
  },
  {
    id: "i2",
    name: "Blue Water Bottle",
    category: "Other",
    description: "Dark blue steel water bottle with a dented cap.",
    location: "Library",
    date: "2026-10-19",
    reportType: "found",
    reportedBy: "u2",
    imageName: "",
    moderationStatus: "approved",
    itemStatus: "found",
    createdAt: "2026-10-19T11:15:00.000Z"
  },
  {
    id: "i3",
    name: "Student ID Card",
    category: "ID Card",
    description: "University ID card. Name partially scratched.",
    location: "Main Gate",
    date: "2026-10-20",
    reportType: "found",
    reportedBy: "u2",
    imageName: "",
    moderationStatus: "pending",
    itemStatus: "found",
    createdAt: "2026-10-20T08:45:00.000Z"
  },
  {
    id: "i4",
    name: "Spiral Notebook",
    category: "Notebook",
    description: "Green spiral notebook with physics notes inside.",
    location: "Room C-204",
    date: "2026-10-17",
    reportType: "lost",
    reportedBy: "u1",
    imageName: "",
    moderationStatus: "approved",
    itemStatus: "lost",
    createdAt: "2026-10-17T15:00:00.000Z"
  },
  {
    id: "i5",
    name: "Set of Keys",
    category: "Keys",
    description: "Three keys on a red keychain with a small bell.",
    location: "Computer Lab",
    date: "2026-10-21",
    reportType: "found",
    reportedBy: "u2",
    imageName: "",
    moderationStatus: "pending",
    itemStatus: "found",
    createdAt: "2026-10-21T16:20:00.000Z"
  },
  {
    id: "i6",
    name: "Grey Hoodie",
    category: "Clothing",
    description: "Medium grey hoodie, left in the lecture hall.",
    location: "Lecture Hall A",
    date: "2026-10-15",
    reportType: "lost",
    reportedBy: "u4",
    imageName: "",
    moderationStatus: "approved",
    itemStatus: "lost",
    createdAt: "2026-10-15T12:00:00.000Z"
  }
];

/*
  SAMPLE CLAIMS
  ----------------------------------------------------------
  A claim links a STUDENT to an ITEM they believe is theirs.

  Fields:
    id          - unique id for this claim
    itemId      - the id of the item being claimed
    studentId   - the id of the student making the claim
    description - identifying information the student provides
    status      - "pending" | "approved" | "rejected"
    createdAt   - when the claim was created

  One sample pending claim is included so the admin has a claim
  to review on the "Manage Claims" page.
*/
const SAMPLE_CLAIMS = [
  {
    id: "c1",
    itemId: "i1",
    studentId: "u1",
    description: "It is my wallet. There is a blue library card and a bus pass inside.",
    status: "pending",
    createdAt: "2026-10-19T09:00:00.000Z"
  }
];

/*
  SHARED LISTS
  ----------------------------------------------------------
  These keep dropdowns consistent across the whole app, so the
  categories used in reports always match the ones used in filters.
*/
const ITEM_CATEGORIES = [
  "Wallet",
  "ID Card",
  "Keys",
  "Notebook",
  "Electronics",
  "Clothing",
  "Other"
];

const ITEM_LOCATIONS = [
  "Cafeteria",
  "Library",
  "Main Gate",
  "Computer Lab",
  "Lecture Hall A",
  "Room C-204",
  "Sports Ground",
  "Parking Area"
];
