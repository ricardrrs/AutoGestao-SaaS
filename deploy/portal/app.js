(function () {
  "use strict";

  const ICONS = {
    clipboard:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>',
    pulse:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h3l2-5 4 10 2-5h5"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>',
    users:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a3 3 0 0 1 0 5.74"/></svg>',
    wallet:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>',
    box:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="M3.3 7.9 12 12.5l8.7-4.6M12 22V12.5"/></svg>',
    chart:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19h16"/><path d="M7 16V9M12 16V5M17 16v-3"/></svg>',
    default:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h6v6H9z"/></svg>'
  };

  const apps = Array.isArray(window.HRAPP_APPS) ? window.HRAPP_APPS : [];
  const groups = {
    operacoes: document.getElementById("tiles-operacoes"),
    admin: document.getElementById("tiles-admin"),
    soon: document.getElementById("tiles-soon")
  };

  function statusLabel(status) {
    if (status === "live") return { text: "Online", cls: "live" };
    return { text: "Em breve", cls: "soon" };
  }

  function createTile(app) {
    const a = document.createElement("a");
    a.className = "tile" + (app.status === "soon" || !app.url || app.url === "#" ? " disabled" : "");
    a.href = app.url && app.url !== "#" ? app.url : "#";
    a.dataset.id = app.id;
    a.dataset.keywords = (app.keywords || "").toLowerCase();
    a.dataset.title = (app.title || "").toLowerCase();
    a.dataset.subtitle = (app.subtitle || "").toLowerCase();
    a.dataset.group = app.group;
    if (app.openInNewTab && app.url && app.url !== "#") {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    a.setAttribute("aria-label", app.title + (app.subtitle ? " — " + app.subtitle : ""));

    const accent = document.createElement("span");
    accent.className = "tile-accent";
    accent.style.background = app.color || "#0A6ED1";

    const icon = document.createElement("div");
    icon.className = "tile-icon";
    icon.style.background = app.color || "#0A6ED1";
    icon.innerHTML = ICONS[app.icon] || ICONS.default;

    const title = document.createElement("h3");
    title.className = "tile-title";
    title.textContent = app.title;

    const sub = document.createElement("p");
    sub.className = "tile-subtitle";
    sub.textContent = app.subtitle || "";

    const footer = document.createElement("div");
    footer.className = "tile-footer";
    const badge = document.createElement("span");
    const st = statusLabel(app.status);
    badge.className = "tile-badge " + st.cls;
    badge.textContent = st.text;
    footer.appendChild(badge);

    a.appendChild(accent);
    a.appendChild(icon);
    a.appendChild(title);
    a.appendChild(sub);
    a.appendChild(footer);
    return a;
  }

  function render(filter) {
    const q = (filter || "").trim().toLowerCase();
    Object.values(groups).forEach((el) => {
      if (el) el.innerHTML = "";
    });

    let visible = 0;
    const counts = { operacoes: 0, admin: 0, soon: 0 };

    apps.forEach((app) => {
      const hay = [app.title, app.subtitle, app.keywords, app.id]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (q && !hay.includes(q)) return;

      const host = groups[app.group];
      if (!host) return;
      host.appendChild(createTile(app));
      counts[app.group] = (counts[app.group] || 0) + 1;
      visible += 1;
    });

    document.querySelectorAll(".group").forEach((section) => {
      const g = section.dataset.group;
      const n = counts[g] || 0;
      section.hidden = n === 0;
      const counter = section.querySelector("[data-count]");
      if (counter) counter.textContent = n ? n + (n === 1 ? " app" : " apps") : "";
    });

    const empty = document.getElementById("emptyMsg");
    if (empty) {
      empty.hidden = visible > 0;
      const term = document.getElementById("emptyTerm");
      if (term) term.textContent = filter || "";
    }
  }

  function tick() {
    const now = new Date();
    const dateEl = document.getElementById("clockDate");
    const timeEl = document.getElementById("clockTime");
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
      });
    }
    if (timeEl) {
      timeEl.textContent = now.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
      });
    }
  }

  const themeKey = "hrapp-portal-theme";
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t === "dark" ? "dark" : "light");
    try { localStorage.setItem(themeKey, t); } catch (_) {}
  }
  function initTheme() {
    let t = "light";
    try { t = localStorage.getItem(themeKey) || t; } catch (_) {}
    if (!localStorage.getItem(themeKey) && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      t = "dark";
    }
    applyTheme(t);
  }

  document.getElementById("btnTheme")?.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(cur === "dark" ? "light" : "dark");
  });

  document.getElementById("searchApps")?.addEventListener("input", (e) => {
    render(e.target.value);
  });

  document.getElementById("year").textContent = String(new Date().getFullYear());

  initTheme();
  render("");
  tick();
  setInterval(tick, 30000);
})();
