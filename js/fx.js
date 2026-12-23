/* Flux FX — animações de entrada, efeitos de scroll, contadores, destaque
   desenhado e carrossel de depoimentos. Mesmas convenções do Elementor:
   data-anim="fadeInUp" (= _animation), data-anim-delay (ms),
   data-fx-motion-y="-3" (= motion_fx translateY, velocidade/direção). */
(function () {
  var root = document.documentElement;
  var editing = false;
  try {
    editing = window.parent !== window && /^\/editor\//.test(window.parent.location.pathname);
  } catch (e) {}
  root.classList.add(editing ? "fx-editing" : "fx-js");

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function onView(els, cb, opts) {
    if (!("IntersectionObserver" in window)) { els.forEach(cb); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { io.unobserve(en.target); cb(en.target); }
      });
    }, opts || { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }
  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  /* ---- entrada ---- */
  var animEls = all("[data-anim]");
  if (!editing && !reduce) {
    animEls.forEach(function (el) { el.style.visibility = "hidden"; });
    onView(animEls, function (el) {
      var d = parseInt(el.getAttribute("data-anim-delay") || "0", 10);
      setTimeout(function () {
        el.style.visibility = "";
        el.style.animationName = el.getAttribute("data-anim");
        el.style.animationDuration = "1.1s";
        el.style.animationFillMode = "both";
        el.style.animationTimingFunction = "cubic-bezier(.2,.8,.2,1)";
        // libera o transform pro efeito de scroll depois que a entrada acaba
        el.addEventListener("animationend", function done(ev) {
          if (ev.target !== el) return;
          el.removeEventListener("animationend", done);
          el.style.animationName = ""; el.style.animationDuration = "";
          el.style.animationFillMode = ""; el.style.animationTimingFunction = "";
        });
      }, d);
    });
  }

  /* ---- destaque desenhado à mão ---- */
  var hls = all(".fx-highlight");
  if (editing || reduce) hls.forEach(function (el) { el.classList.add("is-drawn"); });
  else onView(hls, function (el) { el.classList.add("is-drawn"); });

  /* ---- contadores ---- */
  var counters = all(".elementor-counter-number[data-to-value]");
  function runCounter(el) {
    var to = parseFloat(el.getAttribute("data-to-value")) || 0;
    var from = parseFloat(el.getAttribute("data-from-value")) || 0;
    var dur = parseInt(el.getAttribute("data-duration") || "2000", 10);
    var dec = (String(to).split(".")[1] || "").length;
    var t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var v = from + (to - from) * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  counters.forEach(function (el) { el.textContent = el.getAttribute("data-to-value"); });
  // navigator.webdriver: captura da miniatura da galeria — mostra o número final.
  if (!editing && !reduce && !navigator.webdriver) {
    counters.forEach(function (el) { el.textContent = el.getAttribute("data-from-value") || "0"; });
    onView(counters, runCounter);
  }

  /* ---- efeitos de scroll (parallax) ---- */
  var motion = all("[data-fx-motion-y]");
  if (!editing && !reduce && motion.length) {
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      motion.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var speed = parseFloat(el.getAttribute("data-fx-motion-y")) || 0;
        var progress = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
        el.style.transform = "translate3d(0," + (progress * speed * 30).toFixed(1) + "px,0)";
      });
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---- carrossel de depoimentos ---- */
  all("[data-fx-slider]").forEach(function (slider) {
    var track = slider.querySelector(".fx-testi-track");
    var slides = track ? track.children : [];
    if (!track || slides.length < 2 || editing) return;
    var i = 0, timer;
    function go(n) {
      i = (n + slides.length) % slides.length;
      track.style.transform = "translateX(" + (-100 * i) + "%)";
    }
    function auto() { clearInterval(timer); timer = setInterval(function () { go(i + 1); }, 6000); }
    var prev = slider.parentElement.querySelector("[data-fx-prev]");
    var next = slider.parentElement.querySelector("[data-fx-next]");
    if (prev) prev.addEventListener("click", function () { go(i - 1); auto(); });
    if (next) next.addEventListener("click", function () { go(i + 1); auto(); });
    auto();
  });

  /* ---- perguntas (toggle do Elementor) ---- */
  all(".elementor-toggle").forEach(function (box) {
    var items = Array.prototype.slice.call(box.querySelectorAll(".elementor-toggle-item"));
    function setOpen(it, open) {
      it.classList.toggle("is-open", open);
      var c = it.querySelector(".elementor-tab-content");
      if (c) c.style.display = open ? "block" : "none";
    }
    items.forEach(function (it, i) {
      setOpen(it, editing); // fechadas, igual ao widget do Elementor
      var t = it.querySelector(".elementor-tab-title");
      if (t && !editing) t.addEventListener("click", function () {
        var open = !it.classList.contains("is-open");
        items.forEach(function (o) { setOpen(o, false); });
        setOpen(it, open);
      });
    });
  });
})();
