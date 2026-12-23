(() => {
  // Public Supabase client config (safe in frontend; protected by Row Level Security).
  // No PC token, guest token, private IP, wake topic, or service_role key belongs in this repository.
  const SUPABASE_URL = "https://yyftidayvdiluxezjtlm.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_R6aEYRdZ8VKZ1z7S_mv4wg_wcXvdJXb";
  const ADMIN_EMAIL = "themiga0011@gmail.com";

  const TIER_SQL = `-- Execute UMA VEZ no SQL Editor do Supabase (projeto ai-hub-auth).
create table if not exists public.access_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.access_requests enable row level security;
revoke all on public.access_requests from public, anon;
grant select, insert, update, delete on public.access_requests to authenticated;

drop policy if exists "access_requests_select" on public.access_requests;
create policy "access_requests_select" on public.access_requests for select to authenticated
  using ((select auth.uid()) = user_id or lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');

drop policy if exists "access_requests_insert_self" on public.access_requests;
create policy "access_requests_insert_self" on public.access_requests for insert to authenticated
  with check ((select auth.uid()) = user_id and lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), '')) and status = 'pending');

drop policy if exists "access_requests_update_admin" on public.access_requests;
create policy "access_requests_update_admin" on public.access_requests for update to authenticated
  using (lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}')
  with check (lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');

drop policy if exists "access_requests_delete_admin" on public.access_requests;
create policy "access_requests_delete_admin" on public.access_requests for delete to authenticated
  using (lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');

drop policy if exists "hub_config_select_own" on public.hub_config;
drop policy if exists "hub_config_select_member" on public.hub_config;
drop policy if exists "hub_config_select_admin" on public.hub_config;
create policy "hub_config_select_admin" on public.hub_config for select to authenticated
  using ((select auth.uid()) = user_id and lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');

drop policy if exists "hub_config_insert_own" on public.hub_config;
drop policy if exists "hub_config_insert_admin" on public.hub_config;
create policy "hub_config_insert_admin" on public.hub_config for insert to authenticated
  with check ((select auth.uid()) = user_id and lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');

drop policy if exists "hub_config_update_own" on public.hub_config;
drop policy if exists "hub_config_update_admin" on public.hub_config;
create policy "hub_config_update_admin" on public.hub_config for update to authenticated
  using ((select auth.uid()) = user_id and lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}')
  with check ((select auth.uid()) = user_id and lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');

drop policy if exists "hub_config_delete_own" on public.hub_config;
drop policy if exists "hub_config_delete_admin" on public.hub_config;
create policy "hub_config_delete_admin" on public.hub_config for delete to authenticated
  using ((select auth.uid()) = user_id and lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');

create table if not exists public.hub_guest_config (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  hub_url text not null default '',
  text_url text not null default '',
  image_url text not null default '',
  guest_token text not null default '',
  wake_url text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.hub_guest_config enable row level security;
revoke all on public.hub_guest_config from public, anon;
grant select, insert, update, delete on public.hub_guest_config to authenticated;

drop policy if exists "hub_guest_config_select" on public.hub_guest_config;
create policy "hub_guest_config_select" on public.hub_guest_config for select to authenticated
  using (lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}' or exists (select 1 from public.access_requests r where r.user_id = (select auth.uid()) and r.status = 'approved'));

drop policy if exists "hub_guest_config_write_admin" on public.hub_guest_config;
drop policy if exists "hub_guest_config_insert_admin" on public.hub_guest_config;
create policy "hub_guest_config_insert_admin" on public.hub_guest_config for insert to authenticated
  with check ((select auth.uid()) = owner_id and lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');

drop policy if exists "hub_guest_config_update_admin" on public.hub_guest_config;
create policy "hub_guest_config_update_admin" on public.hub_guest_config for update to authenticated
  using ((select auth.uid()) = owner_id and lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}')
  with check ((select auth.uid()) = owner_id and lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');

drop policy if exists "hub_guest_config_delete_admin" on public.hub_guest_config;
create policy "hub_guest_config_delete_admin" on public.hub_guest_config for delete to authenticated
  using ((select auth.uid()) = owner_id and lower(coalesce((select auth.jwt() ->> 'email'), '')) = '${ADMIN_EMAIL}');`;

  const ICONS = {
    lock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    clock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    power: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/></svg>',
    link: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    alert: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/></svg>',
    loader: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  function toast(msg, ms = 2500) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("hidden"), ms);
  }

  function showAuthMsg(msg, ok = false) {
    const el = $("authMsg");
    el.textContent = msg;
    el.className = "banner" + (ok ? " ok" : "");
  }

  function hideAuthMsg() {
    $("authMsg").classList.add("hidden");
  }

  if (!window.supabase || !window.supabase.createClient) {
    showAuthMsg("Não foi possível carregar o serviço de login. Confira sua conexão.");
    return;
  }

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

  let authMode = "login";
  let currentUser = null;
  let userTier = "pending";
  let hubCfg = null;
  let activeBase = "";
  let activeRouteLabel = "Desconectado";
  let activeMode = "none";       // "none" | "text" | "image" | "image_fast"
  let lastImageMode = "image";   // remembers last profile inside Imagem tab
  let userViewingHub = false;    // user clicked AI Hub logo to view central hub
  let pollTimer = null;
  let pollBusy = false;
  let hotSwapping = false;
  let wakeTimer = null;
  let offlineRetryTimer = null;
  let offlineRetryBusy = false;
  let pollFailCount = 0;
  let loadedPrompts = [];
  let selectedPersonaId = "";
  let lastFrameUrl = "";
  let activeMenuTab = "pc";

  function isAdminEmail(user) {
    return (user?.email || "").trim().toLowerCase() === ADMIN_EMAIL;
  }

  function setRouteStatus(text, online = false) {
    const el = $("routeBadge");
    el.textContent = text;
    el.className = "route-line" + (online ? " online" : "");
  }

  function updatePendingBadges(count) {
    const show = userTier === "admin" && count > 0;
    const nav = $("pendingNavBadge");
    const tab = $("pendingTabBadge");
    nav.textContent = String(count);
    tab.textContent = String(count);
    nav.classList.toggle("hidden", !show);
    tab.classList.toggle("hidden", !show);
  }

  function selectMenuTab(name) {
    const allowed = userTier === "admin" ? ["pc", "users", "conn", "account"] : ["conn", "account"];
    const target = allowed.includes(name) ? name : allowed[0];
    activeMenuTab = target;
    const map = {
      pc: ["mtabPc", "panelPc"],
      users: ["mtabUsers", "panelUsers"],
      conn: ["mtabConn", "panelConn"],
      account: ["mtabAccount", "panelAccount"],
    };
    Object.entries(map).forEach(([k, [tid, pid]]) => {
      const active = k === target;
      const t = $(tid);
      const p = $(pid);
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
      p.classList.toggle("hidden", !active);
    });
    if (target === "pc" && userTier === "admin" && activeBase) loadApps();
    if (target === "users" && userTier === "admin") loadUsers();
  }

  function applyRoleUI(tier) {
    userTier = tier;
    document.body.classList.remove("role-admin", "role-guest", "role-pending");
    const pill = $("rolePill");
    const roleNote = $("accountRoleNote");
    if (tier === "admin") {
      document.body.classList.add("role-admin");
      $("drawerTitle").textContent = "Painel do PC";
      pill.textContent = "Admin";
      pill.className = "role-pill admin";
      roleNote.textContent = "Acesso total ao PC e à aprovação de contas.";
      selectMenuTab(activeMenuTab);
    } else if (tier === "approved") {
      document.body.classList.add("role-guest");
      $("drawerTitle").textContent = "Menu";
      pill.textContent = "Aprovado";
      pill.className = "role-pill approved";
      roleNote.textContent = "Acesso liberado para Texto e Imagem.";
      selectMenuTab("conn");
    } else {
      document.body.classList.add("role-pending");
      $("drawerTitle").textContent = "Conta pendente";
      pill.textContent = tier === "blocked" ? "Bloqueado" : "Pendente";
      pill.className = "role-pill pending";
      roleNote.textContent = tier === "blocked"
        ? "Esta conta está bloqueada pelo administrador."
        : "Aguardando aprovação do administrador.";
      updatePendingBadges(0);
      selectMenuTab("account");
    }
  }

  function closeModal(id) {
    const el = $(id);
    el.classList.add("hidden");
    el.setAttribute("aria-hidden", "true");
  }

  function openModal(id) {
    const el = $(id);
    el.classList.remove("hidden");
    el.setAttribute("aria-hidden", "false");
  }

  // ---------------- VIEW STATE (HUB vs TEXT vs IMAGE) ----------------
  function setModeTabs(mode) {
    const isText = mode === "text";
    const isImg = mode === "image" || mode === "image_fast";
    $("btnText").classList.toggle("active", isText);
    $("btnText").setAttribute("aria-selected", isText ? "true" : "false");
    $("btnImage").classList.toggle("active", isImg);
    $("btnImage").setAttribute("aria-selected", isImg ? "true" : "false");

    // Image sub-bar shown only when inside Imagem tab
    $("imageSubbar").classList.toggle("hidden", !isImg);
    if (isImg) {
      lastImageMode = mode;
      const isFast = mode === "image_fast";
      $("btnImgQuality").classList.toggle("active", !isFast);
      $("btnImgQuality").setAttribute("aria-selected", !isFast ? "true" : "false");
      $("btnImgFast").classList.toggle("active", isFast);
      $("btnImgFast").setAttribute("aria-selected", isFast ? "true" : "false");
      $("imageModelHint").textContent = isFast ? "Z-Image-Turbo · 8 steps (~22 s)" : "FLUX.2-klein-4B Uncensored · 4 steps (~19 s)";
    }
  }

  function showHubHome() {
    $("hubHome").classList.remove("hidden");
    $("imageSubbar").classList.add("hidden");
    $("btnText").classList.remove("active");
    $("btnText").setAttribute("aria-selected", "false");
    $("btnImage").classList.remove("active");
    $("btnImage").setAttribute("aria-selected", "false");
  }

  function hideHubHome() {
    $("hubHome").classList.add("hidden");
  }

  // ---------------- AUTH ----------------
  $("tabLogin").onclick = () => {
    authMode = "login";
    $("tabLogin").classList.add("active");
    $("tabLogin").setAttribute("aria-selected", "true");
    $("tabSignup").classList.remove("active");
    $("tabSignup").setAttribute("aria-selected", "false");
    $("authSubmit").textContent = "Entrar";
    $("authPassword").autocomplete = "current-password";
    hideAuthMsg();
  };

  $("tabSignup").onclick = () => {
    authMode = "signup";
    $("tabSignup").classList.add("active");
    $("tabSignup").setAttribute("aria-selected", "true");
    $("tabLogin").classList.remove("active");
    $("tabLogin").setAttribute("aria-selected", "false");
    $("authSubmit").textContent = "Criar conta";
    $("authPassword").autocomplete = "new-password";
    hideAuthMsg();
  };

  $("authForm").onsubmit = async (e) => {
    e.preventDefault();
    hideAuthMsg();
    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;
    const btn = $("authSubmit");
    btn.disabled = true;
    try {
      if (authMode === "signup") {
        const { data, error } = await sb.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) await onSignedIn(data.session.user);
        else showAuthMsg("Conta criada. Confirme seu e-mail e aguarde a aprovação do administrador.", true);
      } else {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await onSignedIn(data.user);
      }
    } catch (err) {
      const m = err?.message || "Erro ao autenticar.";
      if (m.includes("Invalid login credentials")) showAuthMsg("E-mail ou senha incorretos.");
      else if (m.includes("Email not confirmed")) showAuthMsg("Confirme seu e-mail antes de entrar.");
      else showAuthMsg(m);
    } finally {
      btn.disabled = false;
    }
  };

  $("btnForgot").onclick = async () => {
    const email = $("authEmail").value.trim();
    if (!email) {
      showAuthMsg("Digite seu e-mail acima para receber o link de recuperação.");
      return;
    }
    try {
      const { error } = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + window.location.pathname,
      });
      if (error) throw error;
      showAuthMsg("Link de recuperação enviado para seu e-mail.", true);
    } catch (err) {
      showAuthMsg(err?.message || "Não foi possível enviar o link.");
    }
  };

  async function doLogout() {
    clearInterval(pollTimer);
    clearInterval(wakeTimer);
    stopOfflineRetry();
    await sb.auth.signOut();
    currentUser = null;
    hubCfg = null;
    activeBase = "";
    activeMode = "none";
    lastFrameUrl = "";
    updatePendingBadges(0);
    $("aiFrame").src = "about:blank";
    closeModal("drawer");
    closeModal("personaDrawer");
    $("appView").classList.add("hidden");
    $("authView").classList.remove("hidden");
    hideAuthMsg();
  }
  $("btnLogout").onclick = doLogout;

  // ---------------- TIER RESOLUTION & CONFIG ----------------
  function showOverlay(iconKey, title, desc, actions = []) {
    $("hubHome").classList.add("hidden");
    $("statusIcon").innerHTML = ICONS[iconKey] || ICONS.power;
    $("statusTitle").textContent = title;
    $("statusDesc").textContent = desc;
    const box = $("statusActions");
    box.innerHTML = "";
    actions.forEach((a) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = a.cls || "primary-btn";
      btn.textContent = a.label;
      btn.onclick = a.onClick;
      box.appendChild(btn);
    });
    $("statusCard").classList.remove("hidden");
  }

  function hideOverlay() {
    $("statusCard").classList.add("hidden");
  }

  async function loadAdminConfig() {
    const { data, error } = await sb
      .from("hub_config")
      .select("user_id, hub_url, text_url, image_url, lan_url, tailscale_url, hub_token, wake_url, updated_at")
      .eq("user_id", currentUser.id)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  }

  async function resolveGuestTierAndConfig() {
    const { data: reqRow, error: reqErr } = await sb
      .from("access_requests")
      .select("user_id, email, status")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (reqErr) return { tier: "pending", cfg: null, missingTable: true };

    if (!reqRow) {
      await sb.from("access_requests").insert({
        user_id: currentUser.id,
        email: (currentUser.email || "").trim().toLowerCase(),
        status: "pending",
      });
      return { tier: "pending", cfg: null, missingTable: false };
    }

    if (reqRow.status === "blocked") return { tier: "blocked", cfg: null, missingTable: false };
    if (reqRow.status !== "approved") return { tier: "pending", cfg: null, missingTable: false };

    const { data: gRow, error: gErr } = await sb
      .from("hub_guest_config")
      .select("owner_id, hub_url, text_url, image_url, guest_token, wake_url, updated_at")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (gErr || !gRow) return { tier: "approved", cfg: null, missingTable: false };

    return {
      tier: "approved",
      cfg: {
        user_id: gRow.owner_id,
        hub_url: gRow.hub_url || "",
        text_url: gRow.text_url || "",
        image_url: gRow.image_url || "",
        hub_token: gRow.guest_token || "",
        lan_url: "",
        tailscale_url: "",
        wake_url: gRow.wake_url || "",
      },
      missingTable: false,
    };
  }

  function fillConfigForm(cfg) {
    $("cfgHubUrl").value = cfg?.hub_url || "";
    $("cfgTextUrl").value = cfg?.text_url || "";
    $("cfgImageUrl").value = cfg?.image_url || "";
    $("cfgToken").value = cfg?.hub_token || "";
    $("cfgLanUrl").value = cfg?.lan_url || "";
    $("cfgTsUrl").value = cfg?.tailscale_url || "";
    $("cfgWakeUrl").value = cfg?.wake_url || "";
  }

  function isServeoUrl(u) {
    return Boolean(u && u.toLowerCase().includes("serveo"));
  }

  function tunnelHeaders(url, extra = {}) {
    const h = Object.assign({}, extra);
    if (isServeoUrl(url)) {
      h["serveo-skip-browser-warning"] = "1";
    }
    return h;
  }

  async function probeCandidate(url, token, timeoutMs = 15000) {
    if (!url || !token) return null;
    if (window.location.protocol === "https:" && url.startsWith("http://")) return null;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetch(url.replace(/\/+$/, "") + "/api/status", {
        headers: tunnelHeaders(url, { "X-Hub-Token": token }),
        cache: "no-store",
        signal: ctl.signal,
      });
      if (!r.ok) return null;
      return await r.json().catch(() => ({}));
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function stopOfflineRetry() {
    clearInterval(offlineRetryTimer);
    offlineRetryTimer = null;
    offlineRetryBusy = false;
  }

  function startOfflineRetry() {
    if (offlineRetryTimer || !currentUser || userTier === "pending" || userTier === "blocked") return;
    offlineRetryTimer = setInterval(async () => {
      if (activeBase || offlineRetryBusy || !currentUser || userTier === "pending" || userTier === "blocked") {
        if (activeBase) stopOfflineRetry();
        return;
      }
      offlineRetryBusy = true;
      try {
        let fresh = null;
        if (userTier === "admin") fresh = await loadAdminConfig();
        else fresh = (await resolveGuestTierAndConfig()).cfg;
        if (fresh) {
          hubCfg = fresh;
          if (userTier === "admin") fillConfigForm(hubCfg);
          const candidates = [
            { url: (fresh.hub_url || "").trim(), label: "HTTPS" },
            ...(userTier === "admin"
              ? [
                  { url: (fresh.tailscale_url || "").trim(), label: "Tailscale" },
                  { url: (fresh.lan_url || "").trim(), label: "Wi-Fi (LAN)" },
                ]
              : []),
          ].filter((c) => c.url);
          for (const c of candidates) {
            const status = await probeCandidate(c.url, fresh.hub_token, 15000);
            if (status) {
              stopOfflineRetry();
              clearInterval(wakeTimer);
              activeBase = c.url.replace(/\/+$/, "");
              activeRouteLabel = c.label;
              setRouteStatus("Conectado via " + c.label, true);
              hideOverlay();
              applyStatus(status);
              if (activeMode === "none" || userViewingHub) showHubHome();
              else {
                hideHubHome();
                updateFrame(activeMode, true);
              }
              startPolling();
              if (userTier === "admin") loadUsers();
              toast("PC reconectado automaticamente.");
              return;
            }
          }
        }
      } catch {}
      finally {
        offlineRetryBusy = false;
      }
    }, 10000);
  }

  async function connectToPc(autoWake = false) {
    if (userTier === "pending" || userTier === "blocked") {
      stopOfflineRetry();
      activeBase = "";
      $("aiFrame").src = "about:blank";
      const isBlocked = userTier === "blocked";
      showOverlay(
        isBlocked ? "lock" : "clock",
        isBlocked ? "Acesso bloqueado" : "Conta aguardando aprovação",
        isBlocked
          ? "O administrador bloqueou o acesso desta conta."
          : `A conta ${currentUser.email} está pendente. Assim que o administrador aprovar, o acesso é liberado.`,
        [
          { label: "Verificar novamente", cls: "primary-btn", onClick: () => refreshConfigAndConnect(false) },
          { label: "Sair da conta", cls: "ghost-btn danger", onClick: doLogout },
        ]
      );
      return;
    }

    if (!hubCfg) {
      activeBase = "";
      activeRouteLabel = "Não configurado";
      setRouteStatus(activeRouteLabel, false);
      if (userTier === "admin") {
        showOverlay(
          "link",
          "Vincule seu PC",
          "Rode vincular-supabase.bat no PC usando esta conta para sincronizar os links sozinho, ou preencha na aba Conexão.",
          [
            {
              label: "Abrir configuração",
              cls: "primary-btn",
              onClick: () => {
                openModal("drawer");
                selectMenuTab("conn");
                $("cfgSection").open = true;
              },
            },
            { label: "Verificar novamente", cls: "ghost-btn", onClick: () => refreshConfigAndConnect(false) },
          ]
        );
      } else {
        showOverlay(
          "power",
          "Servidor sem links",
          "Sua conta foi aprovada, mas o administrador ainda não sincronizou o PC.",
          [{ label: "Verificar novamente", cls: "primary-btn", onClick: () => refreshConfigAndConnect(false) }]
        );
      }
      return;
    }

    const candidates = [
      { url: (hubCfg.hub_url || "").trim(), label: "HTTPS" },
      ...(userTier === "admin"
        ? [
            { url: (hubCfg.tailscale_url || "").trim(), label: "Tailscale" },
            { url: (hubCfg.lan_url || "").trim(), label: "Wi-Fi (LAN)" },
          ]
        : []),
    ].filter((c) => c.url);

    showOverlay("loader", "Conectando ao PC", "Testando os endereços salvos.");

    for (const c of candidates) {
      const status = await probeCandidate(c.url, hubCfg.hub_token, 15000);
      if (status) {
        stopOfflineRetry();
        activeBase = c.url.replace(/\/+$/, "");
        activeRouteLabel = c.label;
        setRouteStatus("Conectado via " + c.label, true);
        hideOverlay();
        applyStatus(status);
        if (activeMode === "none") showHubHome();
        else {
          hideHubHome();
          updateFrame(activeMode, true);
        }
        startPolling();
        if (userTier === "admin") loadUsers();
        return;
      }
    }

    activeBase = "";
    activeRouteLabel = "PC offline";
    setRouteStatus(activeRouteLabel, false);
    $("dot").className = "status-dot";

    const actions = [];
    if (hubCfg.wake_url) {
      actions.push({ label: "Acordar PC", cls: "primary-btn", onClick: () => triggerWakeAndWait() });
    }
    actions.push({ label: "Tentar novamente", cls: "ghost-btn", onClick: () => refreshConfigAndConnect(false) });
    if (userTier === "admin" && hubCfg.tailscale_url) {
      actions.push({
        label: "Abrir via Tailscale",
        cls: "ghost-btn",
        onClick: () => window.open(`${hubCfg.tailscale_url.replace(/\/+$/, "")}/?token=${encodeURIComponent(hubCfg.hub_token)}`, "_blank", "noopener"),
      });
    }

    showOverlay(
      "power",
      "PC offline",
      hubCfg.wake_url
        ? "Tentando reconectar automaticamente a cada 12 s. Se o PC estiver desligado, clique em Acordar PC."
        : "O PC está desligado ou iniciando o túnel. Reconectando automaticamente a cada 12 s.",
      actions
    );

    startOfflineRetry();
    if (autoWake && hubCfg.wake_url) triggerWakeAndWait();
  }

  async function refreshConfigAndConnect(autoWake = false) {
    try {
      if (isAdminEmail(currentUser)) {
        applyRoleUI("admin");
        hubCfg = await loadAdminConfig();
        fillConfigForm(hubCfg);
        await connectToPc(autoWake);
      } else {
        const res = await resolveGuestTierAndConfig();
        applyRoleUI(res.tier);
        hubCfg = res.cfg;
        if (res.missingTable) {
          showOverlay(
            "clock",
            "Aguardando ativação",
            `O administrador (${ADMIN_EMAIL}) ainda precisa executar o SQL das 3 etapas no Supabase.`,
            [
              { label: "Verificar novamente", cls: "primary-btn", onClick: () => refreshConfigAndConnect(false) },
              { label: "Sair da conta", cls: "ghost-btn danger", onClick: doLogout },
            ]
          );
          return;
        }
        await connectToPc(autoWake);
      }
    } catch (err) {
      showOverlay(
        "alert",
        "Falha ao verificar conta",
        err?.message || "Erro ao consultar o Supabase.",
        [{ label: "Tentar novamente", cls: "primary-btn", onClick: () => refreshConfigAndConnect(false) }]
      );
    }
  }

  async function triggerWakeAndWait() {
    if (!hubCfg?.wake_url) {
      toast("Wake URL não configurada.");
      return;
    }
    showOverlay("loader", "Acordando o PC", "Sinal enviado. Esperando o link ficar pronto (até 45 s).");
    try {
      await fetch(hubCfg.wake_url, { method: "POST", body: "wake", mode: "no-cors" });
      toast("Sinal enviado ao PC.");
    } catch {
      toast("Falha ao enviar o sinal.");
    }

    clearInterval(wakeTimer);
    let tries = 0;
    wakeTimer = setInterval(async () => {
      tries += 1;
      try {
        let fresh = null;
        if (userTier === "admin") fresh = await loadAdminConfig();
        else fresh = (await resolveGuestTierAndConfig()).cfg;
        if (fresh) {
          hubCfg = fresh;
          if (userTier === "admin") fillConfigForm(hubCfg);
          const status = fresh.hub_url ? await probeCandidate(fresh.hub_url, fresh.hub_token, 15000) : null;
          if (status) {
            clearInterval(wakeTimer);
            stopOfflineRetry();
            activeBase = fresh.hub_url.replace(/\/+$/, "");
            activeRouteLabel = "HTTPS";
            setRouteStatus("Conectado via HTTPS", true);
            hideOverlay();
            applyStatus(status);
            if (activeMode === "none") showHubHome();
            else {
              hideHubHome();
              updateFrame(activeMode, true);
            }
            startPolling();
            toast("PC online.");
            return;
          }
        }
      } catch {}
      if (tries >= 14) {
        clearInterval(wakeTimer);
        connectToPc(false);
      }
    }, 3500);
  }

  // ---------------- PC API ----------------
  async function api(path, opts = {}) {
    if (!activeBase || !hubCfg?.hub_token) throw new Error("PC desconectado.");
    const headers = tunnelHeaders(activeBase, Object.assign({ "X-Hub-Token": hubCfg.hub_token }, opts.headers || {}));
    let body = opts.body;
    if (body && typeof body === "object") {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    const timeoutMs = opts.timeoutMs || 15000;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetch(activeBase + path, {
        ...opts,
        headers,
        body,
        cache: "no-store",
        signal: ctl.signal,
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      return d;
    } finally {
      clearTimeout(timer);
    }
  }

  function viewUrl(mode) {
    if (!hubCfg?.hub_token) return "";
    const tok = encodeURIComponent(hubCfg.hub_token);
    const isImg = mode === "image" || mode === "image_fast";
    if (activeRouteLabel === "HTTPS" || activeRouteLabel === "Cloudflare HTTPS" || activeRouteLabel === "Tailscale Funnel") {
      const base = activeBase || (hubCfg.hub_url || (isImg ? hubCfg.image_url : hubCfg.text_url) || "").replace(/\/+$/, "");
      if (base) {
        const skip = isServeoUrl(base) ? "&serveo-skip-browser-warning=true" : "";
        return `${base}/?token=${tok}&m=${encodeURIComponent(mode)}${skip}`;
      }
    }
    if (activeBase && userTier === "admin") {
      try {
        const u = new URL(activeBase);
        const port = isImg ? 8789 : 8788;
        return `${u.protocol}//${u.hostname}:${port}/?token=${tok}`;
      } catch {}
    }
    return "";
  }

  function updateFrame(mode, force = false) {
    activeMode = mode;
    setModeTabs(mode);
    const url = viewUrl(mode);
    if (!url) return;
    if (isServeoUrl(activeBase)) {
      $("aiFrame").src = "about:blank";
      lastFrameUrl = "";
      showOverlay(
        "loader",
        "Aguardando túnel embutido",
        "O PC já está online e o modelo foi iniciado. O túnel Cloudflare (sem aviso) entra sozinho em alguns minutos — ou abra direto em uma aba agora sem nenhum aviso.",
        [
          {
            label: "Abrir agora em nova aba",
            cls: "primary-btn",
            onClick: () => {
              const u = viewUrl(mode);
              if (u) window.open(u, "_blank", "noopener");
            },
          },
          {
            label: "Voltar ao Hub",
            cls: "ghost-btn",
            onClick: () => {
              userViewingHub = true;
              hideOverlay();
              showHubHome();
            },
          },
        ]
      );
      return;
    }
    hideOverlay();
    if (force || lastFrameUrl !== url) {
      lastFrameUrl = url;
      const finalUrl = force ? `${url}${url.includes("?") ? "&" : "?"}_r=${Date.now()}` : url;
      $("aiFrame").src = finalUrl;
    }
  }

  async function switchMode(mode) {
    if (userTier === "pending" || userTier === "blocked") return;
    try {
      userViewingHub = false;
      hideHubHome();
      await api("/api/ai/start", { method: "POST", body: { mode } });
      updateFrame(mode, true);
      toast(
        mode === "text"
          ? "Iniciando Texto."
          : mode === "image_fast"
            ? "Iniciando Z-Image-Turbo (~22 s)."
            : "Iniciando FLUX.2-klein-4B (edição)."
      );
      poll();
    } catch (e) {
      toast(e.message);
    }
  }

  function startPolling() {
    clearInterval(pollTimer);
    pollTimer = setInterval(poll, 6000);
  }

  function applyStatus(s) {
    if (!s || !s.ai) return;
    if (s.tunnels && s.tunnels.hub_url) {
      const nextUrl = s.tunnels.hub_url.replace(/\/+$/, "");
      hubCfg.hub_url = nextUrl;
      hubCfg.text_url = nextUrl;
      hubCfg.image_url = nextUrl;
      if (
        nextUrl.startsWith("https://") &&
        activeBase &&
        nextUrl !== activeBase &&
        !hotSwapping &&
        hubCfg.hub_token
      ) {
        hotSwapping = true;
        probeCandidate(nextUrl, hubCfg.hub_token, 10000)
          .then((ok) => {
            if (!ok) return;
            const prevBase = activeBase;
            activeBase = nextUrl;
            activeRouteLabel = nextUrl.includes(".ts.net")
              ? "Tailscale Funnel"
              : nextUrl.includes("trycloudflare")
                ? "Cloudflare HTTPS"
                : "HTTPS";
            setRouteStatus("Conectado via " + activeRouteLabel, true);
            if (activeMode !== "none" && !userViewingHub && isServeoUrl(prevBase) && !isServeoUrl(nextUrl)) {
              hideOverlay();
              updateFrame(activeMode, true);
              toast("Túnel embutido pronto.");
            } else if (activeMode !== "none" && lastFrameUrl) {
              lastFrameUrl = "";
            }
          })
          .finally(() => { hotSwapping = false; });
      }
    }
    const mode = s.ai.mode || "none";
    activeMode = mode;
    const isRunning = mode !== "none" && s.ai.status !== "stopped";
    $("dot").className = "status-dot " + (s.ai.status === "loading" ? "load" : "ok");
    $("dot").title = s.ai.status === "loading" ? "Carregando modelo" : "Online";
    $("btnStopAi").classList.toggle("hidden", !isRunning || userTier !== "admin");

    if (!isRunning || userViewingHub) {
      if (activeBase) hideOverlay();
      showHubHome();
    } else {
      hideHubHome();
      setModeTabs(mode);
    }
    pollFailCount = 0;

    const g = s.gpu;
    if (userTier === "admin") {
      $("stats").textContent = g
        ? `VRAM ${(g.vram_used_mb / 1024).toFixed(1)}/${(g.vram_total_mb / 1024).toFixed(0)} GB  RAM ${s.ram.used_gb.toFixed(1)} GB`
        : `RAM ${s.ram.used_gb.toFixed(1)} GB`;
      $("hubStatusLine").textContent = g
        ? `Online via ${activeRouteLabel}  |  VRAM ${(g.vram_used_mb / 1024).toFixed(1)}/${(g.vram_total_mb / 1024).toFixed(0)} GB  |  RAM ${s.ram.used_gb.toFixed(1)}/${s.ram.total_gb.toFixed(0)} GB  |  ${g.temp_c} °C`
        : `Online via ${activeRouteLabel}  |  RAM ${s.ram.used_gb.toFixed(1)}/${s.ram.total_gb.toFixed(0)} GB`;
    } else {
      const label = mode === "none" ? "Nenhum modelo ativo" : mode === "text" ? "Texto ativo" : mode === "image_fast" ? "Imagem rápida" : "Edição ativa";
      $("stats").textContent = label;
      $("hubStatusLine").textContent = `Conectado  |  ${label}`;
    }

    $("metricVram").textContent = g ? `${(g.vram_used_mb / 1024).toFixed(1)}/${(g.vram_total_mb / 1024).toFixed(0)} GB` : "--";
    $("metricRam").textContent = `${s.ram.used_gb.toFixed(1)}/${s.ram.total_gb.toFixed(0)} GB`;
    $("metricCpu").textContent = `${Math.round(s.cpu_pct)}%`;
    $("metricTemp").textContent = g ? `${g.temp_c} °C` : "--";
    $("detailStats").textContent = `VRAM ${$("metricVram").textContent}, RAM ${$("metricRam").textContent}, CPU ${$("metricCpu").textContent}`;
  }

  async function poll() {
    if (!activeBase || pollBusy) return;
    pollBusy = true;
    try {
      const s = await api("/api/status");
      applyStatus(s);
    } catch {
      $("dot").className = "status-dot";
      $("dot").title = "Desconectado";
      pollFailCount += 1;
      if (pollFailCount >= 2 && userTier !== "pending" && userTier !== "blocked") {
        pollFailCount = 0;
        refreshConfigAndConnect(false);
      }
    } finally {
      pollBusy = false;
    }
  }

  // ---------------- INSTRUCTIONS (ADMIN) ----------------
  async function loadPersonas() {
    try {
      const d = await api("/api/prompts");
      loadedPrompts = d.prompts || [];
      const list = $("personaList");
      list.innerHTML = "";
      loadedPrompts.forEach((p) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "preset-item" + (p.active ? " active" : "");
        btn.innerHTML = `<div><b>${esc(p.label)}</b><small>${esc(p.id)}</small></div><span class="preset-meta">${p.active ? ICONS.check : (p.builtin ? "Padrão" : "Custom")}</span>`;
        btn.onclick = async () => {
          selectedPersonaId = p.id;
          $("personaIdInput").value = p.id;
          $("personaContentInput").value = p.content;
          if (!p.active) {
            try {
              const r = await api("/api/prompts/select", { method: "POST", body: { id: p.id, restart: true } });
              toast(r.restarted ? `Preset ${p.label} ativado (reiniciando chat).` : `Preset ${p.label} ativado.`);
              loadPersonas();
            } catch (e) { toast(e.message); }
          }
        };
        list.appendChild(btn);
        if (!selectedPersonaId && p.active) {
          selectedPersonaId = p.id;
          $("personaIdInput").value = p.id;
          $("personaContentInput").value = p.content;
        }
      });
    } catch (e) {
      toast(e.message);
    }
  }

  // ---------------- APPS (ADMIN) ----------------
  async function loadApps() {
    if (userTier !== "admin") return;
    try {
      const d = await api("/api/pc/apps");
      const box = $("appsBox");
      box.innerHTML = "";
      if (!d.apps?.length) {
        box.innerHTML = `<div class="helper-text">Nenhum app pesado aberto.</div>`;
        return;
      }
      d.apps.forEach((a) => {
        const row = document.createElement("div");
        row.className = "app-row";
        row.innerHTML = `<div><b>${esc(a.name)}</b><span>${a.ram_mb.toFixed(0)} MB</span></div>`;
        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "ghost-btn danger";
        closeBtn.textContent = "Fechar";
        closeBtn.onclick = async () => {
          try {
            const r = await api("/api/pc/clean", { method: "POST", body: { apps: [a.key] } });
            toast(`${a.name} fechado (+${r.freed_mb.toFixed(0)} MB).`);
            loadApps();
            poll();
          } catch (e) { toast(e.message); }
        };
        row.appendChild(closeBtn);
        box.appendChild(row);
      });
    } catch {}
  }

  // ---------------- USERS (ADMIN) ----------------
  async function loadUsers() {
    if (userTier !== "admin" || !currentUser) return;
    const box = $("friendsList");
    const { data, error } = await sb
      .from("access_requests")
      .select("user_id, email, status, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      box.innerHTML = `<div class="helper-text">Execute o SQL das 3 etapas no Supabase para ver as contas registradas.</div>`;
      return;
    }
    box.innerHTML = "";
    const filtered = (data || []).filter((u) => (u.email || "").toLowerCase() !== ADMIN_EMAIL);
    const pendingCount = filtered.filter((u) => u.status === "pending").length;
    updatePendingBadges(pendingCount);

    if (!filtered.length) {
      box.innerHTML = `<div class="helper-text">Nenhuma outra conta criada ainda.</div>`;
      return;
    }
    const labelMap = { pending: "Pendente", approved: "Aprovado", blocked: "Bloqueado" };
    filtered.forEach((u) => {
      const row = document.createElement("div");
      row.className = "user-row";
      row.innerHTML = `<div class="user-row-top"><b>${esc(u.email)}</b><span class="st-tag ${esc(u.status)}">${esc(labelMap[u.status] || u.status)}</span></div>`;
      const acts = document.createElement("div");
      acts.className = "user-actions";

      if (u.status !== "approved") {
        const bOk = document.createElement("button");
        bOk.type = "button";
        bOk.className = "ghost-btn";
        bOk.textContent = "Aprovar";
        bOk.onclick = () => setUserStatus(u.user_id, "approved");
        acts.appendChild(bOk);
      }
      if (u.status !== "blocked") {
        const bBlk = document.createElement("button");
        bBlk.type = "button";
        bBlk.className = "ghost-btn danger";
        bBlk.textContent = "Bloquear";
        bBlk.onclick = () => setUserStatus(u.user_id, "blocked");
        acts.appendChild(bBlk);
      }
      const bDel = document.createElement("button");
      bDel.type = "button";
      bDel.className = "ghost-btn";
      bDel.textContent = "Remover";
      bDel.onclick = async () => {
        const { error: de } = await sb.from("access_requests").delete().eq("user_id", u.user_id);
        if (de) toast(de.message);
        else { toast("Registro removido."); loadUsers(); }
      };
      acts.appendChild(bDel);

      row.appendChild(acts);
      box.appendChild(row);
    });
  }

  async function setUserStatus(userId, status) {
    const { error } = await sb
      .from("access_requests")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("user_id", userId);
    if (error) {
      toast("Erro: " + error.message);
      return;
    }
    toast(status === "approved" ? "Usuário aprovado." : "Usuário bloqueado.");
    loadUsers();
  }

  // ---------------- EVENTS ----------------
  $("btnHome").onclick = () => {
    userViewingHub = true;
    showHubHome();
  };
  $("btnText").onclick = () => switchMode("text");
  $("btnImage").onclick = () => switchMode(lastImageMode);
  $("btnImgQuality").onclick = () => switchMode("image");
  $("btnImgFast").onclick = () => switchMode("image_fast");

  $("hubStartText").onclick = () => switchMode("text");
  $("hubStartImage").onclick = () => switchMode("image");
  $("hubStartFast").onclick = () => switchMode("image_fast");
  $("hubOpenMenu").onclick = () => {
    openModal("drawer");
    if (userTier === "admin") {
      selectMenuTab(activeMenuTab);
      if (activeBase) loadApps();
      loadUsers();
    }
  };

  $("btnStopAi").onclick = async () => {
    try {
      await api("/api/ai/stop", { method: "POST" });
      activeMode = "none";
      userViewingHub = false;
      lastFrameUrl = "";
      $("aiFrame").src = "about:blank";
      showHubHome();
      toast("Modelo parado.");
      poll();
    } catch (e) { toast(e.message); }
  };

  $("btnRefreshFrame").onclick = () => {
    if (!activeBase || activeMode === "none" || userViewingHub) {
      if (!activeBase) refreshConfigAndConnect(false);
      else poll();
    } else {
      updateFrame(activeMode, true);
    }
  };

  $("btnPersona").onclick = () => {
    selectedPersonaId = "";
    openModal("personaDrawer");
    loadPersonas();
  };
  $("btnClosePersona").onclick = () => closeModal("personaDrawer");
  $("personaDrawer").onclick = (e) => { if (e.target === $("personaDrawer")) closeModal("personaDrawer"); };
  $("btnNewPersona").onclick = () => {
    $("personaIdInput").value = "";
    $("personaContentInput").value = "";
    $("personaIdInput").focus();
  };
  $("btnSavePersona").onclick = async () => {
    const id = $("personaIdInput").value.trim();
    const content = $("personaContentInput").value.trim();
    if (!id) { toast("Preencha o identificador."); return; }
    if (id.toLowerCase() !== "nenhum" && !content) { toast("Escreva as instruções ou use o preset nenhum."); return; }
    try {
      await api("/api/prompts/save", { method: "POST", body: { id, content, activate: true } });
      toast("Preset salvo e ativado.");
      selectedPersonaId = id;
      loadPersonas();
    } catch (e) { toast(e.message); }
  };
  $("btnDeletePersona").onclick = async () => {
    const id = $("personaIdInput").value.trim();
    if (!id) return;
    try {
      await api(`/api/prompts/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Preset removido.");
      selectedPersonaId = "";
      loadPersonas();
    } catch (e) { toast(e.message); }
  };

  $("btnPanel").onclick = () => {
    openModal("drawer");
    if (userTier === "admin") {
      selectMenuTab(activeMenuTab);
      if (activeBase) loadApps();
      loadUsers();
    } else {
      selectMenuTab("conn");
    }
  };
  $("btnCloseDrawer").onclick = () => closeModal("drawer");
  $("drawer").onclick = (e) => { if (e.target === $("drawer")) closeModal("drawer"); };

  document.querySelectorAll(".modal-tab").forEach((btn) => {
    btn.onclick = () => selectMenuTab(btn.dataset.tab);
    btn.onkeydown = (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const visible = [...document.querySelectorAll(".modal-tab")].filter((el) => el.offsetParent !== null);
      const idx = visible.indexOf(btn);
      if (idx < 0) return;
      const next = visible[(idx + (e.key === "ArrowRight" ? 1 : visible.length - 1)) % visible.length];
      next.focus();
      selectMenuTab(next.dataset.tab);
    };
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("drawer").classList.contains("hidden")) closeModal("drawer");
      if (!$("personaDrawer").classList.contains("hidden")) closeModal("personaDrawer");
    }
  });

  $("actLock").onclick = async () => { try { await api("/api/pc/lock", { method: "POST" }); toast("PC bloqueado."); } catch (e) { toast(e.message); } };
  $("btnRefreshApps").onclick = loadApps;
  $("btnRefreshUsers").onclick = loadUsers;
  $("actCleanAll").onclick = async () => {
    try {
      const r = await api("/api/pc/clean", { method: "POST", body: { all_heavy: true } });
      const cm = $("cleanMsg");
      cm.classList.remove("hidden");
      cm.textContent = `${r.freed_mb.toFixed(0)} MB liberados (${r.ram_free_gb} GB livres).`;
      loadApps();
      poll();
    } catch (e) { toast(e.message); }
  };

  $("openTextTab").onclick = () => {
    const u = viewUrl("text");
    if (u) window.open(u, "_blank", "noopener");
    else toast("Link de Texto indisponível.");
  };
  $("openImgTab").onclick = () => {
    const u = viewUrl(lastImageMode);
    if (u) window.open(u, "_blank", "noopener");
    else toast("Link de Imagem indisponível.");
  };
  $("openLanBtn").onclick = () => {
    if (hubCfg?.lan_url && hubCfg?.hub_token) {
      window.open(`${hubCfg.lan_url.replace(/\/+$/, "")}/?token=${encodeURIComponent(hubCfg.hub_token)}`, "_blank", "noopener");
    } else toast("URL LAN não configurada.");
  };
  $("openTsBtn").onclick = () => {
    if (hubCfg?.tailscale_url && hubCfg?.hub_token) {
      window.open(`${hubCfg.tailscale_url.replace(/\/+$/, "")}/?token=${encodeURIComponent(hubCfg.hub_token)}`, "_blank", "noopener");
    } else toast("URL Tailscale não configurada.");
  };

  $("btnWakePc").onclick = triggerWakeAndWait;

  $("btnSaveCfg").onclick = async () => {
    if (userTier !== "admin" || !currentUser) return;
    const row = {
      user_id: currentUser.id,
      hub_url: $("cfgHubUrl").value.trim(),
      text_url: $("cfgTextUrl").value.trim(),
      image_url: $("cfgImageUrl").value.trim(),
      hub_token: $("cfgToken").value.trim(),
      lan_url: $("cfgLanUrl").value.trim(),
      tailscale_url: $("cfgTsUrl").value.trim(),
      wake_url: $("cfgWakeUrl").value.trim(),
      updated_at: new Date().toISOString(),
    };
    const { error } = await sb.from("hub_config").upsert(row, { onConflict: "user_id" });
    if (error) { toast("Erro ao salvar: " + error.message); return; }
    hubCfg = row;
    toast("Configuração salva.");
    closeModal("drawer");
    connectToPc(false);
  };

  $("btnCopyFriendSql").onclick = async () => {
    try {
      await navigator.clipboard.writeText(TIER_SQL);
      toast("SQL copiado.");
    } catch {
      prompt("Copie o SQL abaixo:", TIER_SQL);
    }
  };

  // ---------------- BOOT ----------------
  async function onSignedIn(user) {
    currentUser = user;
    $("accountEmail").textContent = user.email || user.id;
    $("authView").classList.add("hidden");
    $("appView").classList.remove("hidden");
    await refreshConfigAndConnect(false);
  }

  (async () => {
    const { data } = await sb.auth.getSession();
    if (data?.session?.user) await onSignedIn(data.session.user);
  })();

  // Auto-reconnect immediately when user returns to the tab or regains network.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && currentUser && userTier !== "pending" && userTier !== "blocked") {
      if (!activeBase) refreshConfigAndConnect(false);
      else poll();
    }
  });
  window.addEventListener("online", () => {
    if (currentUser && userTier !== "pending" && userTier !== "blocked" && !activeBase) {
      refreshConfigAndConnect(false);
    }
  });
})();
