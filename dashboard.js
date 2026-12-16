(() => {
  const cfg = window.APP_CONFIG;
  const client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const $ = id => document.getElementById(id);
  $("year").textContent = new Date().getFullYear();
  async function init() {
    const { data: { session } } = await client.auth.getSession();
    if (!session) return location.replace("index.html");
    const { data: profile } = await client.from("profiles").select("full_name").eq("id", session.user.id).maybeSingle();
    $("welcomeName").textContent = `Welcome, ${profile?.full_name || session.user.user_metadata?.full_name || "there"}`;
    $("userEmail").textContent = session.user.email || "";
    const { data: role } = await client.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
    if (role?.role === "admin") $("roleLabel").textContent = "Administrator";
  }
  $("logoutBtn").addEventListener("click", async () => { await client.auth.signOut(); location.replace("index.html"); });
  init();
})();