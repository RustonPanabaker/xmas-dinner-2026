// Renders the plan from content/content.json. All text goes in via textContent (no HTML injection).
(function () {
  "use strict";

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const isEmpty = (v) => v == null || (typeof v === "string" && v.trim() === "") || (Array.isArray(v) && v.length === 0);
  const tbd = () => el("span", "tbd", "TBD");
  const textOrTbd = (v) => (isEmpty(v) ? tbd() : document.createTextNode(v));

  // "Uncle Mike & Liam" / "Ruston, Emma" / "Ruston and Emma" -> ["Uncle Mike", "Liam"]
  const people = (v) => (isEmpty(v) ? [] : String(v).split(/\s*(?:&|,|\band\b)\s*/i).map((s) => s.trim()).filter(Boolean));

  const peopleChips = (v) => {
    const wrap = el("span", "who");
    const list = people(v);
    if (!list.length) wrap.append(tbd());
    list.forEach((p) => wrap.append(el("span", "person", p)));
    return wrap;
  };

  const formatDate = (iso) => {
    if (isEmpty(iso)) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric" });
  };

  function renderEvent(ev) {
    const card = el("article", "card " + (ev.id || ""));
    card.id = ev.id || "";
    card.setAttribute("aria-labelledby", card.id + "-h");

    card.append(el("p", "card-date", formatDate(ev.date)));
    const h = el("h2", null, ev.name || "TBD");
    h.id = card.id + "-h";
    card.append(h);

    const facts = el("dl", "facts");
    const fact = (label, value) => {
      facts.append(el("dt", null, label));
      const dd = el("dd");
      dd.append(textOrTbd(value));
      facts.append(dd);
    };
    fact("Host", ev.host);
    fact("Where", ev.location);
    fact("Arrive", ev.times && ev.times.arrive);
    fact("Dinner", ev.times && ev.times.dinner);
    card.append(facts);

    card.append(el("h3", null, "Menu"));
    if (isEmpty(ev.menu)) card.append(tbd());
    (ev.menu || []).forEach((course) => {
      const block = el("div", "course");
      block.append(el("p", "course-name", course.course || "Course"));
      const ul = el("ul", "items");
      if (isEmpty(course.items)) { const li = el("li"); li.append(tbd()); ul.append(li); }
      (course.items || []).forEach((it) => {
        const li = el("li");
        const dish = el("span", "dish");
        dish.append(textOrTbd(it.dish));
        if (!isEmpty(it.tags)) {
          const tags = el("span", "tags");
          it.tags.forEach((t) => {
            const tag = el("abbr", "tag", t);
            tag.title = { GF: "Gluten-free", V: "Vegetarian", DF: "Dairy-free", NF: "Nut-free", VG: "Vegan" }[t] || t;
            tags.append(tag);
          });
          dish.append(tags);
        }
        li.append(dish, peopleChips(it.by));
        ul.append(li);
      });
      block.append(ul);
      card.append(block);
    });

    card.append(el("h3", null, "Jobs"));
    const roles = el("ul", "items");
    if (isEmpty(ev.roles)) { const li = el("li"); li.append(tbd()); roles.append(li); }
    (ev.roles || []).forEach((r) => {
      const li = el("li");
      const task = el("span", "dish");
      task.append(textOrTbd(r.task));
      li.append(task, peopleChips(r.who));
      roles.append(li);
    });
    card.append(roles);
    return card;
  }

  // Build person -> { eventId: [assignment text] } from dishes and roles.
  function buildWho(data) {
    const map = new Map();
    const add = (person, evId, text) => {
      if (!map.has(person)) map.set(person, {});
      (map.get(person)[evId] = map.get(person)[evId] || []).push(text);
    };
    (data.guests || []).forEach((g) => map.set(g, {}));
    (data.events || []).forEach((ev) => {
      (ev.menu || []).forEach((c) => (c.items || []).forEach((it) => people(it.by).forEach((p) => add(p, ev.id, it.dish + " (" + (c.course || "").toLowerCase() + ")"))));
      (ev.roles || []).forEach((r) => people(r.who).forEach((p) => add(p, ev.id, r.task)));
    });
    return map;
  }

  function renderWho(data) {
    const table = document.getElementById("who-table");
    const events = data.events || [];
    const headRow = table.tHead.rows[0];
    headRow.textContent = "";
    headRow.append(el("th", null, "Person"));
    events.forEach((ev) => { const th = el("th", null, ev.name); th.scope = "col"; headRow.append(th); });
    headRow.cells[0].scope = "col";

    const tbody = table.tBodies[0];
    tbody.textContent = "";
    buildWho(data).forEach((byEvent, person) => {
      const tr = el("tr");
      const th = el("th");
      th.scope = "row";
      th.append(el("span", "person", person));
      tr.append(th);
      events.forEach((ev) => {
        const td = el("td");
        td.dataset.label = ev.name;
        const jobs = byEvent[ev.id] || [];
        if (!jobs.length) td.append(el("span", "none", "—"));
        else { const ul = el("ul"); jobs.forEach((j) => ul.append(el("li", null, j))); td.append(ul); }
        tr.append(td);
      });
      tbody.append(tr);
    });

    // Unassigned items -> a "Still needed" row so gaps are visible.
    const open = events.map((ev) => [
      ...(ev.menu || []).flatMap((c) => (c.items || []).filter((it) => isEmpty(it.by)).map((it) => it.dish || "Dish")),
      ...(ev.roles || []).filter((r) => isEmpty(r.who)).map((r) => r.task || "Job"),
    ]);
    if (open.some((l) => l.length)) {
      const tr = el("tr");
      const th = el("th");
      th.scope = "row";
      th.append(el("span", "tbd", "Still needed"));
      tr.append(th);
      open.forEach((list, i) => {
        const td = el("td");
        td.dataset.label = events[i].name;
        if (!list.length) td.append(el("span", "none", "—"));
        else { const ul = el("ul"); list.forEach((j) => ul.append(el("li", null, j))); td.append(ul); }
        tr.append(td);
      });
      tbody.append(tr);
    }
  }

  function renderNotes(data) {
    const dl = document.getElementById("notes-list");
    dl.textContent = "";
    const notes = data.notes || [];
    if (!notes.length) { dl.append(tbd()); return; }
    notes.forEach((n) => {
      const item = typeof n === "string" ? { title: "Note", text: n } : n;
      const wrap = el("div");
      wrap.append(el("dt", null, item.title || "Note"));
      const dd = el("dd");
      dd.append(textOrTbd(item.text));
      wrap.append(dd);
      dl.append(wrap);
    });
  }

  function render(data) {
    if (!isEmpty(data.title)) { document.getElementById("title").textContent = data.title; document.title = data.title; }
    document.getElementById("subtitle").textContent = data.subtitle || "";
    document.getElementById("sample-banner").hidden = !data.sample;
    const events = document.getElementById("events");
    events.textContent = "";
    (data.events || []).forEach((ev) => events.append(renderEvent(ev)));
    renderWho(data);
    renderNotes(data);
  }

  fetch("content/content.json", { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(() => {
      const events = document.getElementById("events");
      events.textContent = "";
      events.append(el("p", "loading", "Sorry, the plan couldn't load. Please refresh the page."));
    });
})();
