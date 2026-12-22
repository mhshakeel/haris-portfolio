// Portfolio v3. Everything here is enhancement: the page reads fine without it.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const root = document.documentElement;
  if (!reduced) root.classList.add("anim");

  /* ---------------- header: hide on scroll down, show on scroll up ---------------- */
  const header = document.querySelector(".top");
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    header.classList.toggle("is-scrolled", y > 10);
    header.classList.toggle("is-hidden", y > 400 && y > lastY + 4);
    if (y < lastY - 4) header.classList.remove("is-hidden");
    lastY = y;
  }, { passive: true });

  /* ---------------- hero network canvas ---------------- */
  const canvas = document.querySelector(".hero__net");
  const ctx = canvas.getContext("2d");
  const NODES = [
    { id: "sf", label: "Salesforce", hub: true, x: 0.70, y: 0.48, mx: 0.62, my: 0.30 },
    { id: "erp", label: "Epicor ERP", x: 0.90, y: 0.22, mx: 0.88, my: 0.12 },
    { id: "store", label: "B2B Store", x: 0.94, y: 0.56, mx: 0.92, my: 0.42 },
    { id: "web", label: "Website", x: 0.82, y: 0.82, mx: 0.80, my: 0.62 },
    { id: "woo", label: "WooCommerce", x: 0.64, y: 0.88, mx: 0.20, my: 0.70 },
    { id: "zoom", label: "Zoom", x: 0.60, y: 0.20, mx: 0.30, my: 0.10 },
    { id: "pardot", label: "Pardot", x: 0.74, y: 0.10, mx: 0.62, my: 0.05 },
    { id: "slack", label: "Slack", x: 0.98, y: 0.36, mx: 0.95, my: 0.25 },
    { id: "zoho", label: "Zoho", x: 0.66, y: 0.70, mx: 0.40, my: 0.55 },
    { id: "git", label: "GitHub", x: 0.58, y: 0.62, mx: 0.10, my: 0.40 },
  ];
  const EDGES = [["sf","erp"],["sf","store"],["sf","web"],["sf","zoom"],["sf","pardot"],["sf","slack"],["sf","git"],["sf","zoho"],["erp","store"],["zoho","woo"],["pardot","zoom"],["web","woo"]];
  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
  let W = 0, H = 0, dpr = 1, mobile = false;
  const mouse = { x: -9999, y: -9999 };
  const packets = [];

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mobile = W < 760;
    NODES.forEach((n) => {
      n.bx = (mobile ? n.mx : n.x) * W;
      n.by = (mobile ? n.my : n.y) * H;
      if (n.px === undefined) { n.px = n.bx; n.py = n.by; }
    });
  }

  function spawn() {
    const e = EDGES[(Math.random() * EDGES.length) | 0];
    const flip = Math.random() < 0.5;
    packets.push({ a: byId[flip ? e[1] : e[0]], b: byId[flip ? e[0] : e[1]], t: 0, v: 0.004 + Math.random() * 0.006, cool: Math.random() < 0.3 });
  }

  let running = false, raf = 0, tick = 0;
  function frame() {
    tick++;
    ctx.clearRect(0, 0, W, H);

    // faint dot grid
    ctx.fillStyle = "rgba(242,239,232,0.05)";
    for (let x = 20; x < W; x += 36) for (let y = 20; y < H; y += 36) ctx.fillRect(x, y, 1.2, 1.2);

    // nodes drift gently and lean toward the cursor
    NODES.forEach((n, i) => {
      const dx = mouse.x - n.bx, dy = mouse.y - n.by, d = Math.hypot(dx, dy);
      const pull = d < 220 ? (1 - d / 220) * 18 : 0;
      const tx = n.bx + Math.sin(tick * 0.008 + i) * 6 + (d ? (dx / d) * pull : 0);
      const ty = n.by + Math.cos(tick * 0.007 + i * 1.7) * 6 + (d ? (dy / d) * pull : 0);
      n.px += (tx - n.px) * 0.08; n.py += (ty - n.py) * 0.08;
      n.glow = d < 180 ? 1 - d / 180 : 0;
    });

    // edges
    EDGES.forEach(([a, b]) => {
      const A = byId[a], B = byId[b];
      const g = Math.max(A.glow, B.glow);
      ctx.strokeStyle = `rgba(242,239,232,${0.1 + g * 0.35})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(B.px, B.py); ctx.stroke();
    });

    // packets
    if (tick % (mobile ? 22 : 12) === 0 && packets.length < 40) spawn();
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      p.t += p.v;
      if (p.t >= 1) { packets.splice(i, 1); continue; }
      const x = p.a.px + (p.b.px - p.a.px) * p.t, y = p.a.py + (p.b.py - p.a.py) * p.t;
      const col = p.cool ? "92,200,255" : "255,107,44";
      const grd = ctx.createRadialGradient(x, y, 0, x, y, 12);
      grd.addColorStop(0, `rgba(${col},0.9)`); grd.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgb(${col})`; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
    }

    // node chips
    ctx.font = `500 ${mobile ? 11 : 13}px "JetBrains Mono", monospace`;
    ctx.textBaseline = "middle";
    NODES.forEach((n) => {
      const padX = n.hub ? 16 : 11, h = n.hub ? 38 : 30;
      const w = ctx.measureText(n.label).width + padX * 2;
      const cxl = Math.min(Math.max(n.px, w / 2 + 8), W - w / 2 - 8);
      const x = cxl - w / 2, y = n.py - h / 2;
      ctx.fillStyle = n.hub ? "rgba(36,20,13,0.95)" : `rgba(26,28,36,${0.85 + n.glow * 0.15})`;
      ctx.strokeStyle = n.hub ? "rgba(255,107,44,0.9)" : `rgba(242,239,232,${0.22 + n.glow * 0.5})`;
      ctx.lineWidth = n.hub ? 1.6 : 1;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
      if (n.hub) { ctx.shadowColor = "rgba(255,107,44,0.6)"; ctx.shadowBlur = 24 + Math.sin(tick * 0.04) * 8; ctx.stroke(); ctx.shadowBlur = 0; }
      ctx.fillStyle = n.hub ? "#ffb36b" : `rgba(242,239,232,${0.7 + n.glow * 0.3})`;
      ctx.fillText(n.label, x + padX, n.py + 0.5);
    });

    if (running) raf = requestAnimationFrame(frame);
  }
  function start() { if (!running && !reduced) { running = true; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if (ctx.roundRect) {
    resize();
    if (reduced) { for (let i = 0; i < 1; i++) frame(); } else start();
    addEventListener("resize", () => { resize(); if (!running) frame(); });
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(canvas);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    canvas.parentElement.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    canvas.parentElement.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  }

  /* ---------------- reveals ---------------- */
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("is-in");
    const n = e.target.querySelector("[data-count]");
    if (n && window.gsap && !reduced) {
      const end = +n.dataset.count, o = { v: 0 };
      gsap.to(o, { v: end, duration: 1.8, ease: "power3.out", onUpdate: () => (n.textContent = Math.round(o.v)) });
    }
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

  /* ---------------- project filters ---------------- */
  const filters = document.querySelectorAll(".filter");
  const rows = document.querySelectorAll(".row");
  const count = document.querySelector(".index__count");
  function applyFilter(area) {
    let shown = 0;
    rows.forEach((r) => { const m = area === "all" || r.dataset.area === area; r.hidden = !m; if (m) shown++; });
    filters.forEach((b) => { const on = b.dataset.filter === area; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
    count.textContent = `Showing ${shown} of ${rows.length} projects`;
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  filters.forEach((b) => b.addEventListener("click", () => applyFilter(b.dataset.filter)));
  applyFilter("all");

  /* ---------------- copy email ---------------- */
  document.querySelectorAll(".copy").forEach((btn) => btn.addEventListener("click", async () => {
    const label = btn.querySelector(".copy__label");
    try { await navigator.clipboard.writeText(btn.dataset.copy); label.textContent = "Copied ✓"; }
    catch { location.href = `mailto:${btn.dataset.copy}`; }
    setTimeout(() => (label.textContent = "Copy my email"), 2200);
  }));

  /* ---------------- cursor + magnetic buttons (mouse only) ---------------- */
  if (finePointer && !reduced) {
    root.classList.add("has-cursor");
    const cur = document.querySelector(".cursor"), dot = cur.querySelector(".cursor__dot"), ring = cur.querySelector(".cursor__ring");
    let cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy;
    addEventListener("pointermove", (e) => { cx = e.clientX; cy = e.clientY; dot.style.transform = `translate(${cx}px,${cy}px)`; }, { passive: true });
    (function loop() { rx += (cx - rx) * 0.18; ry += (cy - ry) * 0.18; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
    document.querySelectorAll("a, button, .row, .chip").forEach((el) => {
      el.addEventListener("pointerenter", () => cur.classList.add("is-hover"));
      el.addEventListener("pointerleave", () => cur.classList.remove("is-hover"));
    });
    document.querySelectorAll(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  /* ---------------- GSAP choreography ---------------- */
  function choreograph() {
    if (!window.gsap || !window.ScrollTrigger || reduced) {
      document.querySelectorAll(".step").forEach((s) => s.classList.add("is-on"));
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    // hero entrance
    gsap.from(".hero__title .word", { yPercent: 110, opacity: 0, duration: 1.1, ease: "power4.out", stagger: 0.06, delay: 0.15 });
    gsap.from([".hero__status", ".hero__lead", ".hero__actions"], { y: 24, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.12, delay: 0.55 });
    gsap.from(".hero__net", { opacity: 0, duration: 1.6, ease: "power2.out" });

    // hero parallax out
    gsap.to(".hero__inner", { yPercent: -18, opacity: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

    // marquee speeds up with scroll velocity
    const track = document.querySelector(".marquee__track");
    const anim = track.getAnimations ? track.getAnimations()[0] : null;
    if (anim) ScrollTrigger.create({ onUpdate: (s) => { anim.playbackRate = 1 + Math.min(Math.abs(s.getVelocity()) / 400, 5); } });
    if (anim) gsap.ticker.add(() => { anim.playbackRate += (1 - anim.playbackRate) * 0.05; });

    const mm = gsap.matchMedia();

    // case studies: pinned horizontal scroll on desktop
    mm.add("(min-width: 1000px)", () => {
      document.body.classList.add("hscroll");
      const trackEl = document.querySelector(".work__track");
      const dist = () => Math.max(0, trackEl.scrollWidth - innerWidth);
      const tween = gsap.to(trackEl, {
        x: () => -dist(), ease: "none",
        scrollTrigger: { trigger: ".work", pin: ".work__pin", start: "top top", end: () => "+=" + dist(), scrub: 0.8, invalidateOnRefresh: true },
      });
      gsap.utils.toArray(".case").forEach((c) => {
        gsap.from(c, { rotate: 3, y: 60, opacity: 0.3, ease: "none", scrollTrigger: { trigger: c, containerAnimation: tween, start: "left 100%", end: "left 55%", scrub: true } });
      });
      return () => document.body.classList.remove("hscroll");
    });
    mm.add("(max-width: 999px)", () => {
      gsap.utils.toArray(".case").forEach((c) => gsap.from(c, { y: 50, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: c, start: "top 88%" } }));
    });

    // release pipeline: pinned and scrubbed on wider screens
    const pipe = document.querySelector(".pipe");
    const steps = document.querySelectorAll(".step");
    const stops = document.querySelectorAll(".pipe__stops li");
    const setStage = (p) => {
      pipe.style.setProperty("--p", p.toFixed(4));
      const i = Math.min(3, Math.floor(p * 3.999));
      steps.forEach((s, k) => s.classList.toggle("is-on", k === i));
      stops.forEach((s, k) => s.classList.toggle("is-on", k <= i));
    };
    mm.add("(min-width: 900px)", () => {
      ScrollTrigger.create({ trigger: ".process", pin: ".process__pin", start: "top top", end: "+=180%", scrub: true, onUpdate: (s) => setStage(s.progress) });
      setStage(0);
    });
    mm.add("(max-width: 899px)", () => {
      ScrollTrigger.create({ trigger: ".steps", start: "top 75%", end: "bottom 45%", scrub: true, onUpdate: (s) => setStage(s.progress) });
      setStage(0);
    });

    // experience line draws as you read
    const exp = document.querySelector(".exp");
    gsap.fromTo(exp, { "--p": 0 }, { "--p": 1, ease: "none", scrollTrigger: { trigger: exp, start: "top 70%", end: "bottom 60%", scrub: true } });

    // big titles slide in
    gsap.utils.toArray(".big-title").forEach((t) => gsap.from(t, { x: -40, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: t, start: "top 85%" } }));

    // contact headline grows in
    gsap.from(".contact__big", { scale: 0.85, opacity: 0, ease: "power3.out", duration: 1.2, scrollTrigger: { trigger: ".contact", start: "top 70%" } });

    addEventListener("load", () => ScrollTrigger.refresh());
  }

  if (document.readyState === "complete") choreograph();
  else addEventListener("load", choreograph, { once: true });
})();
