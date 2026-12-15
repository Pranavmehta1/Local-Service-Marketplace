/**
 * LocalFix Authentication Controller
 * - Multi-role session isolation (Customer, Service Worker & Admin)
 * - Direct backend-backed signup & sign-in
 * - Full Hindi & English i18n support
 */
document.addEventListener("DOMContentLoaded", () => {
  const roleButtons          = document.querySelectorAll(".lf-role-btn");
  const tabLogin             = document.getElementById("tabLogin");
  const tabRegister          = document.getElementById("tabRegister");
  const loginForm            = document.getElementById("loginForm");
  const customerRegisterForm = document.getElementById("customerRegisterForm");
  const workerRegisterForm   = document.getElementById("workerRegisterForm");
  const loginError           = document.getElementById("loginError");

  let currentRole = "customer";
  let currentTab  = "login";

  const params = new URLSearchParams(window.location.search);
  if (params.get("role") === "worker") currentRole = "worker";
  if (params.get("mode") === "register") currentTab = "register";

  const t = (k, d) => (window.i18n ? window.i18n.t(k, d) : d);

  // ── Inline Validation Helpers ─────────────────────────────────────────────
  const showFieldError = (inputEl, msg) => {
    if (!inputEl) return;
    inputEl.classList.add("lf-input-error");
    let err = inputEl.parentElement.querySelector(".lf-field-error");
    if (!err) {
      err = document.createElement("span");
      err.className = "lf-field-error";
      inputEl.parentElement.appendChild(err);
    }
    err.textContent = msg;
  };

  const clearFieldError = (inputEl) => {
    if (!inputEl) return;
    inputEl.classList.remove("lf-input-error");
    const err = inputEl.parentElement?.querySelector(".lf-field-error");
    if (err) err.textContent = "";
  };

  const validateRequired = (fields) => {
    let valid = true;
    fields.forEach(({ el, msg }) => {
      if (!el) return;
      clearFieldError(el);
      if (!el.value.trim()) {
        showFieldError(el, msg || "This field is required.");
        valid = false;
      }
    });
    return valid;
  };

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
  const isValidPhone = (phone) => {
    const digits = String(phone || "").replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15;
  };

  // ── Role/Tab UI ───────────────────────────────────────────────────────────
  const updateRoleSpecificTexts = () => {
    const title = document.getElementById("authFormTitle");
    const desc  = document.getElementById("authFormDesc");
    const btn   = document.getElementById("loginSubmitBtn");

    if (currentTab === "login") {
      if (currentRole === "worker") {
        if (title) title.textContent = t("auth.login_worker_title", "🛠️ Service Worker Sign In");
        if (desc)  desc.textContent  = t("auth.login_worker_desc", "Log in to manage customer bookings, accept repair jobs, and check earnings.");
        if (btn) {
          btn.textContent = t("auth.btn_signin_worker", "Sign In as Service Worker");
          btn.className   = "btn w-100 py-2 fw-semibold";
          btn.style.cssText = "background:linear-gradient(135deg,#F59E0B,#D97706);color:#fff;border:none;border-radius:10px;";
        }
      } else {
        if (title) title.textContent = t("auth.login_cust_title", "👤 Customer Sign In");
        if (desc)  desc.textContent  = t("auth.login_cust_desc", "Access your home service bookings, track technician arrival, and view bills.");
        if (btn) {
          btn.textContent = t("auth.btn_signin_cust", "Sign In as Customer");
          btn.className   = "btn btn-lf-primary w-100 py-2 fw-semibold";
          btn.style.cssText = "";
        }
      }
    } else {
      if (currentRole === "worker") {
        if (title) title.textContent = t("auth.reg_worker_title", "🛠️ Join as Service Worker");
        if (desc)  desc.textContent  = t("auth.reg_worker_desc", "Apply to join LocalFix's verified worker network across your state and area.");
      } else {
        if (title) title.textContent = t("auth.reg_cust_title", "👤 Create Customer Account");
        if (desc)  desc.textContent  = t("auth.reg_cust_desc", "Register to book verified electricians, plumbers, and technicians.");
      }
    }
  };

  window.addEventListener("lf:lang-changed", () => {
    updateRoleSpecificTexts();
  });

  const applyRoleUI = () => {
    roleButtons.forEach((btn) => btn.classList.toggle("active", btn.dataset.role === currentRole));
    updateRoleSpecificTexts();
  };

  const applyTabUI = () => {
    tabLogin.classList.toggle("btn-lf-dark",    currentTab === "login");
    tabLogin.classList.toggle("btn-lf-outline", currentTab !== "login");
    tabRegister.classList.toggle("btn-lf-dark",    currentTab === "register");
    tabRegister.classList.toggle("btn-lf-outline", currentTab !== "register");

    loginForm?.classList.toggle("d-none", currentTab !== "login");
    customerRegisterForm?.classList.toggle("d-none", !(currentTab === "register" && currentRole === "customer"));
    workerRegisterForm?.classList.toggle("d-none",   !(currentTab === "register" && currentRole === "worker"));
    if (loginError) loginError.classList.add("d-none");
    updateRoleSpecificTexts();
  };

  roleButtons.forEach((btn) => {
    btn.addEventListener("click", () => { currentRole = btn.dataset.role; applyRoleUI(); applyTabUI(); });
  });
  tabLogin?.addEventListener("click",    () => { currentTab = "login";    applyTabUI(); });
  tabRegister?.addEventListener("click", () => { currentTab = "register"; applyTabUI(); });

  applyRoleUI();
  applyTabUI();

  // ── Redirect by Role ──────────────────────────────────────────────────────
  const redirectByUserRole = (user) => {
    const pendingBookingWorker = sessionStorage.getItem("redirect_to_booking");
    const isInsidePages = window.location.pathname.includes("/pages/");
    const prefix = isInsidePages ? "" : "pages/";

    if (user.role === "customer" && pendingBookingWorker) {
      sessionStorage.removeItem("redirect_to_booking");
      window.location.href = `${prefix}booking.html?worker=${pendingBookingWorker}`;
      return;
    }
    if (user.role === "admin") {
      window.location.href = `${prefix}admin-dashboard.html`;
    } else if (user.role === "worker") {
      window.location.href = `${prefix}worker-dashboard.html`;
    } else {
      window.location.href = `${prefix}customer-dashboard.html`;
    }
  };

  // ── Session Persistence Helper ────────────────────────────────────────────
  const persistAuthSession = (user, token) => {
    if (!user) return;
    user.isVerified = true;
    if (window.Storage) {
      try {
        window.Storage.setCurrentUser(user);
      } catch (_) {}
    }
    if (token) {
      localStorage.setItem("lf_token", token);
    }
  };

  // ── Login Form Submission ────────────────────────────────────────────────
  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const emailEl    = document.getElementById("loginEmail");
    const passwordEl = document.getElementById("loginPassword");

    clearFieldError(emailEl);
    clearFieldError(passwordEl);
    if (loginError) loginError.classList.add("d-none");

    if (!validateRequired([
      { el: emailEl,    msg: "Please enter your email address." },
      { el: passwordEl, msg: "Please enter your password." },
    ])) return;

    const email = emailEl.value.trim().toLowerCase();
    const password = passwordEl.value;

    const loginSubmitBtn = document.getElementById("loginSubmitBtn");
    const originalBtnText = loginSubmitBtn ? loginSubmitBtn.textContent : "Sign In";

    if (loginSubmitBtn) {
      loginSubmitBtn.disabled = true;
      loginSubmitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Signing in...';
    }

    try {
      let matchedUser = null;
      let token = null;

      // 1. Call backend API login
      if (window.LocalFixAPI) {
        try {
          const res = await window.LocalFixAPI.post("/auth/login", { email, password }, { auth: false });
          if (res.token && res.user) {
            matchedUser = res.user;
            token = res.token;
          }
        } catch (apiErr) {
          if (apiErr.status === 401 || apiErr.status === 403) {
            showFieldError(emailEl, apiErr.message || "Invalid email or password.");
            return;
          }
          if (apiErr.message && !apiErr.message.includes("Cannot connect") && !apiErr.message.includes("Network error")) {
            showFieldError(emailEl, apiErr.message);
            return;
          }
        }
      }

      // 2. Local storage offline fallback
      if (!matchedUser && window.Storage) {
        const users = window.Storage.getUsers();
        matchedUser = users.find((u) => u.email.toLowerCase() === email && u.password === password);
        if (!matchedUser) {
          showFieldError(emailEl, "Incorrect email or password. Please try again.");
          return;
        }
      }

      if (!matchedUser) {
        showFieldError(emailEl, "Unable to sign in. Please try again.");
        return;
      }

      // 3. Role mismatch checks
      if (currentRole === "worker" && matchedUser.role === "customer") {
        showFieldError(emailEl, "This email belongs to a Customer account. Please switch to 'Customer Account' above.");
        return;
      }
      if (currentRole === "customer" && matchedUser.role === "worker") {
        showFieldError(emailEl, "This email belongs to a Service Worker account. Please switch to 'Service Worker' above.");
        return;
      }

      // 4. Authenticated! Save session and redirect directly to dashboard
      persistAuthSession(matchedUser, token);
      redirectByUserRole(matchedUser);

    } catch (err) {
      showFieldError(emailEl, err.message || "Sign in failed. Please try again.");
    } finally {
      if (loginSubmitBtn) {
        loginSubmitBtn.disabled = false;
        loginSubmitBtn.textContent = originalBtnText;
      }
    }
  });

  // ── Customer Registration (Direct MongoDB Signup) ─────────────────────────
  customerRegisterForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameEl     = document.getElementById("custName");
    const emailEl    = document.getElementById("custEmail");
    const phoneEl    = document.getElementById("custPhone");
    const passwordEl = document.getElementById("custPassword");
    const stateEl    = document.getElementById("custState");
    const locationEl = document.getElementById("custLocation");
    const submitBtn  = customerRegisterForm.querySelector('button[type="submit"]');

    [nameEl, emailEl, phoneEl, passwordEl].forEach(clearFieldError);

    if (!validateRequired([
      { el: nameEl,     msg: "Full name is required." },
      { el: emailEl,    msg: "Email address is required." },
      { el: phoneEl,    msg: "Phone number is required." },
      { el: passwordEl, msg: "Password is required (min 6 chars)." },
    ])) return;

    const email = emailEl.value.trim().toLowerCase();
    const phone = phoneEl.value.trim();

    if (!isValidEmail(email)) {
      showFieldError(emailEl, "Please enter a valid email address.");
      return;
    }
    if (!isValidPhone(phone)) {
      showFieldError(phoneEl, "Please enter a valid 10-digit phone number.");
      return;
    }
    if (passwordEl && passwordEl.value.length < 6) {
      showFieldError(passwordEl, "Password must be at least 6 characters.");
      return;
    }

    const payload = {
      name:     nameEl.value.trim(),
      email,
      phone,
      password: passwordEl.value,
      state:    stateEl?.value || "Punjab",
      location: locationEl?.value.trim() || "Model Town, Ludhiana",
    };

    const originalText = submitBtn ? submitBtn.textContent : "Create Customer Account";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Creating account...';
    }

    try {
      if (!window.LocalFixAPI) throw new Error("API client is not loaded.");
      const res = await window.LocalFixAPI.post("/auth/register/customer", payload, { auth: false });
      if (!res.token || !res.user) {
        throw new Error(res.message || "Could not create account. Please try again.");
      }

      persistAuthSession(res.user, res.token);
      redirectByUserRole(res.user);
    } catch (err) {
      showFieldError(emailEl, err.message || "Could not create account. Please try again.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  });

  // ── Worker Registration (Direct MongoDB Signup) ───────────────────────────
  workerRegisterForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameEl     = document.getElementById("workerNameInput");
    const emailEl    = document.getElementById("workerEmail");
    const phoneEl    = document.getElementById("workerPhone");
    const passwordEl = document.getElementById("workerPassword");
    const categoryEl = document.getElementById("workerCategory");
    const expEl      = document.getElementById("workerExp");
    const stateEl    = document.getElementById("workerState");
    const areaEl     = document.getElementById("workerArea");
    const priceEl    = document.getElementById("workerPrice");
    const skillsEl   = document.getElementById("workerSkills");
    const submitBtn  = workerRegisterForm.querySelector('button[type="submit"]');

    [nameEl, emailEl, phoneEl, passwordEl, priceEl, areaEl].forEach(clearFieldError);

    if (!validateRequired([
      { el: nameEl,     msg: "Your full name is required." },
      { el: emailEl,    msg: "Email address is required." },
      { el: phoneEl,    msg: "Phone number is required." },
      { el: passwordEl, msg: "Password is required (min 6 chars)." },
      { el: areaEl,     msg: "Please enter your city and service area." },
      { el: priceEl,    msg: "Please enter your visit charge (₹)." },
    ])) return;

    const email = emailEl.value.trim().toLowerCase();
    const phone = phoneEl.value.trim();

    if (!isValidEmail(email)) {
      showFieldError(emailEl, "Please enter a valid email address.");
      return;
    }
    if (!isValidPhone(phone)) {
      showFieldError(phoneEl, "Please enter a valid 10-digit phone number.");
      return;
    }
    if (passwordEl && passwordEl.value.length < 6) {
      showFieldError(passwordEl, "Password must be at least 6 characters.");
      return;
    }

    const areaVal = areaEl?.value.trim() || "Model Town, Ludhiana";
    const payload = {
      name:            nameEl.value.trim(),
      email,
      phone,
      password:        passwordEl.value,
      serviceCategory: categoryEl?.value || "electrician",
      category:        categoryEl?.value || "electrician",
      experience:      expEl?.value || "1",
      state:           stateEl?.value || "Punjab",
      location:        areaVal,
      serviceArea:     areaVal,
      startingPrice:   priceEl?.value || "200",
      price:           priceEl?.value || "200",
      skills:          skillsEl?.value || "",
    };

    const originalText = submitBtn ? submitBtn.textContent : "Submit Worker Application";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Creating account...';
    }

    try {
      if (!window.LocalFixAPI) throw new Error("API client is not loaded.");
      const res = await window.LocalFixAPI.post("/auth/register/worker", payload, { auth: false });
      if (!res.token || !res.user) {
        throw new Error(res.message || "Could not create worker account. Please try again.");
      }

      persistAuthSession(res.user, res.token);
      redirectByUserRole(res.user);
    } catch (err) {
      showFieldError(emailEl, err.message || "Could not submit worker application. Please try again.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  });
});
