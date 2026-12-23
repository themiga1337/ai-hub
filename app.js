(() => {
  // Public Supabase client config (safe in frontend; protected by Row Level Security).
  // No PC token, private IP, wake topic, or service_role key belongs in this repository.
  const SUPABASE_URL = "https://yyftidayvdiluxezjtlm.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_R6aEYRdZ8VKZ1z7S_mv4wg_wcXvdJXb";

  const FRIEND_SQL = `drop policy if exists "hub_config_select_member" on public.hub_config;
create policy "hub_config_select_member" on public.hub_config
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.pc_access a
      where a.owner_id = hub_config.user_id
        and lower(a.member_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    )
  );`;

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
    showAuthMsg("Não foi possível carregar o SDK de autenticação (verifique sua internet).");
    return;
  }

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

  let authMode = "login";
  let currentUser = null;
  let hubCfg = null;
  let activeBase = "";
  let activeRouteLabel = "Desconectado";
  let activeMode = "text";
  let pollTimer = null;
  let wakeTimer = null;
  let loadedPrompts = [];
  let selectedPersonaId = "";
  let lastFrameUrl = "";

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
          showAuthMsg("Conta criada! Confira seu e-mail para confirmar o cadastro antes de entrar.", true);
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

  $("btnLogout").onclick = async () => {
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
  };

  // ---------------- CONFIG & ROUTING ----------------
  async function loadHubConfig() {
    // No explicit eq("user_id", ...) so invited friends also receive owner's row when RLS member policy is active.
    const { data, error } = await sb
      .from("hub_config")
      .select("user_id, hub_url, text_url, image_url, lan_url, tailscale_url, hub_token, wake_url, updated_at")
      .order("updated_at", { ascending: false })
      .limit(1);

    if (error) throw error;
    if (!data || !data.length) return null;
    // Prefer own row if multiple ever appear
    const own = data.find((r) => r.user_id === currentUser.id);
    return own || data[0];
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

  function isOwner() {
    return !hubCfg || hubCfg.user_id === currentUser?.id;
  }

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

  async function probeCandidate(url, token, timeoutMs = 4500) {
    if (!url || !token) return false;
    // Browsers block mixed-content HTTP fetches from HTTPS pages (GitHub Pages).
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
    if (!hubCfg) {
      activeBase = "";
      activeRouteLabel = "Não configurado";
      $("routeBadge").textContent = activeRouteLabel;
      showOverlay(
        "CFG",
        "Vincule seu PC uma vez",
        "Nenhum PC foi vinculado a esta conta ainda. Rode vincular-supabase.bat no PC para enviar os túneis HTTPS automaticamente, ou clique abaixo para preencher manualmente.",
        [
          {
            label: "Preencher manualmente",
            cls: "primary-btn",
            onClick: () => {
              $("drawer").classList.remove("hidden");
              document.querySelector(".config-details").open = true;
            },
          },
          {
            label: "Verificar novamente",
            cls: "pill-btn",
            onClick: () => refreshConfigAndConnect(false),
          },
        ]
      );
      return;
    }

    const candidates = [
      { url: (hubCfg.hub_url || "").trim(), label: "Cloudflare HTTPS" },
      { url: (hubCfg.tailscale_url || "").trim(), label: "Tailscale P2P" },
      { url: (hubCfg.lan_url || "").trim(), label: "LAN Local" },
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

    // Offline / unreachable
    activeBase = "";
    activeRouteLabel = "PC offline";
    $("routeBadge").textContent = activeRouteLabel;
    $("dot").className = "dot";

    const actions = [];
    if (hubCfg.wake_url) {
      actions.push({
        label: "Acordar PC",
        cls: "primary-btn",
        onClick: () => triggerWakeAndWait(),
      });
    }
    actions.push({
      label: "Tentar novamente",
      cls: "pill-btn",
      onClick: () => refreshConfigAndConnect(false),
    });
    if (hubCfg.tailscale_url) {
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
        : "Inicie o Hub (iniciar-hub.bat) no PC e clique em Tentar novamente.",
      actions
    );

    if (autoWake && hubCfg.wake_url) {
      triggerWakeAndWait();
    }
  }

  async function refreshConfigAndConnect(autoWake = false) {
    try {
      hubCfg = await loadHubConfig();
      fillConfigForm(hubCfg);
      $("friendsSection").classList.toggle("hidden", !isOwner());
      await connectToPc(autoWake);
    } catch (err) {
      showOverlay(
        "ERR",
        "Erro ao ler configuração",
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
        const fresh = await loadHubConfig();
        if (fresh) {
          hubCfg = fresh;
          fillConfigForm(hubCfg);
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
    if (!activeBase || !hubCfg?.hub_token) {
      throw new Error("PC desconectado.");
    }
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
    if (activeBase) {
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
      $("stats").textContent = `${vtxt} · RAM ${s.ram.used_gb.toFixed(1)}G`;
      $("detailStats").textContent = `${vtxt} · RAM ${s.ram.used_gb.toFixed(1)}/${s.ram.total_gb.toFixed(0)} GB · CPU ${Math.round(s.cpu_pct)}%`;
    } catch {
      $("dot").className = "dot";
      $("dot").title = "Offline";
    }
  }

  // ---------------- PERSONAS ----------------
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

  // ---------------- APPS ----------------
  async function loadApps() {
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

  // ---------------- FRIENDS (pc_access) ----------------
  async function loadFriends() {
    if (!isOwner() || !currentUser) return;
    const { data, error } = await sb
      .from("pc_access")
      .select("id, member_email")
      .order("created_at", { ascending: true });
    if (error) return;
    const box = $("friendsList");
    box.innerHTML = "";
    if (!data?.length) {
      box.innerHTML = `<div class="muted-small">Nenhum amigo adicionado ainda.</div>`;
      return;
    }
    data.forEach((f) => {
      const row = document.createElement("div");
      row.className = "app-row";
      row.innerHTML = `<div><b>${esc(f.member_email)}</b></div>`;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "pill-btn red";
      rm.textContent = "Remover";
      rm.onclick = async () => {
        const { error: de } = await sb.from("pc_access").delete().eq("id", f.id);
        if (de) toast(de.message);
        else { toast("Acesso removido."); loadFriends(); }
      };
      row.appendChild(rm);
      box.appendChild(row);
    });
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
    if (activeBase) loadApps();
    if (isOwner()) loadFriends();
  };
  $("btnCloseDrawer").onclick = () => $("drawer").classList.add("hidden");
  $("drawer").onclick = (e) => { if (e.target === $("drawer")) $("drawer").classList.add("hidden"); };

  $("actScreenOff").onclick = async () => { try { await api("/api/pc/screen/off", { method: "POST" }); toast("Tela apagada!"); } catch (e) { toast(e.message); } };
  $("actScreenOn").onclick = async () => { try { await api("/api/pc/screen/on", { method: "POST" }); toast("Tela acesa!"); } catch (e) { toast(e.message); } };
  $("actLock").onclick = async () => { try { await api("/api/pc/lock", { method: "POST" }); toast("PC bloqueado!"); } catch (e) { toast(e.message); } };
  $("actPrivacy").onclick = async () => { try { await api("/api/pc/privacy", { method: "POST" }); toast("Bloqueado + tela apagada!"); } catch (e) { toast(e.message); } };
  $("btnRefreshApps").onclick = loadApps;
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
    if (!currentUser) return;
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
    if (error) {
      toast("Erro ao salvar: " + error.message);
      return;
    }
    hubCfg = row;
    toast("Configuração salva na sua conta!");
    $("drawer").classList.add("hidden");
    connectToPc(false);
  };

  $("btnAddFriend").onclick = async () => {
    const email = $("friendEmailInput").value.trim().toLowerCase();
    if (!email || !email.includes("@")) { toast("Digite um e-mail válido."); return; }
    const { error } = await sb.from("pc_access").insert({ owner_id: currentUser.id, member_email: email });
    if (error) toast(error.message);
    else {
      $("friendEmailInput").value = "";
      toast("Amigo autorizado!");
      loadFriends();
    }
  };

  $("btnCopyFriendSql").onclick = async () => {
    try {
      await navigator.clipboard.writeText(FRIEND_SQL);
      toast("SQL copiado! Cole no SQL Editor do Supabase.");
    } catch {
      prompt("Copie o SQL abaixo:", FRIEND_SQL);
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
