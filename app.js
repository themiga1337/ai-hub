(() => {
  // Public Supabase client config (safe in frontend; protected by Row Level Security).
  // No PC token, guest token, private IP, wake topic, or service_role key belongs in this repository.
  const SUPABASE_URL = "https://yyftidayvdiluxezjtlm.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_R6aEYRdZ8VKZ1z7S_mv4wg_wcXvdJXb";
  const ADMIN_EMAIL = "themiga.0011@gmail.com";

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

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  function toast(msg, ms = 2600) {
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
    showAuthMsg("Não foi possível carregar o SDK de autenticação (verifique sua internet).");
    return;
  }

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

  let authMode = "login";
  let currentUser = null;
  let userTier = "pending"; // "admin" | "approved" | "pending" | "blocked"
  let hubCfg = null;
  let activeBase = "";
  let activeRouteLabel = "Desconectado";
  let activeMode = "text";
  let pollTimer = null;
  let wakeTimer = null;
  let loadedPrompts = [];
  let selectedPersonaId = "";
  let lastFrameUrl = "";

  function isAdminEmail(user) {
    return (user?.email || "").trim().toLowerCase() === ADMIN_EMAIL;
  }

  function applyRoleUI(tier) {
    userTier = tier;
    document.body.classList.remove("role-admin", "role-guest", "role-pending");
    const pill = $("rolePill");
    if (tier === "admin") {
      document.body.classList.add("role-admin");
      $("drawerTitle").textContent = "Controle do PC (Admin)";
      pill.textContent = "Admin";
      pill.className = "role-pill admin";
    } else if (tier === "approved") {
      document.body.classList.add("role-guest");
      $("drawerTitle").textContent = "Menu";
      pill.textContent = "Aprovado";
      pill.className = "role-pill approved";
    } else {
      document.body.classList.add("role-pending");
      $("drawerTitle").textContent = "Conta Pendente";
      pill.textContent = tier === "blocked" ? "Bloqueado" : "Pendente";
      pill.className = "role-pill pending";
    }
  }

  // ---------------- AUTH ----------------
  $("tabLogin").onclick = () => {
    authMode = "login";
    $("tabLogin").classList.add("active");
    $("tabSignup").classList.remove("active");
    $("authSubmit").textContent = "Entrar";
    $("authPassword").autocomplete = "current-password";
    hideAuthMsg();
  };

  $("tabSignup").onclick = () => {
    authMode = "signup";
    $("tabSignup").classList.add("active");
    $("tabLogin").classList.remove("active");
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
        if (data.session) {
          await onSignedIn(data.session.user);
        } else {
          showAuthMsg("Conta criada! Confira seu e-mail para confirmar o cadastro e depois aguarde aprovação do administrador.", true);
        }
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
      showAuthMsg("Enviamos um link de recuperação para seu e-mail.", true);
    } catch (err) {
      showAuthMsg(err?.message || "Falha ao enviar e-mail de recuperação.");
    }
  };

  async function doLogout() {
    clearInterval(pollTimer);
    clearInterval(wakeTimer);
    await sb.auth.signOut();
    currentUser = null;
    hubCfg = null;
    activeBase = "";
    lastFrameUrl = "";
    $("aiFrame").src = "about:blank";
    $("drawer").classList.add("hidden");
    $("personaDrawer").classList.add("hidden");
    $("appView").classList.add("hidden");
    $("authView").classList.remove("hidden");
    hideAuthMsg();
  }
  $("btnLogout").onclick = doLogout;

  // ---------------- TIER RESOLUTION & CONFIG ----------------
  function showOverlay(badge, title, desc, actions = []) {
    $("statusIcon").textContent = badge;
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
    // Check own request row in access_requests
    const { data: reqRow, error: reqErr } = await sb
      .from("access_requests")
      .select("user_id, email, status")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (reqErr) {
      // Table not created yet in Supabase -> stay strictly closed (pending)
      return { tier: "pending", cfg: null, missingTable: true };
    }

    if (!reqRow) {
      // Register new signup as "pending" (não verificado pelo admin)
      await sb.from("access_requests").insert({
        user_id: currentUser.id,
        email: (currentUser.email || "").trim().toLowerCase(),
        status: "pending",
      });
      return { tier: "pending", cfg: null, missingTable: false };
    }

    if (reqRow.status === "blocked") {
      return { tier: "blocked", cfg: null, missingTable: false };
    }
    if (reqRow.status !== "approved") {
      return { tier: "pending", cfg: null, missingTable: false };
    }

    // Approved user reads ONLY guest config (contains guest_token, NEVER admin token!)
    const { data: gRow, error: gErr } = await sb
      .from("hub_guest_config")
      .select("owner_id, hub_url, text_url, image_url, guest_token, wake_url, updated_at")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (gErr || !gRow) {
      return { tier: "approved", cfg: null, missingTable: false };
    }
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

  async function probeCandidate(url, token, timeoutMs = 4500) {
    if (!url || !token) return false;
    if (window.location.protocol === "https:" && url.startsWith("http://")) return false;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetch(url.replace(/\/+$/, "") + "/api/status", {
        headers: { "X-Hub-Token": token },
        signal: ctl.signal,
      });
      return r.ok;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  async function connectToPc(autoWake = false) {
    if (userTier === "pending" || userTier === "blocked") {
      activeBase = "";
      $("aiFrame").src = "about:blank";
      const isBlocked = userTier === "blocked";
      showOverlay(
        isBlocked ? "BLK" : "WAIT",
        isBlocked ? "Acesso bloqueado" : "Conta aguardando aprovação",
        isBlocked
          ? "O administrador bloqueou o acesso desta conta."
          : `Sua conta (${currentUser.email}) ainda não foi verificada pelo administrador (${ADMIN_EMAIL}). Assim que ele aprovar, você poderá usar as IAs.`,
        [
          { label: "Verificar novamente", cls: "primary-btn", onClick: () => refreshConfigAndConnect(false) },
          { label: "Sair da conta", cls: "pill-btn red", onClick: doLogout },
        ]
      );
      return;
    }

    if (!hubCfg) {
      activeBase = "";
      activeRouteLabel = "Não configurado";
      $("routeBadge").textContent = activeRouteLabel;
      if (userTier === "admin") {
        showOverlay(
          "CFG",
          "Vincule seu PC uma vez",
          "Rode vincular-supabase.bat no PC usando esta conta de admin para enviar os túneis HTTPS automaticamente, ou clique abaixo para preencher manualmente.",
          [
            {
              label: "Preencher manualmente",
              cls: "primary-btn",
              onClick: () => {
                $("drawer").classList.remove("hidden");
                $("cfgSection").open = true;
              },
            },
            { label: "Verificar novamente", cls: "pill-btn", onClick: () => refreshConfigAndConnect(false) },
          ]
        );
      } else {
        showOverlay(
          "OFF",
          "Servidor ainda não sincronizado",
          "Sua conta foi aprovada, mas o administrador ainda não publicou os links do PC no Supabase.",
          [{ label: "Verificar novamente", cls: "primary-btn", onClick: () => refreshConfigAndConnect(false) }]
        );
      }
      return;
    }

    const candidates = [
      { url: (hubCfg.hub_url || "").trim(), label: "Cloudflare HTTPS" },
      ...(userTier === "admin"
        ? [
            { url: (hubCfg.tailscale_url || "").trim(), label: "Tailscale P2P" },
            { url: (hubCfg.lan_url || "").trim(), label: "LAN Local" },
          ]
        : []),
    ].filter((c) => c.url);

    showOverlay("...", "Conectando ao PC...", "Testando túneis seguros disponíveis.");

    for (const c of candidates) {
      if (await probeCandidate(c.url, hubCfg.hub_token)) {
        activeBase = c.url.replace(/\/+$/, "");
        activeRouteLabel = c.label;
        $("routeBadge").textContent = "Conectado · " + c.label;
        hideOverlay();
        await poll();
        updateFrame(activeMode, true);
        startPolling();
        return;
      }
    }

    activeBase = "";
    activeRouteLabel = "PC offline";
    $("routeBadge").textContent = activeRouteLabel;
    $("dot").className = "dot";

    const actions = [];
    if (hubCfg.wake_url) {
      actions.push({ label: "Acordar PC", cls: "primary-btn", onClick: () => triggerWakeAndWait() });
    }
    actions.push({ label: "Tentar novamente", cls: "pill-btn", onClick: () => refreshConfigAndConnect(false) });
    if (userTier === "admin" && hubCfg.tailscale_url) {
      actions.push({
        label: "Abrir via Tailscale (direto)",
        cls: "pill-btn",
        onClick: () => window.open(`${hubCfg.tailscale_url.replace(/\/+$/, "")}/?token=${encodeURIComponent(hubCfg.hub_token)}`, "_blank"),
      });
    }

    showOverlay(
      "OFF",
      "PC desligado ou fora do túnel",
      hubCfg.wake_url
        ? "O PC ainda não respondeu. Clique em Acordar PC para ligar o Hub e esperar o novo link HTTPS."
        : "O PC está desligado no momento.",
      actions
    );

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
            "WAIT",
            "Acesso aguardando configuração do admin",
            `O administrador (${ADMIN_EMAIL}) ainda precisa colar o SQL das 3 etapas no Supabase para ativar o sistema de aprovação.`,
            [
              { label: "Verificar novamente", cls: "primary-btn", onClick: () => refreshConfigAndConnect(false) },
              { label: "Sair da conta", cls: "pill-btn red", onClick: doLogout },
            ]
          );
          return;
        }
        await connectToPc(autoWake);
      }
    } catch (err) {
      showOverlay(
        "ERR",
        "Erro ao verificar conta",
        err?.message || "Falha ao consultar o Supabase.",
        [{ label: "Tentar novamente", cls: "primary-btn", onClick: () => refreshConfigAndConnect(false) }]
      );
    }
  }

  async function triggerWakeAndWait() {
    if (!hubCfg?.wake_url) {
      toast("Wake URL não configurada.");
      return;
    }
    showOverlay("...", "Acordando o PC...", "Sinal enviado. Aguardando o túnel Cloudflare ficar pronto (até ~45s).");
    try {
      await fetch(hubCfg.wake_url, { method: "POST", body: "wake", mode: "no-cors" });
      toast("Sinal wake enviado!");
    } catch {
      toast("Falha ao enviar wake.");
    }

    clearInterval(wakeTimer);
    let tries = 0;
    wakeTimer = setInterval(async () => {
      tries += 1;
      try {
        let fresh = null;
        if (userTier === "admin") {
          fresh = await loadAdminConfig();
        } else {
          const res = await resolveGuestTierAndConfig();
          fresh = res.cfg;
        }
        if (fresh) {
          hubCfg = fresh;
          if (userTier === "admin") fillConfigForm(hubCfg);
          if (fresh.hub_url && (await probeCandidate(fresh.hub_url, fresh.hub_token, 3500))) {
            clearInterval(wakeTimer);
            activeBase = fresh.hub_url.replace(/\/+$/, "");
            activeRouteLabel = "Cloudflare HTTPS";
            $("routeBadge").textContent = "Conectado · Cloudflare HTTPS";
            hideOverlay();
            await poll();
            updateFrame(activeMode, true);
            startPolling();
            toast("PC online!");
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
    const headers = Object.assign({ "X-Hub-Token": hubCfg.hub_token }, opts.headers || {});
    let body = opts.body;
    if (body && typeof body === "object") {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    const r = await fetch(activeBase + path, { ...opts, headers, body });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
    return d;
  }

  function viewUrl(mode) {
    if (!hubCfg?.hub_token) return "";
    const tok = encodeURIComponent(hubCfg.hub_token);
    if (activeRouteLabel === "Cloudflare HTTPS") {
      const target = mode === "image" ? hubCfg.image_url : hubCfg.text_url;
      if (target) return `${target.replace(/\/+$/, "")}/?token=${tok}`;
    }
    if (activeBase && userTier === "admin") {
      try {
        const u = new URL(activeBase);
        const port = mode === "image" ? 8789 : 8788;
        return `${u.protocol}//${u.hostname}:${port}/?token=${tok}`;
      } catch {}
    }
    return "";
  }

  function updateFrame(mode, force = false) {
    activeMode = mode;
    const url = viewUrl(mode);
    if (!url) return;
    if (force || lastFrameUrl !== url) {
      lastFrameUrl = url;
      $("aiFrame").src = url;
    }
  }

  async function switchMode(mode) {
    if (userTier === "pending" || userTier === "blocked") return;
    try {
      await api("/api/ai/start", { method: "POST", body: { mode } });
      updateFrame(mode, true);
      toast(mode === "text" ? "Iniciando Texto (UI real)..." : "Iniciando Imagem (UI real)...");
      poll();
    } catch (e) {
      toast(e.message);
    }
  }

  function startPolling() {
    clearInterval(pollTimer);
    pollTimer = setInterval(poll, 3500);
  }

  async function poll() {
    if (!activeBase) return;
    try {
      const s = await api("/api/status");
      if (s.tunnels) {
        if (s.tunnels.text_url) hubCfg.text_url = s.tunnels.text_url;
        if (s.tunnels.image_url) hubCfg.image_url = s.tunnels.image_url;
        if (s.tunnels.hub_url) hubCfg.hub_url = s.tunnels.hub_url;
      }
      $("dot").className = "dot " + (s.ai.status === "loading" ? "load" : "ok");
      $("dot").title = s.ai.status === "loading" ? "Carregando modelo" : "Online";
      $("btnText").className = "tab-btn" + (s.ai.mode === "text" ? " active-text" : "");
      $("btnImage").className = "tab-btn" + (s.ai.mode === "image" ? " active-image" : "");
      const g = s.gpu;
      const vtxt = g ? `VRAM ${(g.vram_used_mb / 1024).toFixed(1)}/${(g.vram_total_mb / 1024).toFixed(0)}G · ${g.temp_c}°C` : "";
      $("stats").textContent = userTier === "admin" ? `${vtxt} · RAM ${s.ram.used_gb.toFixed(1)}G` : (s.ai.mode === "none" ? "Pronto" : s.ai.mode === "text" ? "Texto ativo" : "Imagem ativa");
      $("detailStats").textContent = `${vtxt} · RAM ${s.ram.used_gb.toFixed(1)}/${s.ram.total_gb.toFixed(0)} GB · CPU ${Math.round(s.cpu_pct)}%`;
    } catch {
      $("dot").className = "dot";
      $("dot").title = "Offline";
    }
  }

  // ---------------- PERSONAS (ADMIN) ----------------
  async function loadPersonas() {
    try {
      const d = await api("/api/prompts");
      loadedPrompts = d.prompts || [];
      const list = $("personaList");
      list.innerHTML = "";
      loadedPrompts.forEach((p) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "persona-item" + (p.active ? " active" : "");
        btn.innerHTML = `<div><b>${esc(p.label)}</b><small>${esc(p.id)}${p.active ? " · Ativa" : ""}</small></div><span style="font-size:11px;color:#9CA3AF">${p.builtin ? "Padrão" : "Custom"}</span>`;
        btn.onclick = async () => {
          selectedPersonaId = p.id;
          $("personaIdInput").value = p.id;
          $("personaContentInput").value = p.content;
          if (!p.active) {
            try {
              const r = await api("/api/prompts/select", { method: "POST", body: { id: p.id, restart: true } });
              toast(r.restarted ? `Persona '${p.label}' ativada (reiniciando chat)...` : `Persona '${p.label}' ativada!`);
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
        box.innerHTML = `<div class="muted-small">Nenhum app pesado aberto.</div>`;
        return;
      }
      d.apps.forEach((a) => {
        const row = document.createElement("div");
        row.className = "app-row";
        row.innerHTML = `<div><b>${esc(a.name)}</b><span>${a.ram_mb.toFixed(0)} MB</span></div>`;
        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "pill-btn red";
        closeBtn.textContent = "Fechar";
        closeBtn.onclick = async () => {
          try {
            const r = await api("/api/pc/clean", { method: "POST", body: { apps: [a.key] } });
            toast(`${a.name} fechado (+${r.freed_mb.toFixed(0)} MB)`);
            loadApps();
            poll();
          } catch (e) { toast(e.message); }
        };
        row.appendChild(closeBtn);
        box.appendChild(row);
      });
    } catch {}
  }

  // ---------------- ADMIN: USER APPROVAL (3 TIERS) ----------------
  async function loadUsers() {
    if (userTier !== "admin" || !currentUser) return;
    const box = $("friendsList");
    const { data, error } = await sb
      .from("access_requests")
      .select("user_id, email, status, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      box.innerHTML = `<div class="muted-small">Cole o SQL das 3 etapas no Supabase (botão abaixo) para ativar a lista de contas pendentes.</div>`;
      return;
    }
    box.innerHTML = "";
    const filtered = (data || []).filter((u) => (u.email || "").toLowerCase() !== ADMIN_EMAIL);
    if (!filtered.length) {
      box.innerHTML = `<div class="muted-small">Nenhum outro usuário registrado ainda.</div>`;
      return;
    }
    const labelMap = { pending: "Não verificado", approved: "Aprovado", blocked: "Bloqueado" };
    filtered.forEach((u) => {
      const row = document.createElement("div");
      row.className = "user-row";
      row.innerHTML = `<div class="user-row-top"><b>${esc(u.email)}</b><span class="st-tag ${esc(u.status)}">${esc(labelMap[u.status] || u.status)}</span></div>`;
      const acts = document.createElement("div");
      acts.className = "user-actions";

      if (u.status !== "approved") {
        const bOk = document.createElement("button");
        bOk.type = "button";
        bOk.className = "pill-btn";
        bOk.textContent = "Aprovar";
        bOk.onclick = () => setUserStatus(u.user_id, "approved");
        acts.appendChild(bOk);
      }
      if (u.status !== "blocked") {
        const bBlk = document.createElement("button");
        bBlk.type = "button";
        bBlk.className = "pill-btn red";
        bBlk.textContent = "Bloquear";
        bBlk.onclick = () => setUserStatus(u.user_id, "blocked");
        acts.appendChild(bBlk);
      }
      const bDel = document.createElement("button");
      bDel.type = "button";
      bDel.className = "pill-btn";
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
    toast(status === "approved" ? "Usuário aprovado!" : "Usuário bloqueado.");
    loadUsers();
  }

  // ---------------- BUTTON BINDINGS ----------------
  $("btnText").onclick = () => switchMode("text");
  $("btnImage").onclick = () => switchMode("image");
  $("btnStopAi").onclick = async () => {
    try { await api("/api/ai/stop", { method: "POST" }); toast("IAs paradas."); poll(); }
    catch (e) { toast(e.message); }
  };
  $("btnRefreshFrame").onclick = () => updateFrame(activeMode, true);
  $("btnScreen").onclick = async () => {
    try { await api("/api/pc/screen/off", { method: "POST" }); toast("Tela apagada!"); }
    catch (e) { toast(e.message); }
  };

  $("btnPersona").onclick = () => {
    selectedPersonaId = "";
    $("personaDrawer").classList.remove("hidden");
    loadPersonas();
  };
  $("btnClosePersona").onclick = () => $("personaDrawer").classList.add("hidden");
  $("personaDrawer").onclick = (e) => { if (e.target === $("personaDrawer")) $("personaDrawer").classList.add("hidden"); };
  $("btnNewPersona").onclick = () => {
    $("personaIdInput").value = "";
    $("personaContentInput").value = "";
    $("personaIdInput").focus();
  };
  $("btnSavePersona").onclick = async () => {
    const id = $("personaIdInput").value.trim();
    const content = $("personaContentInput").value.trim();
    if (!id || !content) { toast("Preencha identificador e instruções."); return; }
    try {
      await api("/api/prompts/save", { method: "POST", body: { id, content, activate: true } });
      toast("Persona salva e ativada!");
      selectedPersonaId = id;
      loadPersonas();
    } catch (e) { toast(e.message); }
  };
  $("btnDeletePersona").onclick = async () => {
    const id = $("personaIdInput").value.trim();
    if (!id) return;
    try {
      await api(`/api/prompts/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Persona removida.");
      selectedPersonaId = "";
      loadPersonas();
    } catch (e) { toast(e.message); }
  };

  $("btnPanel").onclick = () => {
    $("drawer").classList.remove("hidden");
    if (userTier === "admin") {
      if (activeBase) loadApps();
      loadUsers();
    }
  };
  $("btnCloseDrawer").onclick = () => $("drawer").classList.add("hidden");
  $("drawer").onclick = (e) => { if (e.target === $("drawer")) $("drawer").classList.add("hidden"); };

  $("actScreenOff").onclick = async () => { try { await api("/api/pc/screen/off", { method: "POST" }); toast("Tela apagada!"); } catch (e) { toast(e.message); } };
  $("actScreenOn").onclick = async () => { try { await api("/api/pc/screen/on", { method: "POST" }); toast("Tela acesa!"); } catch (e) { toast(e.message); } };
  $("actLock").onclick = async () => { try { await api("/api/pc/lock", { method: "POST" }); toast("PC bloqueado!"); } catch (e) { toast(e.message); } };
  $("actPrivacy").onclick = async () => { try { await api("/api/pc/privacy", { method: "POST" }); toast("Bloqueado + tela apagada!"); } catch (e) { toast(e.message); } };
  $("btnRefreshApps").onclick = loadApps;
  $("btnRefreshUsers").onclick = loadUsers;
  $("actCleanAll").onclick = async () => {
    try {
      const r = await api("/api/pc/clean", { method: "POST", body: { all_heavy: true } });
      const cm = $("cleanMsg");
      cm.classList.remove("hidden");
      cm.textContent = `Liberados ${r.freed_mb.toFixed(0)} MB (livre agora: ${r.ram_free_gb} GB).`;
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
    const u = viewUrl("image");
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
    toast("Configuração salva na sua conta!");
    $("drawer").classList.add("hidden");
    connectToPc(false);
  };

  $("btnCopyFriendSql").onclick = async () => {
    try {
      await navigator.clipboard.writeText(TIER_SQL);
      toast("SQL das 3 etapas copiado! Cole no SQL Editor do Supabase.");
    } catch {
      prompt("Copie o SQL abaixo:", TIER_SQL);
    }
  };

  // ---------------- BOOT ----------------
  async function onSignedIn(user) {
    currentUser = user;
    $("accountEmail").textContent = "Logado como: " + (user.email || user.id);
    $("authView").classList.add("hidden");
    $("appView").classList.remove("hidden");
    await refreshConfigAndConnect(false);
  }

  (async () => {
    const { data } = await sb.auth.getSession();
    if (data?.session?.user) {
      await onSignedIn(data.session.user);
    }
  })();
})();
