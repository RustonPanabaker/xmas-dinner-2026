// Comment box: posts to / reads from the Google Apps Script web app in config.js.
// Every value from the server is shown with textContent only (plain text, XSS-safe).
(function () {
  "use strict";
  const URL_ = window.COMMENTS_URL;
  const RATE_MS = 30 * 1000;
  const $ = (id) => document.getElementById(id);
  const form = $("comment-form"), nameIn = $("c-name"), bodyIn = $("c-body"), hp = $("c-website");
  const btn = $("c-submit"), msg = $("c-msg"), list = $("comment-list"), loading = $("comments-loading"), count = $("c-count");

  // Stable anonymous browser id for server-side rate limiting.
  let client = localStorage.getItem("xmas-client");
  if (!client) { client = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); localStorage.setItem("xmas-client", client); }
  nameIn.value = localStorage.getItem("xmas-name") || "";

  const say = (text, kind) => { msg.textContent = text; msg.className = "form-msg" + (kind ? " " + kind : ""); };

  function ago(iso) {
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 45) return "just now";
    const m = s / 60, h = m / 60, d = h / 24;
    if (m < 60) return Math.round(m) + " min ago";
    if (h < 24) return Math.round(h) + " h ago";
    if (d < 7) return Math.round(d) + (Math.round(d) === 1 ? " day ago" : " days ago");
    return new Date(iso).toLocaleDateString("en-CA", { month: "short", day: "numeric" });
  }

  function item(c, pending) {
    const li = document.createElement("li");
    li.className = "comment" + (c.addressed ? " addressed" : "") + (pending ? " pending" : "");
    li.dataset.id = c.id || "";
    const meta = document.createElement("div");
    meta.className = "comment-meta";
    const n = document.createElement("span"); n.className = "comment-name"; n.textContent = c.name;
    const t = document.createElement("time"); t.className = "comment-time"; t.dateTime = c.created_at;
    t.textContent = pending ? "posting…" : ago(c.created_at);
    t.title = new Date(c.created_at).toLocaleString("en-CA");
    meta.append(n, t);
    if (c.addressed) { const a = document.createElement("span"); a.className = "addressed-tag"; a.textContent = "✓ addressed"; meta.append(a); }
    const p = document.createElement("p"); p.className = "comment-body"; p.textContent = c.body;
    li.append(meta, p);
    return li;
  }

  function showAll(comments) {
    list.textContent = "";
    comments.forEach((c) => list.append(item(c)));
    loading.hidden = comments.length > 0;
    if (!comments.length) loading.textContent = "No comments yet. Be the first!";
  }

  function load() {
    if (!URL_) { loading.textContent = "Comments aren't set up yet."; return; }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    fetch(URL_, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => { if (!d.ok) throw new Error(); showAll(d.comments || []); })
      .catch(() => { loading.hidden = false; loading.textContent = "Couldn't load comments right now. Try refreshing in a minute."; })
      .finally(() => clearTimeout(timer));
  }

  bodyIn.addEventListener("input", () => { count.textContent = bodyIn.value.length + " / 1000"; });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameIn.value.trim(), body = bodyIn.value.trim();
    if (!name) { say("Please add your name.", "error"); nameIn.focus(); return; }
    if (!body) { say("Please write a comment.", "error"); bodyIn.focus(); return; }
    const last = Number(localStorage.getItem("xmas-last-post") || 0);
    const wait = Math.ceil((RATE_MS - (Date.now() - last)) / 1000);
    if (wait > 0) { say("Please wait " + wait + " s before posting again.", "error"); return; }

    localStorage.setItem("xmas-name", name);
    btn.disabled = true;
    say("Posting…");
    const temp = item({ name, body, created_at: new Date().toISOString() }, true);
    list.prepend(temp);
    loading.hidden = true;

    // text/plain avoids a CORS preflight, which Apps Script can't answer.
    fetch(URL_, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ name, body, client, website: hp.value }) })
      .then((r) => r.json())
      .then((d) => {
        if (!d.ok) throw new Error(d.error || "Something went wrong.");
        localStorage.setItem("xmas-last-post", String(Date.now()));
        if (d.comment) temp.replaceWith(item(d.comment)); else temp.remove();
        bodyIn.value = ""; count.textContent = "0 / 1000";
        say("Thanks! Your comment is posted.", "ok");
      })
      .catch((err) => {
        temp.remove();
        if (!list.children.length) loading.hidden = false;
        say(err && err.message && err.message !== "Failed to fetch" ? err.message : "Couldn't post. Check your connection and try again.", "error");
      })
      .finally(() => { btn.disabled = false; });
  });

  // Keep "x min ago" fresh.
  setInterval(() => list.querySelectorAll("time").forEach((t) => { if (!t.closest(".pending")) t.textContent = ago(t.dateTime); }), 60000);

  load();
})();
