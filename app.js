(() => {
  const cfg = window.APP_CONFIG || {};
  const configured = cfg.SUPABASE_URL?.startsWith("https://") &&
    !cfg.SUPABASE_URL.includes("YOUR_PROJECT") &&
    cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");
  const $ = id => document.getElementById(id);
  const client = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const message = (text, type = "") => { $("message").textContent = text; $("message").className = `message ${type}`; };
  $("year").textContent = new Date().getFullYear();

  function switchView(view) {
    const signup = view === "signup";
    $("loginForm").classList.toggle("hidden", signup);
    $("signupForm").classList.toggle("hidden", !signup);
    $("loginTab").classList.toggle("active", !signup);
    $("signupTab").classList.toggle("active", signup);
    message("");
  }
  $("loginTab").addEventListener("click", () => switchView("login"));
  $("signupTab").addEventListener("click", () => switchView("signup"));
  document.querySelectorAll("[data-switch]").forEach(b => b.addEventListener("click", () => switchView(b.dataset.switch)));

  async function existingSession() {
    if (!client) return;
    const { data: { session } } = await client.auth.getSession();
    if (session) location.href = "dashboard.html";
  }
  existingSession();

  $("signupForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!client) return message("Setup required: add your Supabase URL and anon key in assets/config.js.", "error");
    const name = $("signupName").value.trim();
    const email = $("signupEmail").value.trim().toLowerCase();
    const password = $("signupPassword").value;
    if (password !== $("signupConfirm").value) return message("The passwords do not match.", "error");
    if (password.length < 8) return message("Use a password with at least 8 characters.", "error");
    const button = $("signupForm").querySelector("button[type=submit]");
    button.disabled = true; message("Creating your account…");
    const { data, error } = await client.auth.signUp({
      email, password,
      options: { data: { full_name: name } }
    });
    button.disabled = false;
    if (error) return message(error.message, "error");
    if (data.session) location.href = "dashboard.html";
    else message("Account created. Check your email to confirm your address, then sign in.", "success");
  });

  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!client) return message("Setup required: add your Supabase URL and anon key in assets/config.js.", "error");
    const email = $("loginEmail").value.trim().toLowerCase();
    const password = $("loginPassword").value;
    const button = $("loginForm").querySelector("button[type=submit]");
    button.disabled = true; message("Verifying your account…");
    try {
      const response = await fetch(`${cfg.SUPABASE_URL}/functions/v1/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": cfg.SUPABASE_ANON_KEY },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json();
      if (!response.ok || !result.session) throw new Error(result.error || "Sign-in failed. Check your details.");
      const { error } = await client.auth.setSession({
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token
      });
      if (error) throw error;
      location.href = "dashboard.html";
    } catch (err) {
      message(err.message || "Unable to sign in. Please try again.", "error");
    } finally { button.disabled = false; }
  });
})();