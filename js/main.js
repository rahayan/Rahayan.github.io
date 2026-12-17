
(function(){
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // scroll progress
  var bar = document.getElementById('progress');
  function onScroll(){
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
  }
  document.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  // cursor glow (lerped) + background cube parallax
  var pointer = {x:-9999, y:-9999};
  var glowPos = {x:window.innerWidth / 2, y:window.innerHeight / 3};
  var glowEl = document.getElementById('glow');
  var bgCube = document.querySelector('.bg-cube');
  window.addEventListener('pointermove', function(e){
    pointer.x = e.clientX; pointer.y = e.clientY;
  }, {passive:true});
  document.addEventListener('scroll', function(){
    if (bgCube && !reduced){
      bgCube.style.translate = '0 ' + (-window.scrollY * 0.05) + 'px';
    }
  }, {passive:true});

  // in-page navigation without leaving #hash in the URL
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click', function(e){
      var target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({behavior: reduced ? 'auto' : 'smooth', block:'start'});
      try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (err) {}
    });
  });

  // scrollspy (top nav)
  var spyLinks = document.querySelectorAll('[data-spy]');
  var current = null;
  function setActive(id){
    if (id === current) return;
    current = id;
    spyLinks.forEach(function(a){
      a.classList.toggle('active', a.getAttribute('data-spy') === id);
    });
  }
  if ('IntersectionObserver' in window){
    var spy = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting) setActive(e.target.id);
      });
    }, {rootMargin:'-30% 0px -60% 0px'});
    ['works','skills','about','links'].forEach(function(id){
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });

    // reveal index rows as they enter
    var revealTargets = document.querySelectorAll(
      '.sec-head, .work, .duo h3, .rows li, .bio p, .about-mark, .link-row, footer'
    );
    var revealer = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting){
          e.target.classList.add('in');
          revealer.unobserve(e.target);
          var d = parseInt(e.target.style.transitionDelay, 10) || 0;
          setTimeout(function(){ e.target.style.transitionDelay = '0ms'; }, d + 800);
        }
      });
    }, {rootMargin:'0px 0px -8% 0px', threshold:0.08});
    revealTargets.forEach(function(el, i){
      el.classList.add('reveal');
      var sib = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.transitionDelay = Math.min(Math.max(sib, 0), 6) * 75 + 'ms';
      revealer.observe(el);
    });
  }

  // live JST clock + date
  var clockEl = document.getElementById('clock');
  var dateEl = document.getElementById('statusDate');
  var timeFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Asia/Tokyo', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
  });
  var dateFmt = new Intl.DateTimeFormat('ja-JP', {
    timeZone:'Asia/Tokyo', year:'numeric', month:'2-digit', day:'2-digit', weekday:'short'
  });
  var lastClock = '';
  function tickClock(){
    var now = new Date();
    var text = timeFmt.format(now);
    if (text !== lastClock){
      lastClock = text;
      clockEl.textContent = text;
      if (!reduced && lastClock !== ''){
        clockEl.classList.remove('tick');
        void clockEl.offsetWidth;
        clockEl.classList.add('tick');
      }
      var parts = {};
      dateFmt.formatToParts(now).forEach(function(p){ parts[p.type] = p.value; });
      dateEl.textContent = parts.year + '/' + parts.month + '/' + parts.day +
        '(' + parts.weekday + ')・東京';
    }
  }
  tickClock();
  setInterval(tickClock, 250);

  // count up the works stat once on load
  var countEl = document.querySelector('.stat b');
  if (countEl && !reduced){
    var target = parseInt(countEl.textContent, 10);
    if (!isNaN(target) && target > 0){
      var start = null;
      countEl.textContent = '0';
      var stepCount = function(ts){
        if (!start) start = ts;
        var k = Math.min(1, (ts - start) / 900);
        countEl.textContent = String(Math.round(target * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(stepCount);
      };
      setTimeout(function(){ requestAnimationFrame(stepCount); }, 450);
    }
  }

  // viewport size in the status panel
  var sizeEl = document.getElementById('viewportSize');
  function updateSize(){
    sizeEl.textContent = window.innerWidth + '×' + window.innerHeight;
  }
  updateSize();

  // dot-grid waves: faint page background + stronger band inside the hero
  function makeWave(canvas, opts){
    if (!canvas || !canvas.getContext) return null;
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0;
    function resize(){
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function draw(t){
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);
      var cols = Math.ceil(W / opts.gapX), rows = Math.ceil(H / opts.gapY);
      var mx = -9999, my = -9999;
      if (opts.interactive && pointer.x > -9000){
        var rect = canvas.getBoundingClientRect();
        mx = pointer.x - rect.left; my = pointer.y - rect.top;
      }
      for (var y = 0; y <= rows; y++){
        for (var x = 0; x <= cols; x++){
          var px = x * opts.gapX, py = y * opts.gapY;
          var wave = Math.sin(px * opts.freqX + py * opts.freqY - t * opts.speed);
          var lift = (wave + 1) / 2;
          var fade = opts.fadeEdges
            ? Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, px / W))), 0.45)
            : 1;
          var boost = 0;
          if (mx > -9000){
            var dx = px - mx, dy = py - my;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 115) boost = 1 - dist / 115;
          }
          var r = opts.rMin + lift * opts.rVar + boost * 2.8;
          var red = ((x * 7 + y * 13) % opts.redEvery === 0);
          ctx.beginPath();
          ctx.arc(px, py + wave * opts.bob, r, 0, Math.PI * 2);
          ctx.fillStyle = red
            ? 'rgba(232,38,63,' + Math.min(1, (opts.redAlpha + lift * opts.redAlphaVar) * fade + boost * 0.4).toFixed(3) + ')'
            : 'rgba(242,240,235,' + Math.min(1, (opts.alpha + lift * opts.alphaVar) * fade + boost * 0.45).toFixed(3) + ')';
          ctx.fill();
        }
      }
    }
    resize();
    return {resize:resize, draw:draw};
  }

  var bgWave = makeWave(document.getElementById('dotwave'), {
    gapX:34, gapY:34, freqX:0.012, freqY:0.016, speed:0.0011,
    rMin:0.9, rVar:1.3, bob:3, redEvery:31,
    alpha:0.025, alphaVar:0.07, redAlpha:0.05, redAlphaVar:0.16, fadeEdges:false
  });
  var heroWave = makeWave(document.getElementById('heroDots'), {
    gapX:24, gapY:21, freqX:0.034, freqY:0.055, speed:0.0021,
    rMin:1.4, rVar:2.4, bob:4, redEvery:17,
    alpha:0.22, alphaVar:0.55, redAlpha:0.4, redAlphaVar:0.5, fadeEdges:true, interactive:true
  });

  function drawAll(t){
    if (bgWave) bgWave.draw(t);
    if (heroWave) heroWave.draw(t);
  }
  window.addEventListener('resize', function(){
    updateSize();
    if (bgWave) bgWave.resize();
    if (heroWave) heroWave.resize();
    if (reduced) drawAll(0);
  });
  if (reduced){
    drawAll(0);
  } else {
    var raf = function(t){
      drawAll(t);
      if (glowEl){
        glowPos.x += ((pointer.x > -9000 ? pointer.x : glowPos.x) - glowPos.x) * 0.08;
        glowPos.y += ((pointer.y > -9000 ? pointer.y : glowPos.y) - glowPos.y) * 0.08;
        glowEl.style.transform = 'translate(' + (glowPos.x - 130) + 'px,' + (glowPos.y - 130) + 'px)';
      }
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }
  // works: collapse beyond 5 behind もっと見る
  var works = document.querySelectorAll('#works .work');
  var moreBtn = document.querySelector('.works-more');
  if (moreBtn && works.length > 5) {
    var extra = Array.prototype.slice.call(works, 5);
    extra.forEach(function(w){ w.classList.add('work-hidden'); });
    moreBtn.hidden = false;
    moreBtn.querySelector('.works-more-count').textContent = 'あと' + extra.length + '件';
    moreBtn.addEventListener('click', function(){
      var open = moreBtn.getAttribute('aria-expanded') === 'true';
      extra.forEach(function(w){ w.classList.toggle('work-hidden', open); });
      moreBtn.setAttribute('aria-expanded', String(!open));
      moreBtn.querySelector('.works-more-label').textContent = open ? 'もっと見る' : '閉じる';
    });
  }
})();

/* loading screen: show at least 0.5s */
(function(){var s=Date.now();function d(){setTimeout(function(){document.body.classList.add("loaded")},Math.max(0,500-(Date.now()-s)))}if(document.readyState==="complete")d();else window.addEventListener("load",d);setTimeout(function(){document.body.classList.add("loaded")},3500)})();
/* keep URL clean */
(function(){if(location.hash)history.replaceState(null,"",location.pathname+location.search);document.querySelectorAll('a[href^="#"]').forEach(function(a){a.addEventListener("click",function(e){var t=document.querySelector(a.getAttribute("href"));if(t){e.preventDefault();t.scrollIntoView({behavior:"smooth"})}})})})();
