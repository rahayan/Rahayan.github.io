
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("anim");
  }


(function () {
  "use strict";

  /* live JST clock */
  var clockEl = document.getElementById("clock");
  var dateEl = document.getElementById("clock-date");
  var timeFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit",
    second: "2-digit", hour12: false
  });
  var dateFmt = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit",
    weekday: "short"
  });
  function tick() {
    var now = new Date();
    clockEl.innerHTML = timeFmt.format(now).replace(/:/g, '<span class="colon">:</span>');
    dateEl.textContent = dateFmt.format(now) + "・東京";
  }
  tick();
  setInterval(tick, 1000);

  /* viewport size readout */
  var viewEl = document.getElementById("view-size");
  function view() {
    viewEl.textContent = window.innerWidth + "×" + window.innerHeight;
  }
  view();
  window.addEventListener("resize", view);

  /* dot grid ripple under the title */
  var grid = document.getElementById("dot-grid");
  if (grid && grid.getContext) {
    var ctx = grid.getContext("2d");
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var spacing = 18;

    function drawDots(t) {
      var w = grid.clientWidth, h = grid.clientHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (grid.width !== Math.round(w * dpr) || grid.height !== Math.round(h * dpr)) {
        grid.width = Math.round(w * dpr);
        grid.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      var cols = Math.floor(w / spacing);
      var rows = Math.floor(h / spacing);
      var ox = (w - (cols - 1) * spacing) / 2;
      var oy = (h - (rows - 1) * spacing) / 2;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var x = ox + c * spacing;
          var y = oy + r * spacing;
          var wave = 0.5 + 0.5 * Math.sin(c * 0.42 + r * 0.85 - t * 0.0016);
          var swell = wave * wave;
          var radius = 1 + 2.1 * swell;
          var alpha = 0.14 + 0.62 * swell;
          var red = (c * 3 + r * 5) % 11 === 0;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fillStyle = red
            ? "rgba(217,58,82," + (0.25 + 0.65 * swell).toFixed(3) + ")"
            : "rgba(245,245,245," + alpha.toFixed(3) + ")";
          ctx.fill();
        }
      }
    }

    if (reduced) {
      drawDots(0);
      window.addEventListener("resize", function () { drawDots(0); });
    } else {
      var raf = null;
      var loop = function (t) {
        drawDots(t);
        raf = window.requestAnimationFrame(loop);
      };
      raf = window.requestAnimationFrame(loop);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && raf === null) {
              raf = window.requestAnimationFrame(loop);
            } else if (!entry.isIntersecting && raf !== null) {
              window.cancelAnimationFrame(raf);
              raf = null;
            }
          });
        }).observe(grid);
      }
    }
  }

  /* works: show the first 5, expand the rest on demand */
  var worksGrid = document.getElementById("works-grid");
  if (worksGrid) {
    var workCards = Array.prototype.slice.call(worksGrid.querySelectorAll(".slot"));
    var worksState = document.querySelector("#works .sec-head .state");
    if (worksState) worksState.textContent = workCards.length + "件";
    var worksStat = document.querySelector(".stats .stat b");
    if (worksStat) worksStat.textContent = workCards.length;

    var WORKS_LIMIT = 5;
    if (workCards.length > WORKS_LIMIT) {
      var extras = workCards.slice(WORKS_LIMIT);
      var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      extras.forEach(function (el) { el.classList.add("work-collapsed"); });

      var moreWrap = document.createElement("div");
      moreWrap.className = "works-more";
      var moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "pill ghost surface";
      moreBtn.setAttribute("aria-expanded", "false");
      moreBtn.setAttribute("aria-controls", "works-grid");
      var moreLabel = document.createElement("span");
      var moreChev = document.createElement("span");
      moreChev.className = "chev";
      moreChev.setAttribute("aria-hidden", "true");
      moreChev.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none">' +
        '<path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2.2" ' +
        'stroke-linecap="round" stroke-linejoin="round"/></svg>';
      moreBtn.appendChild(moreLabel);
      moreBtn.appendChild(moreChev);
      moreWrap.appendChild(moreBtn);
      worksGrid.parentNode.insertBefore(moreWrap, worksGrid.nextSibling);

      var expanded = false;
      var busy = false;
      function setMoreLabel() {
        moreLabel.textContent = expanded
          ? "閉じる"
          : "もっと表示（あと" + extras.length + "件）";
        moreBtn.setAttribute("aria-expanded", String(expanded));
      }
      setMoreLabel();

      moreBtn.addEventListener("click", function () {
        if (busy) return;
        expanded = !expanded;
        setMoreLabel();
        if (expanded) {
          extras.forEach(function (el, i) {
            el.classList.remove("work-collapsed", "work-leaving", "in");
            el.style.setProperty("--d", (i * 0.08) + "s");
          });
          void worksGrid.offsetWidth; /* restart the reveal animation */
          extras.forEach(function (el) { el.classList.add("in"); });
        } else if (reducedMotion) {
          extras.forEach(function (el) { el.classList.add("work-collapsed"); });
          moreBtn.scrollIntoView({ block: "center" });
        } else {
          busy = true;
          extras.forEach(function (el) { el.classList.add("work-leaving"); });
          window.setTimeout(function () {
            extras.forEach(function (el) {
              el.classList.add("work-collapsed");
              el.classList.remove("work-leaving");
            });
            busy = false;
            moreBtn.scrollIntoView({ block: "center", behavior: "smooth" });
          }, 320);
        }
      });
    }
  }

  /* works detail chip */
  if (workCards) {
    workCards.forEach(function (card) {
      var chip = document.createElement("span");
      chip.className = "detail-chip";
      chip.setAttribute("aria-hidden", "true");
      chip.innerHTML = '詳細<span class="arr">↗</span>';
      card.appendChild(chip);
    });
  }

  /* reveal panels on load / scroll */
  var items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    items.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  items.forEach(function (el) { io.observe(el); });
})();

/* keep URL clean: no #hash */
(function () {
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var t = document.querySelector(a.getAttribute("href"));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth" }); }
    });
  });
})();

/* loading screen: show at least 0.5s */
(function () {
  var start = Date.now();
  function done() {
    var wait = Math.max(0, 500 - (Date.now() - start));
    setTimeout(function () { document.body.classList.add("loaded"); }, wait);
  }
  if (document.readyState === "complete") done();
  else window.addEventListener("load", done);
  setTimeout(function () { document.body.classList.add("loaded"); }, 3500);
})();
