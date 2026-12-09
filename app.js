/* Capstone Walkthroughs — small vanilla script. No dependencies, no build step. */
(function () {
  "use strict";

  var STORE_KEY = "capstone-progress-v1";

  /* ---------------- storage ---------------- */

  function readStore() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {};
    } catch (err) {
      return {};
    }
  }

  function writeStore(data) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
    } catch (err) {
      /* private mode / storage disabled: progress simply will not persist */
    }
  }

  /* ---------------- mobile navigation ---------------- */

  var navToggle = document.querySelector(".nav-toggle");
  var siteNav = document.querySelector(".site-nav");

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", function () {
      var open = siteNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---------------- copy buttons ---------------- */

  function addCopyButtons() {
    var blocks = document.querySelectorAll(".code");

    Array.prototype.forEach.call(blocks, function (block) {
      var pre = block.querySelector("pre");
      if (!pre) return;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = "Copy";

      btn.addEventListener("click", function () {
        var text = pre.innerText;

        function done() {
          btn.textContent = "Copied";
          btn.classList.add("copied");
          window.setTimeout(function () {
            btn.textContent = "Copy";
            btn.classList.remove("copied");
          }, 1400);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, fallback);
        } else {
          fallback();
        }

        function fallback() {
          var area = document.createElement("textarea");
          area.value = text;
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.top = "-1000px";
          document.body.appendChild(area);
          area.select();
          try { document.execCommand("copy"); done(); } catch (err) { /* ignore */ }
          document.body.removeChild(area);
        }
      });

      block.appendChild(btn);
    });
  }

  /* ---------------- step progress ---------------- */

  var pageId = document.body.getAttribute("data-page");
  var steps = Array.prototype.slice.call(document.querySelectorAll(".step"));

  function progressCard() {
    if (!pageId || !steps.length) return null;

    var toc = document.getElementById("toc");
    if (!toc) return null;

    var card = document.createElement("div");
    card.className = "progress-card";
    card.innerHTML =
      '<strong>Your progress</strong>' +
      '<div class="progress-meta" id="progress-meta">0 of ' + steps.length + ' steps done</div>' +
      '<div class="progress-track"><div class="progress-fill" id="progress-fill"></div></div>' +
      '<div class="toc-actions"><button type="button" class="done-btn" id="reset-progress">Reset</button></div>';

    toc.insertBefore(card, toc.firstChild);
    return card;
  }

  function setupProgress() {
    if (!pageId || !steps.length) return;

    var card = progressCard();
    var fill = card ? card.querySelector("#progress-fill") : null;
    var meta = card ? card.querySelector("#progress-meta") : null;
    var store = readStore();
    var entry = store[pageId] || { done: [], total: steps.length };
    var done = Array.isArray(entry.done) ? entry.done.slice() : [];

    function save() {
      var current = readStore();
      current[pageId] = { done: done.slice(), total: steps.length };
      writeStore(current);
    }

    function render() {
      steps.forEach(function (step) {
        var isDone = done.indexOf(step.id) !== -1;
        step.classList.toggle("is-done", isDone);
        var btn = step.querySelector(".done-btn");
        if (btn) {
          btn.setAttribute("aria-pressed", isDone ? "true" : "false");
          btn.textContent = isDone ? "Done" : "Mark done";
        }
        var link = document.querySelector('.toc a[href="#' + step.id + '"]');
        if (link) link.classList.toggle("done", isDone);
      });

      var pct = steps.length ? Math.round((done.length / steps.length) * 100) : 0;
      if (fill) fill.style.width = pct + "%";
      if (meta) meta.textContent = done.length + " of " + steps.length + " steps done";
    }

    steps.forEach(function (step) {
      if (!step.id) {
        step.id = "step-" + (steps.indexOf(step) + 1);
      }

      var head = step.querySelector(".step-head");
      if (!head) return;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "done-btn";
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = "Mark done";

      btn.addEventListener("click", function () {
        var i = done.indexOf(step.id);
        if (i === -1) {
          done.push(step.id);
        } else {
          done.splice(i, 1);
        }
        save();
        render();
      });

      head.appendChild(btn);
    });

    if (card) {
      var reset = card.querySelector("#reset-progress");
      reset.addEventListener("click", function () {
        done = [];
        save();
        render();
      });
    }

    render();
  }

  /* ---------------- table of contents + scrollspy ---------------- */

  function buildToc() {
    var toc = document.getElementById("toc");
    if (!toc) return;

    var list = document.createElement("ol");

    steps.forEach(function (step, i) {
      var heading = step.querySelector(".step-head h2");
      if (!heading) return;

      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = "#" + step.id;
      a.innerHTML =
        '<span class="toc-index">' + String(i + 1).padStart(2, "0") + "</span>" +
        '<span class="toc-text"></span>';
      a.querySelector(".toc-text").textContent = heading.textContent.replace(/^Step \d+\s*[—-]\s*/, "");
      li.appendChild(a);
      list.appendChild(li);
    });

    var title = document.createElement("p");
    title.className = "toc-title";
    title.textContent = "Walkthrough steps";
    toc.appendChild(title);
    toc.appendChild(list);

    // Extra links (rubric, resources) listed after the steps, if present.
    var extras = document.querySelectorAll("[data-toc-extra]");
    if (extras.length) {
      var extraTitle = document.createElement("p");
      extraTitle.className = "toc-title";
      extraTitle.textContent = "Also on this page";
      toc.appendChild(extraTitle);
      var extraList = document.createElement("ol");
      Array.prototype.forEach.call(extras, function (el) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = "#" + el.id;
        a.innerHTML = '<span class="toc-index">→</span><span class="toc-text"></span>';
        a.querySelector(".toc-text").textContent = el.getAttribute("data-toc-extra");
        li.appendChild(a);
        extraList.appendChild(li);
      });
      toc.appendChild(extraList);
    }
  }

  function scrollspy() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".toc a[href^='#']"));
    if (!links.length) return;

    var targets = links
      .map(function (link) {
        var id = link.getAttribute("href").slice(1);
        var el = document.getElementById(id);
        return el ? { link: link, el: el } : null;
      })
      .filter(Boolean);

    function update() {
      var offset = 120;
      var active = targets[0];

      targets.forEach(function (t) {
        if (t.el.getBoundingClientRect().top - offset <= 0) active = t;
      });

      links.forEach(function (l) { l.classList.remove("active"); });
      if (active) active.link.classList.add("active");
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------------- index page progress badges ---------------- */

  function paintCardProgress() {
    var badges = document.querySelectorAll("[data-progress-for]");
    if (!badges.length) return;
    var store = readStore();

    Array.prototype.forEach.call(badges, function (badge) {
      var key = badge.getAttribute("data-progress-for");
      var entry = store[key];
      if (!entry || !entry.done || !entry.total) return;
      badge.textContent = entry.done.length + " / " + entry.total + " steps done";
      badge.hidden = false;
    });
  }

  /* ---------------- mobile TOC toggle ---------------- */

  function tocMobileToggle() {
    var toc = document.querySelector(".toc");
    if (!toc) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-toggle toc-toggle";
    btn.textContent = "Steps";
    btn.setAttribute("aria-expanded", "false");
    btn.style.display = "none";
    btn.style.marginRight = "8px";

    var header = document.querySelector(".site-header");
    if (header) header.insertBefore(btn, header.querySelector(".site-nav"));

    function sync() {
      btn.style.display = window.innerWidth <= 1040 ? "block" : "none";
      if (window.innerWidth > 1040) toc.classList.remove("open");
    }

    btn.addEventListener("click", function () {
      var open = toc.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    window.addEventListener("resize", sync);
    sync();
  }

  function markCurrentPage() {
    var file = window.location.pathname.split("/").pop() || "index.html";
    var links = document.querySelectorAll(".site-nav a");
    Array.prototype.forEach.call(links, function (link) {
      var href = link.getAttribute("href");
      if (href === file) link.setAttribute("aria-current", "page");
    });
  }

  function init() {
    addCopyButtons();
    buildToc();
    setupProgress();
    scrollspy();
    paintCardProgress();
    tocMobileToggle();
    markCurrentPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
