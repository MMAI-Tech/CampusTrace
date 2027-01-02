/*
  auth.js
  ----------------------------------------------------------
  Everything about accounts lives here:
    - registering a new Student or Finder
    - logging in
    - logging out
    - finding out who is currently logged in
    - a simple "role guard" that protects role-specific pages

  REMINDER (and this belongs in the documentation):
  All of these checks run in the browser. They are good enough to
  DEMONSTRATE how roles and permissions work, but they are NOT real
  security. Anyone who opens the browser's developer tools can read
  localStorage and change values. Real security needs a server.
*/

/*
  isValidEmail(email)
  ----------------------------------------------------------
  A light check that the email "looks" like an email:
  something @ something . something. It is intentionally simple
  and easy to explain - not a strict RFC-perfect validator.
*/
function isValidEmail(email) {
  // The regex means: some characters, then @, then some characters,
  // then a dot, then some characters. \s means whitespace (not allowed).
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(email);
}

function isValidPersonName(name) {
  return /^[\p{L}\p{M} ]+$/u.test(name.trim());
}

function getConfiguredAdminCredentials() {
  if (typeof CAMPUS_ADMIN_CREDENTIALS === "undefined" ||
      !CAMPUS_ADMIN_CREDENTIALS ||
      typeof CAMPUS_ADMIN_CREDENTIALS.email !== "string" ||
      typeof CAMPUS_ADMIN_CREDENTIALS.password !== "string" ||
      CAMPUS_ADMIN_CREDENTIALS.email.trim() === "" ||
      CAMPUS_ADMIN_CREDENTIALS.password === "") {
    return null;
  }
  return CAMPUS_ADMIN_CREDENTIALS;
}

/*
  findUserByEmail(email)
  ----------------------------------------------------------
  Looks through all users and returns the one whose email matches
  (ignoring upper/lower case), or null if none is found.
*/
function findUserByEmail(email) {
  const users = getUsers();
  const lowerEmail = email.trim().toLowerCase();

  for (let i = 0; i < users.length; i++) {
    if (users[i].email.toLowerCase() === lowerEmail) {
      return users[i];
    }
  }
  return null;
}

/*
  registerUser(name, email, password, role)
  ----------------------------------------------------------
  Creates a new Student or Finder account.

  Returns an object describing what happened:
    { success: true,  user: <the new user> }
    { success: false, message: "<why it failed>" }

  The caller (the register page) looks at this result and shows
  the right success or error message. Doing it this way keeps the
  validation logic here and the page code simple.
*/
function registerUser(name, email, password, role) {
  // 1. Required fields must not be empty.
  if (name.trim() === "" || email.trim() === "" || password.trim() === "") {
    return { success: false, message: "Please fill in all fields." };
  }
  if (!isValidPersonName(name)) {
    return { success: false, message: "Name can contain letters and spaces only." };
  }

  // 2. Email must look valid.
  if (!isValidEmail(email)) {
    return { success: false, message: "Please enter a valid email address." };
  }

  // 3. Password should have a minimum length (simple rule for the demo).
  if (password.length < 6) {
    return { success: false, message: "Password must be at least 6 characters." };
  }

  // Administrator accounts are configured locally and cannot be self-registered.
  if (role !== "student" && role !== "finder") {
    return { success: false, message: "Please choose Student or Finder." };
  }
  const adminCredentials = getConfiguredAdminCredentials();
  if (adminCredentials !== null &&
      email.trim().toLowerCase() === adminCredentials.email.trim().toLowerCase()) {
    return { success: false, message: "This email address is reserved for the administrator." };
  }

  // 5. The email must not already be in use.
  if (findUserByEmail(email) !== null) {
    return { success: false, message: "An account with this email already exists." };
  }

  // All checks passed - build and save the new user.
  const users = getUsers();
  const newUser = {
    id: createId("u"),
    name: name.trim(),
    email: email.trim(),
    password: password, // plain text: demo only, not secure
    role: role,
    active: true,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);
  seedShowcaseDataIfReady();

  return { success: true, user: newUser };
}

