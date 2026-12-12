/* The Long Chart — state + rendering. Data persists to localStorage. */
(function () {
  "use strict";

  var STORE_KEY = "long-chart-v1";

  var defaultState = function () {
    return {
      theme: null, // null = follow system
      todos: [],   // { id, text, done }
      horizons: {}, // { "1": { goal, pct }, ... "10": ... }
      pins: []     // { id, img, cap }
    };
  };

  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      var base = defaultState();
      return {
        theme: parsed.theme || null,
        todos: Array.isArray(parsed.todos) ? parsed.todos : [],
        horizons: parsed.horizons && typeof parsed.horizons === "object" ? parsed.horizons : {},
        pins: Array.isArray(parsed.pins) ? parsed.pins : []
      };
    } catch (e) {
      return defaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      /* storage full or blocked — app still works in memory */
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

  var tabs = document.querySelectorAll(".tab");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      activateView(tab.getAttribute("data-view"));
    });
  });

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
  }

  /* ---------- chart ---------- */

  var SVG_NS = "http://www.w3.org/2000/svg";
  var RING_MIN = 46, RING_STEP = 21, CX = 260, CY = 260;

  function renderChart() {
    var svg = document.getElementById("chart-svg");
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    for (var year = 10; year >= 1; year--) {
      var r = RING_MIN + (year - 1) * RING_STEP;
      var h = state.horizons[String(year)] || { goal: "", pct: 0 };
      var pct = Math.min(100, Math.max(0, Number(h.pct) || 0));
      var circ = 2 * Math.PI * r;

      var track = document.createElementNS(SVG_NS, "circle");
      track.setAttribute("cx", CX); track.setAttribute("cy", CY); track.setAttribute("r", r);
      track.setAttribute("class", "ring-track");
      svg.appendChild(track);

      if (pct > 0) {
        var prog = document.createElementNS(SVG_NS, "circle");
        prog.setAttribute("cx", CX); prog.setAttribute("cy", CY); prog.setAttribute("r", r);
        prog.setAttribute("class", "ring-prog");
        prog.setAttribute("stroke-dasharray", (circ * pct / 100) + " " + circ);
        prog.setAttribute("transform", "rotate(-90 " + CX + " " + CY + ")");
        svg.appendChild(prog);
      }

      var label = document.createElementNS(SVG_NS, "text");
      label.setAttribute("x", CX); label.setAttribute("y", CY - r - 6);
      label.setAttribute("class", "ring-label");
      label.textContent = year + "y";
      label.addEventListener("click", function (y) {
        return function () { activateView("horizons"); focusHorizon(y); };
      }(year));
      svg.appendChild(label);
    }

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
  var todoList = document.getElementById("todo-list");

  todoForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = todoInput.value.trim();
    if (!text) return;
    state.todos.unshift({ id: uid(), text: text, done: false });
    todoInput.value = "";
    save();
    renderTodos();
  });

  function renderTodos() {
    todoList.innerHTML = "";
    state.todos.forEach(function (t) {
      var li = document.createElement("li");
      li.className = "todo-item" + (t.done ? " is-done" : "");

      var check = document.createElement("input");
      check.type = "checkbox";
      check.className = "todo-check";
      check.checked = t.done;
      check.setAttribute("aria-label", "Mark done: " + t.text);
      check.addEventListener("change", function () {
        t.done = check.checked;
        save();
        renderTodos();
      });

      var span = document.createElement("span");
      span.className = "todo-text";
      span.textContent = t.text;

      var del = document.createElement("button");
      del.className = "todo-del";
      del.type = "button";
      del.textContent = "✕";
      del.setAttribute("aria-label", "Delete: " + t.text);
      del.addEventListener("click", function () {
        state.todos = state.todos.filter(function (x) { return x.id !== t.id; });
        save();
        renderTodos();
      });

      li.appendChild(check); li.appendChild(span); li.appendChild(del);
      todoList.appendChild(li);
    });

    var left = state.todos.filter(function (t) { return !t.done; }).length;
    document.getElementById("todo-count").textContent =
      state.todos.length === 0 ? "" : left + " of " + state.todos.length + " remaining";
    document.getElementById("todo-empty").style.display = state.todos.length ? "none" : "";
  }

  /* ---------- horizons ---------- */

  var horizonList = document.getElementById("horizon-list");

  function renderHorizons() {
    horizonList.innerHTML = "";
    for (var year = 1; year <= 10; year++) {
      (function (y) {
        var h = state.horizons[String(y)] || { goal: "", pct: 0 };

        var card = document.createElement("div");
        card.className = "horizon";
        card.setAttribute("data-year", String(y));

        var head = document.createElement("div");
        head.className = "horizon-head";
        var yr = document.createElement("span");
        yr.className = "horizon-year";
        yr.textContent = y + (y === 1 ? " year" : " years");
        var goal = document.createElement("input");
        goal.className = "horizon-goal";
        goal.type = "text";
        goal.maxLength = 120;
        goal.placeholder = "What should be true " + y + (y === 1 ? " year" : " years") + " from now?";
        goal.value = h.goal || "";
        goal.addEventListener("change", function () {
          state.horizons[String(y)] = { goal: goal.value.trim(), pct: Number(h.pct) || 0 };
          save();
        });
        head.appendChild(yr); head.appendChild(goal);

        var foot = document.createElement("div");
        foot.className = "horizon-foot";
        var range = document.createElement("input");
        range.type = "range";
        range.className = "horizon-range";
        range.min = "0"; range.max = "100"; range.step = "5";
        range.value = String(h.pct || 0);
        range.setAttribute("aria-label", y + " year horizon progress");
        var pct = document.createElement("span");
        pct.className = "horizon-pct";
        pct.textContent = (h.pct || 0) + "%";
        range.addEventListener("input", function () {
          pct.textContent = range.value + "%";
        });
        range.addEventListener("change", function () {
          state.horizons[String(y)] = { goal: goal.value.trim(), pct: Number(range.value) };
          save();
          renderChart();
        });
        foot.appendChild(range); foot.appendChild(pct);

        card.appendChild(head); card.appendChild(foot);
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
        img.addEventListener("error", function () {
          img.remove();
        });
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

  /* ---------- init ---------- */

  applyTheme();
  renderTodos();
  renderHorizons();
  renderBoard();
  renderChart();
})();
