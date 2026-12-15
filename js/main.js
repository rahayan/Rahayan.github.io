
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

  /* works detail modal */
  var WORK_INFO = {
    "Trading Bot": {
      desc: [
        "仮想通貨の自動取引Bot。不労所得を目指すこのプロジェクトのメインで、現在はペーパー検証と学習のフェーズ。",
        "複数のテクニカル指標と市場データを組み合わせた総合判定エンジン。トレンド、ボラティリティ、コストまで重ねて見て、単一シグナルでは動かさない。",
        "いきなり実戦には出さず、過去データでのバックテストと、仮想資金でのペーパー取引で検証してから進む方針で、検証で落ちた戦略は採用しない。",
        "損切り、ポジションサイズ、レバレッジの上限といったリスク管理はあらかじめルール化しておく。執行は決定的なコードのみで行い、判断の過程にAIは入れない。"
      ],
      status: "開発・検証中",
      tags: ["メイン", "Bot", "マルチ指標", "総合判定", "バックテスト", "ペーパー取引"]
    },
    "Rust Browser": {
      desc: "純Rustの低メモリWebブラウザ。現在苦戦中。",
      status: "苦戦中",
      tags: ["Rust", "苦戦中"]
    },
    "Discord Bot": {
      desc: "Discord向けBot開発。サーバー管理や自動化など。",
      status: "開発中",
      tags: ["Discord", "Bot", "開発中"]
    },
    "VRChat": {
      desc: "アバター・ワールドまわりの制作。BOOTHで頒布中。",
      status: "制作中",
      tags: ["VRChat", "アバター・ワールド", "制作中"],
      links: [{ label: "BOOTH（H0zK1）", href: "https://h0zk1.booth.pm/" }]
    }
  };
  var modalBackdrop = document.getElementById("work-modal");
  if (modalBackdrop && worksGrid && workCards) {
    var modalTitle = document.getElementById("modal-title");
    var modalDesc = document.getElementById("modal-desc");
    var modalStatus = document.getElementById("modal-status");
    var modalLinks = document.getElementById("modal-links");
    var modalTags = document.getElementById("modal-tags");
    var modalCat = document.getElementById("modal-cat");
    var modalState = document.getElementById("modal-state");
    var modalClose = document.getElementById("modal-close");
    var modalOpen = false;
    var lastCard = null;
    var closeTimer = null;
    var reducedMotionModal = window.matchMedia("(prefers-reduced-motion: reduce)");

    function openModal(card) {
      var titleEl = card.querySelector("h3");
      var title = titleEl ? titleEl.textContent.trim() : "";
      var descEl = card.querySelector("p");
      var footB = card.querySelector(".foot b");
      var footSpan = card.querySelector(".foot span");
      var cat = footB ? footB.textContent.trim() : "";
      var info = WORK_INFO[title];
      var state = info ? info.status :
        (footSpan ? footSpan.textContent.trim() : "");

      modalTitle.textContent = title;
      modalDesc.innerHTML = "";
      var descParas = info && info.desc
        ? (Array.isArray(info.desc) ? info.desc : [info.desc])
        : [descEl ? descEl.textContent.trim() : ""];
      descParas.forEach(function (text) {
        if (!text) return;
        var p = document.createElement("p");
        p.textContent = text;
        modalDesc.appendChild(p);
      });
      modalStatus.textContent = state;
      modalCat.textContent = cat;
      modalState.textContent = state;

      modalLinks.innerHTML = "";
      if (info && info.links) {
        info.links.forEach(function (link) {
          var a = document.createElement("a");
          a.href = link.href;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = link.label;
          var arr = document.createElement("span");
          arr.className = "arr";
          arr.setAttribute("aria-hidden", "true");
          arr.textContent = "↗";
          a.appendChild(arr);
          modalLinks.appendChild(a);
        });
      }

      modalTags.innerHTML = "";
      var tags = [];
      if (info && info.tags) {
        tags = info.tags.slice();
      } else {
        if (card.querySelector(".main-chip")) tags.push("メイン");
        [cat, state].forEach(function (t) {
          if (t && tags.indexOf(t) === -1) tags.push(t);
        });
      }
      tags.forEach(function (t) {
        var s = document.createElement("span");
        s.textContent = t;
        modalTags.appendChild(s);
      });

      lastCard = card;
      if (closeTimer) { window.clearTimeout(closeTimer); closeTimer = null; }
      modalBackdrop.hidden = false;
      document.body.classList.add("modal-open");
      modalOpen = true;
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          modalBackdrop.classList.add("open");
          modalClose.focus();
        });
      });
    }

    function closeModal() {
      if (!modalOpen) return;
      modalOpen = false;
      modalBackdrop.classList.remove("open");
      document.body.classList.remove("modal-open");
      var finish = function () {
        modalBackdrop.hidden = true;
        closeTimer = null;
        if (lastCard) lastCard.focus({ preventScroll: true });
      };
      if (reducedMotionModal.matches) finish();
      else closeTimer = window.setTimeout(finish, 300);
    }

    workCards.forEach(function (card) {
      var titleEl = card.querySelector("h3");
      var title = titleEl ? titleEl.textContent.trim() : "作品";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-haspopup", "dialog");
      card.setAttribute("aria-label", title + "の詳細を開く");
      var chip = document.createElement("span");
      chip.className = "detail-chip";
      chip.setAttribute("aria-hidden", "true");
      chip.innerHTML = '詳細<span class="arr">↗</span>';
      card.appendChild(chip);
      card.addEventListener("click", function () { openModal(card); });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          openModal(card);
        }
      });
    });

    modalClose.addEventListener("click", closeModal);
    modalBackdrop.addEventListener("click", function (e) {
      if (e.target === modalBackdrop) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (!modalOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
      } else if (e.key === "Tab") {
        var focusables = modalBackdrop.querySelectorAll(
          "button, [href], [tabindex]:not([tabindex='-1'])");
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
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
