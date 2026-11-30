(function () {
  "use strict";

  const bridge = window.chrome && window.chrome.webview ? window.chrome.webview : null;
  const post = (obj) => { if (bridge) bridge.postMessage(obj); };
  const $ = (id) => document.getElementById(id);

  // Where the site (and its news images) live — used to resolve relative news paths.
  const NEWS_BASE = "https://playprimetanki.com/";
  function abs(src) {
    if (!src) return null;
    if (/^https?:\/\//i.test(src)) return src;
    return NEWS_BASE + String(src).replace(/^\//, "");
  }

  // ===== Window controls =====
  $("btn-min").addEventListener("click", () => post({ cmd: "minimize" }));
  $("btn-close").addEventListener("click", () => post({ cmd: "close" }));
  $("titlebar").addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    if (e.target.closest(".winbtn")) return;
    post({ cmd: "drag" });
  });

  // ===== Social =====
  $("btn-discord").addEventListener("click", () =>
    post({ cmd: "openExternal", url: "https://discord.gg/AumnHzd" }));
  $("btn-tiktok").addEventListener("click", () =>
    post({ cmd: "openExternal", url: "https://www.tiktok.com/@claudiuprimetanki" }));

  // ===== Mouse parallax — the scene drifts gently behind the glass =====
  (function () {
    const layer = $("bg-parallax");
    if (!layer) return;
    let raf = 0, tx = 0, ty = 0;
    window.addEventListener("mousemove", (e) => {
      tx = -(e.clientX / window.innerWidth - 0.5) * 18;
      ty = -(e.clientY / window.innerHeight - 0.5) * 14;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        layer.style.transform = "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px)";
      });
    });
  })();

  // ===== Play =====
  const playBtn = $("btn-play");
  const playLabel = $("play-label");
  let launching = false;
  let canPlay = false;
  playBtn.disabled = true;

  playBtn.addEventListener("click", () => {
    if (launching || !canPlay) return;
    launching = true;
    post({ cmd: "play" });
    playLabel.textContent = "LAUNCHING…";
    playBtn.disabled = true;
    setTimeout(resetPlay, 6000);
  });
  function resetPlay() {
    launching = false;
    playLabel.textContent = "PLAY";
    playBtn.disabled = !canPlay;
  }
  function setReady(ready) {
    canPlay = ready;
    if (!launching) playBtn.disabled = !ready;
  }
  function fmtMB(bytes) { return (bytes / 1048576).toFixed(1); }

  // ===== Server status =====
  function setStatus(state, text) {
    $("status-dot").className = "dot " + state;
    $("status-text").textContent = text;
  }

  // ===== News (thumbnail + summary, from the website's news.json) =====
  const TAG_CLASS = { Update: "tag-update", New: "tag-new", Fix: "tag-fix", Event: "tag-event" };

  function formatDate(s) {
    if (!s) return "";
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  function renderNews(posts) {
    const list = $("news-list");
    list.innerHTML = "";
    if (!Array.isArray(posts) || posts.length === 0) {
      list.innerHTML = '<div class="news-empty">No news yet.</div>';
      return;
    }
    posts.slice(0, 8).forEach((p) => {
      const item = document.createElement("div");
      item.className = "news-item";
      const img = abs(p.image);
      const tagClass = TAG_CLASS[p.tag] || "tag-update";
      const summary = String(p.summary || p.body || "").trim();
      const thumbStyle = img ? 'background-image:url("' + img.replace(/"/g, "") + '")' : "";
      item.innerHTML =
        '<div class="news-thumb ' + (img ? "" : "no-img") + '" style="' + thumbStyle + '">' +
          '<span class="news-tag ' + tagClass + '"></span></div>' +
        '<div class="news-body"><div class="news-date"></div><div class="news-title"></div>' +
          (summary ? '<div class="news-summary"></div>' : "") + "</div>";
      item.querySelector(".news-tag").textContent = p.tag || "Update";
      item.querySelector(".news-date").textContent = formatDate(p.date);
      item.querySelector(".news-title").textContent = p.title || "";
      if (summary) item.querySelector(".news-summary").textContent = summary;
      const url = abs(p.url || p.link) || NEWS_BASE;
      item.addEventListener("click", () => post({ cmd: "openExternal", url: url }));
      list.appendChild(item);
    });
  }

  // ===== Messages from the launcher (C#) =====
  if (bridge) {
    bridge.addEventListener("message", (e) => {
      const msg = e.data;
      if (!msg || !msg.type) return;
      switch (msg.type) {
        case "appInfo":
          if (msg.version) $("version").textContent = "v" + msg.version;
          break;
        case "news":
          if (msg.ok) renderNews(msg.posts);
          else $("news-list").innerHTML =
            '<div class="news-empty">Couldn\'t load news.<br>Check your connection.</div>';
          break;
        case "serverStatus":
          if (msg.online) setStatus("dot-ok", "Server online");
          else setStatus("dot-off", "Server offline");
          break;
        case "update": {
          const prog = $("progress");
          const fill = $("progress-fill");
          const foot = $("foot-text");
          if (msg.state === "checking") {
            setReady(false);
            prog.hidden = true;
            foot.textContent = msg.firstRun ? "Preparing first install…" : "Checking for updates…";
          } else if (msg.state === "downloading") {
            setReady(false);
            const pct = msg.totalBytes ? Math.round((msg.doneBytes * 100) / msg.totalBytes) : 0;
            prog.hidden = false;
            fill.style.width = pct + "%";
            const head = msg.firstRun ? "Installing Prime Tanki… " : "Update available — downloading… ";
            foot.textContent = head + fmtMB(msg.doneBytes) + " / " + fmtMB(msg.totalBytes) + " MB (" + pct + "%)";
          } else if (msg.state === "ready") {
            setReady(true);
            prog.hidden = true;
            fill.style.width = "0%";
            foot.textContent = msg.updated ? "Update complete — ready to play" : "You're up to date";
          } else if (msg.state === "error") {
            setReady(!!msg.canPlay);
            prog.hidden = true;
            foot.textContent = msg.message || "Update error";
          }
          break;
        }
        case "launched":
          $("foot-text").textContent = "Game launched — have fun!";
          break;
        case "launchError":
          resetPlay();
          $("foot-text").textContent = msg.message || "Couldn't start the game.";
          break;
      }
    });
  }

  post({ cmd: "ready" });
})();