/*
  loginUser(email, password)
  ----------------------------------------------------------
  Checks the email and password against the saved users.

  Returns:
    { success: true,  user: <the user> }
    { success: false, message: "<why it failed>" }

  On success it also records the session (who is logged in).
*/
function loginUser(email, password) {
  if (email.trim() === "" || password.trim() === "") {
    return { success: false, message: "Please enter your email and password." };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const adminCredentials = getConfiguredAdminCredentials();
  if (adminCredentials !== null &&
      normalizedEmail === adminCredentials.email.trim().toLowerCase()) {
    if (adminCredentials.password !== password) {
      return { success: false, message: "Incorrect email or password." };
    }

    const users = getUsers();
    let admin = null;
    for (let i = 0; i < users.length; i++) {
      if (users[i].role === "admin") {
        admin = users[i];
        break;
      }
    }

    if (admin === null) {
      admin = {
        id: "campustrace-admin",
        name: "Administrator",
        email: normalizedEmail,
        password: password,
        role: "admin",
        active: true,
        createdAt: new Date().toISOString()
      };
      users.push(admin);
    } else {
      admin.name = "Administrator";
      admin.email = normalizedEmail;
      admin.password = password;
      admin.active = true;
    }
    saveUsers(users);
    setSession(admin.id);
    return { success: true, user: admin };
  }

  const user = findUserByEmail(normalizedEmail);

  // We give the same generic message whether the email is unknown or
  // the password is wrong. That is a small good habit: it avoids telling
  // a stranger which emails are registered.
  if (user === null || user.role === "admin" || user.password !== password) {
    return { success: false, message: "Incorrect email or password." };
  }

  // A disabled account cannot log in.
  if (user.active === false) {
    return { success: false, message: "This account has been disabled. Please contact the admin." };
  }

  // Success - remember who is logged in.
  setSession(user.id);
  return { success: true, user: user };
}

/*
  logoutUser()
  ----------------------------------------------------------
  Clears the session and sends the person back to the login page.
*/
function logoutUser() {
  clearSession();
  window.location.href = "login.html";
}

/*
  getCurrentUser()
  ----------------------------------------------------------
  Returns the full user object for whoever is logged in,
  or null if nobody is logged in (or their account vanished).
*/
function getCurrentUser() {
  const userId = getSessionUserId();
  if (userId === null) {
    return null;
  }

  const users = getUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].id === userId) {
      if (users[i].active === false) {
        clearSession();
        return null;
      }
      return users[i];
    }
  }
  return null;
}

/*
  requireRole(allowedRole)
  ----------------------------------------------------------
  A "page guard". Call this at the top of a role-specific page
  (for example requireRole("student") on the student dashboard).

  What it does:
    - If nobody is logged in, send them to the login page.
    - If the logged-in user has the wrong role, send them to their
      OWN dashboard instead.
    - Otherwise, return the user so the page can use their details.

  Again: this is a demonstration guard, not real protection.
*/
function requireRole(allowedRole) {
  const user = getCurrentUser();

  if (user === null) {
    window.location.href = "login.html";
    return null;
  }

  if (user.role !== allowedRole) {
    // Send them where they belong rather than showing an error.
    redirectToDashboard(user.role);
    return null;
  }

  return user;
}

/*
  redirectToDashboard(role)
  ----------------------------------------------------------
  Sends a user to the correct dashboard for their role.
  Used right after login, and by the page guard above.
*/
function redirectToDashboard(role) {
  if (role === "student") {
    window.location.href = "student-dashboard.html";
  } else if (role === "finder") {
    window.location.href = "finder-dashboard.html";
  } else if (role === "admin") {
    window.location.href = "admin-dashboard.html";
  } else {
    // Fallback - should not normally happen.
    window.location.href = "login.html";
  }
}
