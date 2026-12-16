(() => {
  const cfg = window.APP_CONFIG || {};
  const client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const $ = id => document.getElementById(id);
  $("year").textContent = new Date().getFullYear();
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const date = value => value ? new Date(value).toLocaleString() : "—";
  const notice = (text, type="") => { $("adminMessage").textContent = text; $("adminMessage").className = `message ${type}`; };

  async function load() {
    notice("Loading admin data…");
    const { data: { session }, error: sessionError } = await client.auth.getSession();
    if (sessionError || !session) return location.replace("index.html");

    // The existing database uses profiles.role (not a separate user_roles table).
    const { data: profile, error: roleError } = await client
      .from("profiles").select("role").eq("id", session.user.id).maybeSingle();
    if (roleError || profile?.role !== "admin") {
      notice("Access denied. This account is not authorized to view the admin console.", "error");
      setTimeout(() => location.replace("dashboard.html"), 2200);
      return;
    }

    const [attemptsRes, profilesRes] = await Promise.all([
      client.from("login_attempts").select("id,email,success,created_at,failure_reason,ip_address,user_agent").order("created_at", { ascending: false }).limit(100),
      client.from("profiles").select("id,full_name,email,created_at").order("created_at", { ascending: false }).limit(100)
    ]);
    if (attemptsRes.error || profilesRes.error) {
      console.error(attemptsRes.error || profilesRes.error);
      notice("Could not load records. Check the database migration and RLS policies.", "error");
      return;
    }
    const attempts = attemptsRes.data || [], profiles = profilesRes.data || [];
    $("totalUsers").textContent = profiles.length;
    $("successCount").textContent = attempts.filter(x => x.success).length;
    $("failedCount").textContent = attempts.filter(x => !x.success).length;
    $("attemptRows").innerHTML = attempts.length ? attempts.map(x => {
      const detail = x.success ? "Password sign-in" : (x.failure_reason || "Sign-in failed");
      return `<tr><td>${esc(date(x.created_at))}</td><td>${esc(x.email)}</td><td><span class="result ${x.success ? "ok" : "bad"}">${x.success ? "SUCCESS" : "FAILED"}</span></td><td>${esc(detail)}</td></tr>`;
    }).join("") : '<tr><td colspan="4" class="empty">No login attempts recorded yet.</td></tr>';
    $("userRows").innerHTML = profiles.length ? profiles.map(x => `<tr><td>${esc(x.full_name || "—")}</td><td>${esc(x.email)}</td><td>${esc(date(x.created_at))}</td></tr>`).join("") : '<tr><td colspan="3" class="empty">No registered accounts yet.</td></tr>';
    notice("Admin data updated.", "success");
  }
  $("refreshBtn").addEventListener("click", load);
  $("logoutBtn").addEventListener("click", async () => { await client.auth.signOut(); location.replace("index.html"); });
  load();
})();
