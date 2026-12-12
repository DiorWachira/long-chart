/* The Long Chart — state + rendering. Data persists to localStorage. */
(function () {
  "use strict";

  var STORE_KEY = "long-chart-v1";

  /* register service worker for offline shell */
  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
  var TOUR_KEY = "long-chart-tour-seen";

  function seedState() {
    return {
      theme: null,
      todos: [
        { id: uid(), text: "Submit final-year project and demo it", done: false, due: null, created: Date.now(), doneAt: null, goalYear: "1" },
        { id: uid(), text: "Polish CV and LinkedIn for grad roles", done: false, due: null, created: Date.now(), doneAt: null, goalYear: "1" },
        { id: uid(), text: "Apply to 5 graduate / junior SWE roles", done: false, due: null, created: Date.now(), doneAt: null, goalYear: "1" },
        { id: uid(), text: "Solve 3 LeetCode problems this week", done: true, due: null, created: Date.now(), doneAt: Date.now(), goalYear: "1" },
        { id: uid(), text: "Book a mock interview with a friend", done: false, due: null, created: Date.now(), doneAt: null, goalYear: null },
        { id: uid(), text: "Push portfolio projects to GitHub with READMEs", done: false, due: null, created: Date.now(), doneAt: null, goalYear: "2" },
        { id: uid(), text: "Celebrate — course complete!", done: false, due: null, created: Date.now(), doneAt: null, goalYear: null }
      ],
      horizons: normalizeHorizons({
        "1": { goal: "Land a junior software engineer role", pct: 30 },
        "2": { goal: "Ship one side project with real users", pct: 15 },
        "3": { goal: "Contribute to open source and pass hard technical interviews", pct: 5 },
        "5": { goal: "Mid-level engineer owning system design end to end", pct: 5 },
        "7": { goal: "Senior engineer mentoring others on the team", pct: 0 },
        "10": { goal: "Lead a product I'm proud of — or start one", pct: 2 }
      }),
      pins: [
        { id: uid(), img: "https://picsum.photos/seed/longchart-ide/640/480", cap: "The desk where the side project ships" },
        { id: uid(), img: "https://picsum.photos/seed/longchart-whiteboard/640/480", cap: "System design on a whiteboard, finally clicking" },
        { id: uid(), img: "https://picsum.photos/seed/longchart-conference/640/480", cap: "First tech conference talk" },
        { id: uid(), img: "https://picsum.photos/seed/longchart-graduation/640/480", cap: "Graduation day — the first waypoint" },
        { id: uid(), img: "https://picsum.photos/seed/longchart-team/640/480", cap: "A team I'd want to build with" },
        { id: uid(), img: "https://picsum.photos/seed/longchart-laptop/640/480", cap: "First day at the new job" }
      ]
    };
  }

  function defaultState() {
    return { theme: null, todos: [], horizons: {}, pins: [], archived: [] };
  }

  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) {
        var seeded = seedState();
        seeded.horizons = normalizeHorizons(seeded.horizons);
        localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      var parsed = JSON.parse(raw);
      var horizons = parsed.horizons && typeof parsed.horizons === "object" ? parsed.horizons : {};
      return {
        theme: parsed.theme || null,
        todos: Array.isArray(parsed.todos) ? parsed.todos : [],
        horizons: normalizeHorizons(horizons),
        pins: Array.isArray(parsed.pins) ? parsed.pins : [],
        archived: Array.isArray(parsed.archived) ? parsed.archived : []
      };
    } catch (e) {
      return defaultState();
    }
  }

  /* migrate flat {goal,pct,...} horizons to {goals:[{...}]} */
  function normalizeHorizons(horizons) {
    var out = {};
    Object.keys(horizons).forEach(function (y) {
      var h = horizons[y];
      if (h && Array.isArray(h.goals)) { out[y] = h; return; }
      var goals = [];
      if (h && (h.goal || h.pct)) {
        goals.push({
          id: h.goalKey || uid(),
          text: h.goal || "",
          pct: Number(h.pct) || 0,
          primary: true
        });
      }
      out[y] = {
        goals: goals,
        target: (h && h.target) || "",
        targetDate: (h && h.targetDate) || "",
        notes: (h && h.notes) || ""
      };
    });
    return out;
  }

  function primaryGoal(h) {
    if (!h || !h.goals || !h.goals.length) return null;
    return h.goals.filter(function (g) { return g.primary; })[0] || h.goals[0];
  }

  var savedIndicator = document.getElementById("saved-indicator");
  var savedTimer = null;

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      savedIndicator.textContent = "Saved ✓";
      savedIndicator.classList.add("is-visible");
      clearTimeout(savedTimer);
      savedTimer = setTimeout(function () {
        savedIndicator.classList.remove("is-visible");
      }, 1600);
    } catch (e) {
      savedIndicator.textContent = "Not saved (storage unavailable)";
      savedIndicator.classList.add("is-visible");
    }
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- theme ---------- */

  function applyTheme() {
    var theme = state.theme ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
  }

  document.getElementById("theme-toggle").addEventListener("click", function () {
    var current = document.documentElement.getAttribute("data-theme");
    state.theme = current === "dark" ? "light" : "dark";
    applyTheme();
    save();
  });

  /* ---------- tabs ---------- */

  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));

  function activateView(name) {
    tabs.forEach(function (t) {
      var active = t.getAttribute("data-view") === name;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.querySelectorAll(".view").forEach(function (v) {
      v.classList.toggle("is-active", v.id === "view-" + name);
    });
    if (name === "chart") renderChart();
    if (name === "review") renderReview();
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      activateView(tab.getAttribute("data-view"));
    });
  });

  /* ---------- chart ---------- */

  var SVG_NS = "http://www.w3.org/2000/svg";
  var RING_MIN = 46, RING_STEP = 21, CX = 260, CY = 260;

  function renderChart() {
    var svg = document.getElementById("chart-svg");
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var list = document.getElementById("chart-list");
    list.innerHTML = "";

    var anyGoals = false;

    /* meridian ticks around the outer edge */
    for (var deg = 0; deg < 360; deg += 15) {
      var a = deg * Math.PI / 180;
      var tick = document.createElementNS(SVG_NS, "line");
      tick.setAttribute("x1", CX + 248 * Math.cos(a));
      tick.setAttribute("y1", CY + 248 * Math.sin(a));
      tick.setAttribute("x2", CX + 256 * Math.cos(a));
      tick.setAttribute("y2", CY + 256 * Math.sin(a));
      tick.setAttribute("stroke", "var(--ink)");
      tick.setAttribute("stroke-width", deg % 45 === 0 ? "1.5" : "0.75");
      tick.setAttribute("opacity", "0.4");
      svg.appendChild(tick);
    }

    for (var year = 10; year >= 1; year--) {
      var r = RING_MIN + (year - 1) * RING_STEP;
      var h = state.horizons[String(year)] || { goals: [] };
      var pg = primaryGoal(h);
      var pct = pg ? Math.min(100, Math.max(0, Number(pg.pct) || 0)) : 0;
      var circ = 2 * Math.PI * r;
      if ((pg && pg.text) || pct > 0) anyGoals = true;

      var g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", "ring-group");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", "Open " + year + (year === 1 ? " year" : " years") + " horizon" +
        (pg && pg.text ? ": " + pg.text : "") + (pct ? ", " + pct + " percent progress" : ""));

      var open = function (y) {
        return function () { activateView("horizons"); focusHorizon(y); };
      }(year);
      g.addEventListener("click", open);
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(e.currentTarget.__year); }
      });
      g.__year = year;

      var track = document.createElementNS(SVG_NS, "circle");
      track.setAttribute("cx", CX); track.setAttribute("cy", CY); track.setAttribute("r", r);
      track.setAttribute("class", "ring-track");
      g.appendChild(track);

      if (pct > 0) {
        var prog = document.createElementNS(SVG_NS, "circle");
        prog.setAttribute("cx", CX); prog.setAttribute("cy", CY); prog.setAttribute("r", r);
        prog.setAttribute("class", "ring-prog");
        prog.setAttribute("stroke-dasharray", (circ * pct / 100) + " " + circ);
        prog.setAttribute("transform", "rotate(-90 " + CX + " " + CY + ")");
        g.appendChild(prog);
      }

      var label = document.createElementNS(SVG_NS, "text");
      label.setAttribute("x", CX); label.setAttribute("y", CY - r + 15);
      label.setAttribute("class", "ring-label");
      label.setAttribute("pointer-events", "none");
      label.textContent = year + "y";
      g.appendChild(label);

      svg.appendChild(g);

      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "link-btn";
      btn.textContent = year + (year === 1 ? " year" : " years") + " — " +
        (pg && pg.text ? pg.text : "no goal set") + (pct ? " (" + pct + "%)" : "");
      btn.addEventListener("click", open);
      li.appendChild(btn);
      list.appendChild(li);
    }

    document.getElementById("chart-empty").hidden = anyGoals;

    document.getElementById("chart-date").textContent =
      new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    var due = state.todos.filter(function (t) { return !t.done; }).length;
    document.getElementById("chart-due").textContent =
      due === 0 ? "all waypoints cleared" : due + (due === 1 ? " waypoint" : " waypoints") + " to reach";
  }

  function focusHorizon(year) {
    var el = document.querySelector('.horizon[data-year="' + year + '"] .horizon-goal');
    if (el) el.focus();
  }

  /* ---------- today ---------- */

  var todoForm = document.getElementById("todo-form");
  var todoInput = document.getElementById("todo-input");
  var todoDue = document.getElementById("todo-due");
  var todoList = document.getElementById("todo-list");

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  todoForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = todoInput.value.trim();
    if (!text) return;
    state.todos.unshift({
      id: uid(),
      text: text,
      done: false,
      due: todoDue.value || null,
      created: Date.now(),
      doneAt: null,
      goalYear: null  // optional: link this waypoint to a horizon year
    });
    todoInput.value = "";
    todoDue.value = "";
    save();
    renderTodos();
  });

  function renderTodos() {
    todoList.innerHTML = "";
    var today = todayStr();
    state.todos.forEach(function (t) {
      var overdue = !t.done && t.due && t.due < today;
      var li = document.createElement("li");
      li.className = "todo-item" + (t.done ? " is-done" : "") + (overdue ? " is-overdue" : "");

      var check = document.createElement("input");
      check.type = "checkbox";
      check.className = "todo-check";
      check.checked = t.done;
      check.setAttribute("aria-label", "Mark done: " + t.text);
      check.addEventListener("change", function () {
        t.done = check.checked;
        t.doneAt = check.checked ? Date.now() : null;
        save();
        renderTodos();
      });

      var span = document.createElement("span");
      span.className = "todo-text";
      span.textContent = t.text;
      if (t.due) {
        var due = document.createElement("span");
        due.className = "todo-due";
        due.textContent = " · due " + t.due + (overdue ? " (overdue)" : "");
        span.appendChild(due);
      }

      var edit = document.createElement("button");
      edit.className = "todo-edit";
      edit.type = "button";
      edit.textContent = "✎";
      edit.setAttribute("aria-label", "Edit: " + t.text);
      edit.addEventListener("click", function () {
        startEdit(li, span, t);
      });

      var del = document.createElement("button");
      del.className = "todo-del";
      del.type = "button";
      del.textContent = "✕";
      del.setAttribute("aria-label", "Archive: " + t.text);
      del.addEventListener("click", function () {
        state.todos = state.todos.filter(function (x) { return x.id !== t.id; });
        state.archived.unshift(t);
        save();
        renderTodos();
        renderArchived();
      });

      var link = document.createElement("select");
      link.className = "todo-link";
      link.setAttribute("aria-label", "Link to horizon: " + t.text);
      var none = document.createElement("option");
      none.value = "";
      none.textContent = "no horizon";
      link.appendChild(none);
      for (var y = 1; y <= 10; y++) {
        var hh = state.horizons[String(y)];
        var pg = primaryGoal(hh);
        if (!pg || !pg.text) continue;
        var opt = document.createElement("option");
        opt.value = String(y);
        opt.textContent = y + "y — " + pg.text;
        link.appendChild(opt);
      }
      link.value = t.goalYear || "";
      link.addEventListener("change", function () {
        t.goalYear = link.value || null;
        save();
      });

      li.appendChild(check); li.appendChild(span); li.appendChild(link); li.appendChild(edit); li.appendChild(del);
      todoList.appendChild(li);
    });

    var left = state.todos.filter(function (t) { return !t.done; }).length;
    document.getElementById("todo-count").textContent =
      state.todos.length === 0 ? "" : left + " of " + state.todos.length + " remaining";
    document.getElementById("todo-empty").style.display = state.todos.length ? "none" : "";
  }

  function startEdit(li, span, t) {
    var input = document.createElement("input");
    input.type = "text";
    input.className = "todo-edit-input";
    input.maxLength = 140;
    input.value = t.text;
    input.setAttribute("aria-label", "Edit waypoint");
    span.replaceWith(input);
    input.focus();
    input.select();

    var commit = function () {
      var text = input.value.trim();
      if (text) {
        t.text = text;
        save();
      }
      renderTodos();
    };
    input.addEventListener("blur", commit);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); commit(); }
      if (e.key === "Escape") { renderTodos(); }
    });
  }

  /* ---------- archive ---------- */

  var archiveToggle = document.getElementById("archive-toggle");
  var archiveList = document.getElementById("archive-list");

  archiveToggle.addEventListener("click", function () {
    var open = archiveList.hidden;
    archiveList.hidden = !open;
    archiveToggle.setAttribute("aria-expanded", open ? "true" : "false");
    archiveToggle.textContent = "Archived (" + state.archived.length + ")" + (open ? " ▴" : " ▾");
  });

  function renderArchived() {
    archiveToggle.textContent = "Archived (" + state.archived.length + ")" +
      (archiveList.hidden ? " ▾" : " ▴");
    archiveList.innerHTML = "";
    state.archived.forEach(function (t) {
      var li = document.createElement("li");
      li.className = "todo-item is-done archive-item";

      var span = document.createElement("span");
      span.className = "todo-text";
      span.textContent = t.text;

      var restore = document.createElement("button");
      restore.className = "todo-edit";
      restore.type = "button";
      restore.textContent = "↩";
      restore.setAttribute("aria-label", "Restore: " + t.text);
      restore.addEventListener("click", function () {
        state.archived = state.archived.filter(function (x) { return x.id !== t.id; });
        state.todos.unshift(t);
        save();
        renderTodos();
        renderArchived();
      });

      var del = document.createElement("button");
      del.className = "todo-del";
      del.type = "button";
      del.textContent = "✕";
      del.setAttribute("aria-label", "Delete forever: " + t.text);
      del.addEventListener("click", function () {
        if (!confirm("Delete this waypoint forever?")) return;
        state.archived = state.archived.filter(function (x) { return x.id !== t.id; });
        save();
        renderArchived();
      });

      li.appendChild(span); li.appendChild(restore); li.appendChild(del);
      archiveList.appendChild(li);
    });
  }

  /* ---------- horizons ---------- */

  var horizonList = document.getElementById("horizon-list");

  function renderHorizons() {
    horizonList.innerHTML = "";
    for (var year = 1; year <= 10; year++) {
      (function (y) {
        var key = String(y);
        var h = state.horizons[key] || { goals: [], target: "", targetDate: "", notes: "" };
        if (!state.horizons[key]) state.horizons[key] = h;

        var card = document.createElement("div");
        card.className = "horizon";
        card.setAttribute("data-year", key);

        var head = document.createElement("div");
        head.className = "horizon-head";
        var yr = document.createElement("span");
        yr.className = "horizon-year";
        yr.textContent = y + (y === 1 ? " year" : " years");
        head.appendChild(yr);

        var goalsWrap = document.createElement("div");
        goalsWrap.className = "horizon-goals";

        function persist(mutator) {
          mutator(h);
          state.horizons[key] = h;
          save();
          renderChart();
        }

        function renderGoalRows() {
          goalsWrap.innerHTML = "";
          h.goals.forEach(function (g) {
            var row = document.createElement("div");
            row.className = "goal-row";

            var star = document.createElement("button");
            star.type = "button";
            star.className = "goal-star" + (g.primary ? " is-primary" : "");
            star.textContent = g.primary ? "★" : "☆";
            star.setAttribute("aria-label", (g.primary ? "Primary goal: " : "Mark primary: ") + (g.text || "untitled"));
            star.setAttribute("aria-pressed", g.primary ? "true" : "false");
            star.addEventListener("click", function () {
              persist(function () {
                h.goals.forEach(function (x) { x.primary = false; });
                g.primary = true;
              });
              renderHorizons();
            });

            var text = document.createElement("input");
            text.type = "text";
            text.className = "horizon-goal";
            text.maxLength = 120;
            text.placeholder = "A goal " + y + (y === 1 ? " year" : " years") + " from now";
            text.value = g.text || "";
            text.setAttribute("aria-label", y + " year goal text");
            text.addEventListener("change", function () {
              persist(function () { g.text = text.value.trim(); });
            });

            var range = document.createElement("input");
            range.type = "range";
            range.className = "goal-range";
            range.min = "0"; range.max = "100"; range.step = "5";
            range.value = String(g.pct || 0);
            range.setAttribute("aria-label", "Progress for: " + (g.text || "untitled goal"));
            var pct = document.createElement("span");
            pct.className = "horizon-pct";
            pct.textContent = (g.pct || 0) + "%";
            range.addEventListener("input", function () { pct.textContent = range.value + "%"; });
            range.addEventListener("change", function () {
              persist(function () { g.pct = Number(range.value); });
            });

            var del = document.createElement("button");
            del.type = "button";
            del.className = "todo-del";
            del.textContent = "✕";
            del.setAttribute("aria-label", "Remove goal: " + (g.text || "untitled"));
            del.addEventListener("click", function () {
              persist(function () {
                h.goals = h.goals.filter(function (x) { return x.id !== g.id; });
                if (g.primary && h.goals.length) h.goals[0].primary = true;
              });
              renderHorizons();
            });

            row.appendChild(star); row.appendChild(text); row.appendChild(range); row.appendChild(pct); row.appendChild(del);
            goalsWrap.appendChild(row);
          });
        }
        renderGoalRows();

        var addGoal = document.createElement("button");
        addGoal.type = "button";
        addGoal.className = "link-btn goal-add";
        addGoal.textContent = "+ add goal";
        addGoal.addEventListener("click", function () {
          persist(function () {
            h.goals.push({ id: uid(), text: "", pct: 0, primary: h.goals.length === 0 });
          });
          renderHorizons();
          var last = goalsWrap.lastChild;
          if (last) last.querySelector(".horizon-goal").focus();
        });

        var targetRow = document.createElement("div");
        targetRow.className = "horizon-target-row";
        var target = document.createElement("input");
        target.className = "horizon-target";
        target.type = "text";
        target.maxLength = 60;
        target.placeholder = "Measurable target (e.g. 10 km, $3000)";
        target.value = h.target || "";
        target.setAttribute("aria-label", y + " year measurable target");
        var targetDate = document.createElement("input");
        targetDate.type = "date";
        targetDate.className = "horizon-target-date";
        targetDate.value = h.targetDate || "";
        targetDate.setAttribute("aria-label", y + " year target date");
        target.addEventListener("change", function () {
          persist(function () { h.target = target.value.trim(); h.targetDate = targetDate.value; });
        });
        targetDate.addEventListener("change", function () {
          persist(function () { h.target = target.value.trim(); h.targetDate = targetDate.value; });
        });
        targetRow.appendChild(target); targetRow.appendChild(targetDate);

        var notes = document.createElement("textarea");
        notes.className = "horizon-notes";
        notes.maxLength = 500;
        notes.rows = 2;
        notes.placeholder = "Milestones, notes…";
        notes.value = h.notes || "";
        notes.setAttribute("aria-label", y + " year milestones and notes");
        notes.addEventListener("change", function () {
          persist(function () { h.notes = notes.value.trim(); });
        });

        card.appendChild(head); card.appendChild(goalsWrap); card.appendChild(addGoal);
        card.appendChild(targetRow); card.appendChild(notes);
        horizonList.appendChild(card);
      })(year);
    }
  }

  /* ---------- board ---------- */

  var pinForm = document.getElementById("pin-form");
  var pinImg = document.getElementById("pin-img");
  var pinCap = document.getElementById("pin-cap");
  var boardGrid = document.getElementById("board-grid");

  pinForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var cap = pinCap.value.trim();
    if (!cap) return;
    state.pins.unshift({ id: uid(), img: pinImg.value.trim(), cap: cap });
    pinImg.value = "";
    pinCap.value = "";
    save();
    renderBoard();
  });

  function renderBoard() {
    boardGrid.innerHTML = "";
    state.pins.forEach(function (p) {
      var card = document.createElement("figure");
      card.className = "pin";
      card.style.margin = "0";

      if (p.img) {
        var img = document.createElement("img");
        img.src = p.img;
        img.alt = p.cap;
        img.loading = "lazy";
        img.addEventListener("error", function () { img.remove(); });
        card.appendChild(img);
      }

      var cap = document.createElement("figcaption");
      cap.className = "pin-cap";
      var text = document.createElement("span");
      text.textContent = p.cap;
      var del = document.createElement("button");
      del.className = "pin-del";
      del.type = "button";
      del.textContent = "✕";
      del.setAttribute("aria-label", "Unpin: " + p.cap);
      del.addEventListener("click", function () {
        state.pins = state.pins.filter(function (x) { return x.id !== p.id; });
        save();
        renderBoard();
      });
      cap.appendChild(text); cap.appendChild(del);
      card.appendChild(cap);
      boardGrid.appendChild(card);
    });

    document.getElementById("board-empty").style.display = state.pins.length ? "none" : "";
  }

  /* ---------- weekly review ---------- */

  function renderReview() {
    var now = Date.now();
    var weekAgo = now - 7 * 24 * 3600 * 1000;
    var today = todayStr();

    var done = state.todos.filter(function (t) { return t.done && t.doneAt && t.doneAt >= weekAgo; })
      .concat(state.archived.filter(function (t) { return t.doneAt && t.doneAt >= weekAgo; }));
    var missed = state.todos.filter(function (t) { return !t.done && t.due && t.due < today; });
    var carried = state.todos.filter(function (t) { return !t.done && !(t.due && t.due < today); });

    fillReviewList("review-done", "review-done-empty", done, function (t) {
      return t.text + (t.doneAt ? " — " + new Date(t.doneAt).toLocaleDateString() : "");
    });
    fillReviewList("review-missed", "review-missed-empty", missed, function (t) {
      return t.text + " — was due " + t.due;
    });
    fillReviewList("review-carried", "review-carried-empty", carried, function (t) {
      return t.text + (t.due ? " — due " + t.due : "");
    });
  }

  function fillReviewList(listId, emptyId, items, label) {
    var list = document.getElementById(listId);
    list.innerHTML = "";
    items.forEach(function (t) {
      var li = document.createElement("li");
      li.textContent = label(t);
      list.appendChild(li);
    });
    document.getElementById(emptyId).style.display = items.length ? "none" : "";
  }

  /* ---------- data: export / import / reset ---------- */

  document.getElementById("export-btn").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "long-chart-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  document.getElementById("import-input").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        state = {
          theme: parsed.theme || null,
          todos: Array.isArray(parsed.todos) ? parsed.todos : [],
          horizons: parsed.horizons && typeof parsed.horizons === "object" ? parsed.horizons : {},
          pins: Array.isArray(parsed.pins) ? parsed.pins : []
        };
        save();
        applyTheme();
        renderTodos();
        renderHorizons();
        renderBoard();
        renderChart();
      } catch (err) {
        alert("That file is not valid Long Chart data.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  document.getElementById("reset-btn").addEventListener("click", function () {
    if (!confirm("Reset everything and reload the sample chart?")) return;
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem(TOUR_KEY);
    location.reload();
  });

  /* ---------- guided tour ---------- */

  var TOUR_STEPS = [
    { view: "chart", target: "#chart-svg", title: "The chart", body: "Each ring is a horizon, 1 to 10 years out. Arcs show progress you set in Horizons. Select a ring to jump there." },
    { view: "today", target: "#todo-form", title: "Today's route", body: "Waypoints for today. Add one, tick it off — the chart centre counts what's left. Keys 1 to 4 switch views." },
    { view: "horizons", target: "#horizon-list", title: "Horizons", body: "Write what should be true in 1, 2, 5, 10 years, then drag the progress slider. The rings redraw themselves." },
    { view: "board", target: "#pin-form", title: "Vision board", body: "Pin the places you want to reach — an image and a caption. These are your ports of call." },
    { view: "chart", target: ".footer-data", title: "Your data stays with you", body: "Everything is stored in this browser only. Export it as JSON any time from the footer, or reset to see this tour again. Press ? to replay it." }
  ];

  var tourEl = document.getElementById("tour");
  var spotlight = document.getElementById("tour-spotlight");
  var card = document.getElementById("tour-card");
  var stepEl = document.getElementById("tour-step");
  var titleEl = document.getElementById("tour-title");
  var bodyEl = document.getElementById("tour-body");
  var backBtn = document.getElementById("tour-back");
  var nextBtn = document.getElementById("tour-next");
  var closeBtn = document.getElementById("tour-close");
  var tourIndex = 0;
  var lastFocus = null;

  function tourSeen() {
    try { return localStorage.getItem(TOUR_KEY) === "1"; } catch (e) { return true; }
  }
  function markTourSeen() {
    try { localStorage.setItem(TOUR_KEY, "1"); } catch (e) {}
  }

  function positionTour() {
    var step = TOUR_STEPS[tourIndex];
    var target = document.querySelector(step.target);
    var rect = target ? target.getBoundingClientRect() : { top: 80, left: 20, width: 300, height: 200 };
    var pad = 8;
    spotlight.style.top = (rect.top - pad) + "px";
    spotlight.style.left = (rect.left - pad) + "px";
    spotlight.style.width = (rect.width + pad * 2) + "px";
    spotlight.style.height = (rect.height + pad * 2) + "px";

    stepEl.textContent = (tourIndex + 1) + " / " + TOUR_STEPS.length;
    titleEl.textContent = step.title;
    bodyEl.textContent = step.body;
    backBtn.disabled = tourIndex === 0;
    nextBtn.textContent = tourIndex === TOUR_STEPS.length - 1 ? "Finish" : "Next";

    var cw = card.offsetWidth, ch = card.offsetHeight;
    var top = rect.bottom + 16;
    if (top + ch > window.innerHeight - 12) top = Math.max(12, rect.top - ch - 16);
    var left = Math.min(Math.max(12, rect.left), window.innerWidth - cw - 12);
    card.style.top = top + "px";
    card.style.left = left + "px";
  }

  function showTourStep(i) {
    tourIndex = i;
    activateView(TOUR_STEPS[i].view);
    renderAll();
    requestAnimationFrame(positionTour);
    nextBtn.focus();
  }

  function startTour() {
    lastFocus = document.activeElement;
    tourEl.hidden = false;
    document.body.style.overflow = "hidden";
    showTourStep(0);
  }

  function endTour() {
    tourEl.hidden = true;
    document.body.style.overflow = "";
    markTourSeen();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  nextBtn.addEventListener("click", function () {
    if (tourIndex === TOUR_STEPS.length - 1) endTour();
    else showTourStep(tourIndex + 1);
  });
  backBtn.addEventListener("click", function () {
    if (tourIndex > 0) showTourStep(tourIndex - 1);
  });
  closeBtn.addEventListener("click", endTour);

  tourEl.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { endTour(); e.stopPropagation(); }
    else if (e.key === "ArrowRight" || e.key === "Enter") { nextBtn.click(); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { backBtn.click(); e.preventDefault(); }
    else if (e.key === "Tab") {
      var focusables = [backBtn, closeBtn, nextBtn].filter(function (b) { return !b.disabled; });
      var idx = focusables.indexOf(document.activeElement);
      if (e.shiftKey && (idx <= 0)) { focusables[focusables.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && idx === focusables.length - 1) { focusables[0].focus(); e.preventDefault(); }
    }
  });

  window.addEventListener("resize", function () {
    if (!tourEl.hidden) positionTour();
  });

  /* ---------- welcome + help + shortcuts ---------- */

  var welcome = document.getElementById("welcome");
  document.getElementById("tour-start").addEventListener("click", function () {
    welcome.hidden = true;
    startTour();
  });
  document.getElementById("tour-skip").addEventListener("click", function () {
    welcome.hidden = true;
    markTourSeen();
  });
  document.getElementById("help-btn").addEventListener("click", function () {
    startTour();
  });

  document.addEventListener("keydown", function (e) {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (!tourEl.hidden) return;
    var views = ["chart", "today", "horizons", "board", "review"];
    if (e.key >= "1" && e.key <= "5") activateView(views[Number(e.key) - 1]);
    else if (e.key === "?") startTour();
    else if (e.key === "n" || e.key === "N") {
      activateView("today");
      todoInput.focus();
      e.preventDefault();
    }
  });

  /* ---------- init ---------- */

  function renderAll() {
    renderTodos();
    renderArchived();
    renderHorizons();
    renderBoard();
    renderChart();
    renderReview();
  }

  applyTheme();
  renderAll();
  if (!tourSeen()) welcome.hidden = false;
})();
