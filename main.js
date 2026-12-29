// Portfolio v3.1. Everything here is enhancement: the page reads fine without it.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  if (!reduced) root.classList.add("anim");

  /* ---------------- header + scroll progress ---------------- */
  const header = $(".top");
  const progress = $(".progress");
  let lastY = scrollY;
  function onScroll() {
    const y = scrollY;
    header.classList.toggle("is-scrolled", y > 10);
    header.classList.toggle("is-hidden", y > 400 && y > lastY + 4);
    if (y < lastY - 4) header.classList.remove("is-hidden");
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty("--sp", max > 0 ? (y / max).toFixed(4) : 0);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* run a render loop only while its element is on screen */
  function whileVisible(el, draw) {
    let on = false, raf = 0;
    const loop = (t) => { draw(t); if (on) raf = requestAnimationFrame(loop); };
    const start = () => { if (!on && !reduced && !document.hidden) { on = true; raf = requestAnimationFrame(loop); } };
    const stop = () => { on = false; cancelAnimationFrame(raf); };
    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(el);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : visible && start()));
    if (reduced) requestAnimationFrame(draw);
    return { redraw: () => { if (!on) draw(performance.now()); } };
  }

  /* ---------------- hero aurora (WebGL) ---------------- */
  (function aurora() {
    const c = $(".hero__aurora");
    const gl = c.getContext("webgl", { premultipliedAlpha: false, antialias: false });
    if (!gl) return c.remove();
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs = `precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}
      void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv;p.x*=r.x/r.y;
        p+=(m-.5)*.08;
        float a=fbm(p*1.4+vec2(t*.025,-t*.018));
        float b=fbm(p*2.1-vec2(t*.017,t*.022)+a*1.3);
        vec3 bg=vec3(.043,.047,.063);
        vec3 c=bg;
        c=mix(c,vec3(1.,.42,.17),smoothstep(.5,.95,b)*.42*smoothstep(.15,.95,uv.x));
        c=mix(c,vec3(.36,.78,1.),smoothstep(.55,1.,a)*.22*uv.y);
        c=mix(c,vec3(1.,.7,.42),smoothstep(.72,1.,b)*.12);
        gl_FragColor=vec4(c,1.);}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return c.remove();
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t"), uM = gl.getUniformLocation(pr, "m");
    const m = { x: .5, y: .5, tx: .5, ty: .5 };
    const scale = 0.5; // render at half resolution: it's a soft gradient anyway
    function size() { c.width = Math.max(1, c.clientWidth * scale); c.height = Math.max(1, c.clientHeight * scale); gl.viewport(0, 0, c.width, c.height); }
    size(); addEventListener("resize", () => { size(); loop.redraw(); });
    c.parentElement.addEventListener("pointermove", (e) => { m.tx = e.clientX / innerWidth; m.ty = 1 - e.clientY / innerHeight; });
    const t0 = performance.now();
    const loop = whileVisible(c, (t) => {
      m.x += (m.tx - m.x) * .04; m.y += (m.ty - m.y) * .04;
      gl.uniform2f(uR, c.width, c.height); gl.uniform1f(uT, (t - t0) / 1000 + 20); gl.uniform2f(uM, m.x, m.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  })();

  /* ---------------- hero network canvas ---------------- */
  (function network() {
    const canvas = $(".hero__net");
    const ctx = canvas.getContext("2d");
    if (!ctx.roundRect) return;
    const NODES = [
      { id: "sf", label: "Salesforce", hub: true, x: 0.70, y: 0.48, mx: 0.62, my: 0.30 },
      { id: "erp", label: "Epicor ERP", x: 0.90, y: 0.22, mx: 0.88, my: 0.12 },
      { id: "store", label: "B2B Store", x: 0.94, y: 0.56, mx: 0.92, my: 0.42 },
      { id: "web", label: "Website", x: 0.82, y: 0.82, mx: 0.80, my: 0.62 },
      { id: "woo", label: "WooCommerce", x: 0.72, y: 0.95, mx: 0.20, my: 0.70 },
      { id: "zoom", label: "Zoom", x: 0.60, y: 0.20, mx: 0.30, my: 0.10 },
      { id: "pardot", label: "Pardot", x: 0.74, y: 0.10, mx: 0.62, my: 0.05 },
      { id: "wp", label: "WordPress", x: 0.98, y: 0.36, mx: 0.95, my: 0.25 },
      { id: "zoho", label: "Zoho", x: 0.72, y: 0.76, mx: 0.40, my: 0.55 },
      { id: "git", label: "GitHub", x: 0.60, y: 0.81, mx: 0.10, my: 0.40 },
      { id: "ghl", label: "GoHighLevel", x: 0.95, y: 0.73, mx: 0.72, my: 0.80 },
      { id: "hub", label: "HubSpot", x: 0.91, y: 0.07, mx: 0.15, my: 0.22 },
      { id: "zap", label: "Zapier", x: 0.86, y: 0.61, mx: 0.48, my: 0.90 },
      { id: "cra", label: "CRM Analytics", x: 0.57, y: 0.90, mx: 0.85, my: 0.92 },
    ];
    const EDGES = [["sf","erp"],["sf","store"],["sf","web"],["sf","zoom"],["sf","pardot"],["sf","wp"],["sf","git"],["sf","zoho"],["erp","store"],["zoho","woo"],["pardot","zoom"],["web","woo"],["wp","web"],["sf","ghl"],["sf","hub"],["pardot","hub"],["zap","ghl"],["sf","zap"],["sf","cra"]];
    const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
    let W = 0, H = 0, mobile = false, tick = 0;
    const mouse = { x: -9999, y: -9999 };
    const packets = [];

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mobile = W < 760;
      NODES.forEach((n) => {
        n.bx = (mobile ? n.mx : n.x) * W; n.by = (mobile ? n.my : n.y) * H;
        if (n.px === undefined) { n.px = n.bx; n.py = n.by; }
      });
    }
    function spawn() {
      const e = EDGES[(Math.random() * EDGES.length) | 0];
      const flip = Math.random() < 0.5;
      packets.push({ a: byId[flip ? e[1] : e[0]], b: byId[flip ? e[0] : e[1]], t: 0, v: 0.004 + Math.random() * 0.006, cool: Math.random() < 0.3 });
    }
    function frame() {
      tick++;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(242,239,232,0.05)";
      for (let x = 20; x < W; x += 36) for (let y = 20; y < H; y += 36) ctx.fillRect(x, y, 1.2, 1.2);

      NODES.forEach((n, i) => {
        const dx = mouse.x - n.bx, dy = mouse.y - n.by, d = Math.hypot(dx, dy);
        const pull = d < 220 ? (1 - d / 220) * 18 : 0;
        const tx = n.bx + Math.sin(tick * 0.008 + i) * 6 + (d ? (dx / d) * pull : 0);
        const ty = n.by + Math.cos(tick * 0.007 + i * 1.7) * 6 + (d ? (dy / d) * pull : 0);
        n.px += (tx - n.px) * 0.08; n.py += (ty - n.py) * 0.08;
        n.glow = d < 180 ? 1 - d / 180 : 0;
      });
      EDGES.forEach(([a, b]) => {
        const A = byId[a], B = byId[b], g = Math.max(A.glow, B.glow);
        // gently curved edges read as "wiring" rather than a chart
        const mx = (A.px + B.px) / 2, my = (A.py + B.py) / 2 - Math.abs(A.px - B.px) * 0.08;
        ctx.strokeStyle = `rgba(242,239,232,${0.1 + g * 0.35})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.quadraticCurveTo(mx, my, B.px, B.py); ctx.stroke();
      });
      if (tick % (mobile ? 22 : 12) === 0 && packets.length < 40) spawn();
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        p.t += p.v;
        if (p.t >= 1) { packets.splice(i, 1); continue; }
        const A = p.a, B = p.b, t = p.t, u = 1 - t;
        const mx = (A.px + B.px) / 2, my = (A.py + B.py) / 2 - Math.abs(A.px - B.px) * 0.08;
        const x = u * u * A.px + 2 * u * t * mx + t * t * B.px, y = u * u * A.py + 2 * u * t * my + t * t * B.py;
        const col = p.cool ? "92,200,255" : "255,107,44";
        const grd = ctx.createRadialGradient(x, y, 0, x, y, 12);
        grd.addColorStop(0, `rgba(${col},0.9)`); grd.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgb(${col})`; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      }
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
    }
    resize();
    const loop = whileVisible(canvas, frame);
    addEventListener("resize", () => { resize(); loop.redraw(); });
    canvas.parentElement.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    canvas.parentElement.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  })();

  /* ---------------- hero title: letters thin out near the cursor ---------------- */
  const heroLetters = [];
  const h1 = $(".hero__title");
  h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
  $$(".hero__title .word").forEach((w) => {
    if (w.classList.contains("accent")) return; // keep the gradient word whole
    const text = w.textContent; w.textContent = "";
    for (const ch of text) { const s = document.createElement("span"); s.className = "ch"; s.textContent = ch; s.setAttribute("aria-hidden", "true"); w.appendChild(s); heroLetters.push(s); }
  });
  if (finePointer && !reduced) {
    const hero = $(".hero");
    let raf = 0;
    hero.addEventListener("pointermove", (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => heroLetters.forEach((s) => {
        const r = s.getBoundingClientRect();
        const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        s.style.setProperty("--w", Math.round(800 - Math.max(0, 1 - d / 260) * 560));
      }));
    });
    hero.addEventListener("pointerleave", () => heroLetters.forEach((s) => s.style.removeProperty("--w")));
  }

  /* ---------------- text scramble ---------------- */
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/·#";
  function scramble(el) {
    if (el.dataset.done) return; el.dataset.done = "1";
    const nodes = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    nodes.forEach((node) => {
      const final = node.textContent; let f = 0; const total = 22;
      (function step() {
        f++;
        const k = Math.floor((f / total) * final.length);
        node.textContent = final.slice(0, k) + [...final.slice(k)].map((c) => (c === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
        if (f < total) requestAnimationFrame(step); else node.textContent = final;
      })();
    });
  }
  if (!reduced) {
    const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { scramble(e.target); sio.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
    $$("[data-scramble]").forEach((el) => sio.observe(el));
  }

  /* ---------------- reveals + count-up ---------------- */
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
  $$("[data-reveal]").forEach((el) => io.observe(el));

  /* ---------------- globe: Lahore → clients ---------------- */
  (function globe() {
    const c = $(".globe");
    if (!c) return;
    const ctx = c.getContext("2d");
    const RAD = Math.PI / 180;
    const HOME = { name: "Lahore", lat: 31.55, lon: 74.35 };
    const PLACES = [
      { name: "United States", lat: 38.5, lon: -96 },
      { name: "Netherlands", lat: 52.2, lon: 5.3, dy: -12 },
      { name: "Germany", lat: 51.0, lon: 10.4, dy: 12 },
      { name: "United Kingdom", lat: 51.5, lon: -0.6, left: true, dy: 0 },
    ];
    let W = 0, H = 0, R = 0, cx = 0, cy = 0, dots = [];
    let lon0 = -40, lat0 = 22, vel = 0.12, dragging = false, lastX = 0;

    // land mask: decode Natural Earth land (world-atlas topojson) onto a small equirectangular canvas
    const MW = 720, MH = 360;
    let mask = null;
    fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json").then((r) => r.json()).then((topo) => {
      const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
      const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
      const ring = (ids) => ids.flatMap((i, k) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; return k ? a.slice(1) : a; });
      const m = document.createElement("canvas"); m.width = MW; m.height = MH;
      const mc = m.getContext("2d"); mc.fillStyle = "#fff";
      const polys = [];
      topo.objects.land.geometries.forEach((g) => { if (g.type === "Polygon") polys.push(g.arcs); else if (g.type === "MultiPolygon") polys.push(...g.arcs); });
      polys.forEach((poly) => {
        mc.beginPath();
        poly.forEach((ids) => ring(ids).forEach(([lon, lat], k) => { const x = (lon + 180) / 360 * MW, y = (90 - lat) / 180 * MH; k ? mc.lineTo(x, y) : mc.moveTo(x, y); }));
        mc.fill("evenodd");
      });
      mask = mc.getImageData(0, 0, MW, MH).data;
      buildDots(); loop.redraw();
    }).catch(() => { buildDots(); loop.redraw(); });

    function isLand(lat, lon) {
      if (!mask) return true; // no data: show a full dotted sphere
      const x = Math.min(MW - 1, Math.floor((lon + 180) / 360 * MW)), y = Math.min(MH - 1, Math.floor((90 - lat) / 180 * MH));
      return mask[(y * MW + x) * 4 + 3] > 0;
    }
    function buildDots() {
      const N = innerWidth < 620 ? 9000 : 16000, golden = Math.PI * (3 - Math.sqrt(5));
      dots = [];
      for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2, lat = Math.asin(y) / RAD, lon = ((i * golden) / RAD) % 360 - 180;
        if (lat < -58) continue;
        if (mask ? isLand(lat, lon) : i % 3 === 0) dots.push([lat * RAD, lon * RAD]);
      }
    }
    // orthographic projection, centred on (lat0, lon0); returns [x, y, depth]
    function proj(lat, lon, h = 1) {
      const l0 = lon0 * RAD, p0 = lat0 * RAD;
      const x = Math.cos(lat) * Math.sin(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon);
      const x1 = x * Math.cos(l0) - z * Math.sin(l0), z1 = x * Math.sin(l0) + z * Math.cos(l0);
      const y2 = y * Math.cos(p0) - z1 * Math.sin(p0), z2 = y * Math.sin(p0) + z1 * Math.cos(p0);
      return [cx + R * x1 * h, cy - R * y2 * h, z2, x1 * h, y2 * h];
    }
    // great-circle point between a and b, lifted off the surface in the middle
    function arcPoint(a, b, t) {
      const v = (p) => [Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)];
      const A = v(a), B = v(b);
      const d = Math.acos(Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]));
      const s = Math.sin(d), ka = Math.sin((1 - t) * d) / s, kb = Math.sin(t * d) / s;
      const x = ka * A[0] + kb * B[0], y = ka * A[1] + kb * B[1], z = ka * A[2] + kb * B[2];
      return { lat: Math.atan2(z, Math.hypot(x, y)), lon: Math.atan2(y, x), h: 1 + Math.sin(Math.PI * t) * (0.12 + d * 0.12) };
    }
    const visible = (p) => p[2] > 0 || p[3] * p[3] + p[4] * p[4] > 1;

    function size() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const narrow = W < 520;
      R = Math.min(W * (narrow ? 0.42 : 0.4), H * (narrow ? 0.34 : 0.4));
      cx = narrow ? W * 0.5 : W * 0.62; cy = narrow ? H * 0.7 : H * 0.62;
    }
    size(); buildDots();
    addEventListener("resize", () => { size(); loop.redraw(); });

    let t = 0;
    function draw() {
      t += 1;
      if (!dragging) { lon0 += vel; vel += (0.12 - vel) * 0.02; }
      ctx.clearRect(0, 0, W, H);
      // atmosphere glow
      const g = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.35);
      g.addColorStop(0, "rgba(92,200,255,0.12)"); g.addColorStop(1, "rgba(92,200,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(11,12,16,0.65)"; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(92,200,255,0.25)"; ctx.lineWidth = 1; ctx.stroke();
      // land dots, brighter toward the viewer
      for (let i = 0; i < dots.length; i++) {
        const p = proj(dots[i][0], dots[i][1]);
        if (p[2] <= 0) continue;
        ctx.fillStyle = `rgba(242,239,232,${0.08 + p[2] * 0.5})`;
        const s = 0.7 + p[2] * 0.9;
        ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
      }
      // arcs from Lahore
      PLACES.forEach((pl, k) => {
        const seg = 48;
        ctx.lineWidth = 1.6;
        for (let i = 0; i < seg; i++) {
          const a = arcPoint(HOME, pl, i / seg), b = arcPoint(HOME, pl, (i + 1) / seg);
          const pa = proj(a.lat, a.lon, a.h), pb = proj(b.lat, b.lon, b.h);
          if (!visible(pa) || !visible(pb)) continue;
          ctx.strokeStyle = `rgba(255,${120 + i * 1.5 | 0},60,${0.25 + 0.55 * (i / seg)})`;
          ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
        }
        // travelling packet
        const tt = ((t * 0.006) + k * 0.33) % 1, q = arcPoint(HOME, pl, tt), pq = proj(q.lat, q.lon, q.h);
        if (visible(pq)) {
          const gr = ctx.createRadialGradient(pq[0], pq[1], 0, pq[0], pq[1], 10);
          gr.addColorStop(0, "rgba(255,179,107,1)"); gr.addColorStop(1, "rgba(255,107,44,0)");
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(pq[0], pq[1], 10, 0, Math.PI * 2); ctx.fill();
        }
      });
      // markers + labels
      ctx.font = '500 11px "JetBrains Mono", monospace'; ctx.textBaseline = "middle";
      [HOME, ...PLACES].forEach((pl, k) => {
        const p = proj(pl.lat * RAD, pl.lon * RAD);
        if (p[2] <= 0.05) return;
        const home = k === 0, pulse = (t * 0.02 + k * 0.7) % 1;
        ctx.strokeStyle = home ? `rgba(255,107,44,${1 - pulse})` : `rgba(92,200,255,${1 - pulse})`;
        ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p[0], p[1], 3 + pulse * 14, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = home ? "#ff6b2c" : "#5cc8ff"; ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = Math.min(1, p[2] * 2.5);
        ctx.fillStyle = home ? "#ffb36b" : "rgba(242,239,232,0.85)";
        ctx.textAlign = pl.left ? "right" : "left";
        ctx.fillText(pl.name, p[0] + (pl.left ? -9 : 9), p[1] + (pl.dy ?? -9));
        ctx.textAlign = "left";
        ctx.globalAlpha = 1;
      });
    }
    const loop = whileVisible(c, draw);

    // drag to spin (horizontal only, so phones can still scroll the page)
    c.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; c.setPointerCapture(e.pointerId); });
    c.addEventListener("pointermove", (e) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; lon0 -= dx * 0.35; vel = -dx * 0.35; if (reduced) loop.redraw(); });
    const end = () => { dragging = false; };
    c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
  })();

  /* ---------------- code card: Apex types itself ---------------- */
  (function codeCard() {
    const live = $(".code__live"), sizer = $(".code__size");
    if (!live) return;
    const SRC = `// When a customer replies to a closed case, reopen it
// and tell the owner. Bulk-safe: one query, one update.
public with sharing class CaseReopenService {

    public static void reopenOnCustomerReply(List<EmailMessage> emails) {
        Set<Id> caseIds = new Set<Id>();
        for (EmailMessage m : emails) {
            if (m.Incoming && m.ParentId != null) caseIds.add(m.ParentId);
        }
        List<Case> toReopen = [
            SELECT Id, OwnerId FROM Case
            WHERE Id IN :caseIds AND IsClosed = true
        ];
        for (Case c : toReopen) c.Status = 'Reopened';
        update toReopen;
        CaseAlerts.notifyOwners(toReopen);
    }
}`;
    const KW = /\b(public|private|static|void|with|sharing|class|new|for|if|update|return|null|true|false|SELECT|FROM|WHERE|IN|AND)\b/;
    const TY = /\b(List|Set|Id|Case|EmailMessage|String|Boolean)\b/;
    // tokenise once: [text, class]
    const tokens = [];
    SRC.split("\n").forEach((line, li) => {
      if (li) tokens.push(["\n", ""]);
      const ci = line.indexOf("//");
      const code = ci >= 0 ? line.slice(0, ci) : line, comment = ci >= 0 ? line.slice(ci) : "";
      code.split(/(\s+|'[^']*'|[(){}\[\];,.:=<>!]+)/).filter(Boolean).forEach((w) => {
        let cls = "";
        if (/^'/.test(w)) cls = "tk-s";
        else if (KW.test(w) && w.match(KW)[0] === w) cls = "tk-k";
        else if (TY.test(w) && w.match(TY)[0] === w) cls = "tk-t";
        else if (/^[a-z]\w*$/.test(w) && /^(reopenOnCustomerReply|add|notifyOwners)$/.test(w)) cls = "tk-f";
        else if (/^:\w+/.test(w)) cls = "tk-a";
        tokens.push([w, cls]);
      });
      if (comment) tokens.push([comment, "tk-c"]);
    });
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const html = (n) => {
      let out = "", left = n;
      for (const [txt, cls] of tokens) {
        if (left <= 0) break;
        const part = txt.slice(0, left); left -= part.length;
        out += cls ? `<span class="${cls}">${esc(part)}</span>` : esc(part);
      }
      return out;
    };
    sizer.innerHTML = html(Infinity);
    if (reduced) { live.innerHTML = html(Infinity); return; }
    let started = false;
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started) return;
      started = true;
      let n = 0;
      (function type() {
        n += 3 + ((Math.random() * 4) | 0);
        live.innerHTML = html(n) + '<span class="caret"></span>';
        if (n < SRC.length) setTimeout(type, 16 + Math.random() * 30);
      })();
    }, { threshold: 0.35 }).observe(live.closest(".card"));
  })();

  /* ---------------- terminal card: a release, end to end ---------------- */
  (function terminal() {
    const el = $(".term");
    if (!el) return;
    const LINES = [
      ['<span class="p">$</span> <span class="hi">git pull --rebase</span>', 500],
      ['<span class="dim">Already up to date.</span>', 300],
      ['<span class="p">$</span> <span class="hi">sf project deploy start --target-org uat --test-level RunLocalTests</span>', 700],
      ['<span class="dim">Deploying 14 components…</span>', 900],
      ["Running tests  ▕{bar}▏ {n}/37", 0],
      ['<span class="ok">✓ Deploy succeeded</span> <span class="dim">· UAT · waiting for client sign-off</span>', 400],
    ];
    const final = () => LINES.map(([l]) => l.replace("{bar}", "█".repeat(16)).replace("{n}", "37")).join("\n");
    if (reduced) { el.innerHTML = final(); return; }
    let timer = 0, running = false;
    function play() {
      running = true;
      let out = [], i = 0;
      const render = (extra = "") => (el.innerHTML = out.join("\n") + (extra ? "\n" + extra : "") + '<span class="caret"></span>');
      (function next() {
        if (i >= LINES.length) { render(); timer = setTimeout(() => { running = false; play(); }, 6000); return; }
        const [line, wait] = LINES[i++];
        if (line.includes("{bar}")) {
          let k = 0;
          (function fill() {
            k++;
            const bar = "█".repeat(Math.round(k / 37 * 16)).padEnd(16, "░");
            const txt = line.replace("{bar}", bar).replace("{n}", k);
            if (k < 37) { render(txt); timer = setTimeout(fill, 45); }
            else { out.push(txt.replace("37/37", '<span class="ok">37/37 passed</span>')); render(); timer = setTimeout(next, 300); }
          })();
          return;
        }
        out.push(line); render(); timer = setTimeout(next, wait);
      })();
    }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) play();
      else if (!e.isIntersecting) { clearTimeout(timer); running = false; }
    }, { threshold: 0.3 }).observe(el);
  })();

  /* ---------------- spotlight + tilt on cards ---------------- */
  if (finePointer && !reduced) {
    $$(".card, .case, .kit").forEach((el) => {
      const tilt = el.classList.contains("card") && !el.classList.contains("card--globe");
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        el.style.setProperty("--mx", x + "px"); el.style.setProperty("--my", y + "px");
        if (tilt) el.style.transform = `perspective(900px) rotateX(${(0.5 - y / r.height) * 6}deg) rotateY(${(x / r.width - 0.5) * 6}deg)`;
      });
      el.addEventListener("pointerenter", () => { el.style.transition = "border-color .4s, transform .15s"; });
      el.addEventListener("pointerleave", () => { el.style.transition = "border-color .4s, transform .6s cubic-bezier(.22,1,.36,1)"; if (tilt) el.style.transform = ""; });
    });
  }

  /* ---------------- project filters (sliding pill) ---------------- */
  const filters = $$(".filter"), rows = $$(".row"), count = $(".index__count");
  const group = $(".filters"), pill = $(".filters__pill");
  function movePill() {
    const on = $(".filter.is-on");
    if (!on || !pill) return;
    group.classList.add("has-pill");
    pill.style.width = on.offsetWidth + "px"; pill.style.height = on.offsetHeight + "px";
    pill.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
  }
  function applyFilter(area, animate) {
    let shown = 0;
    rows.forEach((r) => {
      const m = area === "all" || r.dataset.area === area;
      r.hidden = !m;
      r.classList.remove("is-entering");
      if (m) { if (animate && !reduced) { r.style.setProperty("--i", shown); void r.offsetWidth; r.classList.add("is-entering"); } shown++; }
    });
    filters.forEach((b) => { const on = b.dataset.filter === area; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
    count.textContent = `Showing ${shown} of ${rows.length} projects`;
    movePill();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  filters.forEach((b) => b.addEventListener("click", () => applyFilter(b.dataset.filter, true)));
  applyFilter("all", false);
  addEventListener("resize", movePill);
  document.fonts && document.fonts.ready.then(movePill);

  /* ---------------- contact: split headline letters ---------------- */
  const big = $("[data-letters]");
  if (big && !reduced) {
    const accent = big.querySelector(".accent");
    const text = big.firstChild.textContent;
    big.setAttribute("aria-label", text + ".");
    big.firstChild.remove();
    [...text].reverse().forEach((ch, k, arr) => {
      const s = document.createElement("span");
      s.className = "l" + (ch === " " ? " sp" : ""); s.textContent = ch; s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--i", arr.length - 1 - k);
      big.insertBefore(s, big.firstChild);
    });
    accent.classList.add("l"); accent.style.setProperty("--i", text.length); accent.setAttribute("aria-hidden", "true");
  }

  /* ---------------- copy email ---------------- */
  $$(".copy").forEach((btn) => btn.addEventListener("click", async () => {
    const label = btn.querySelector(".copy__label");
    try { await navigator.clipboard.writeText(btn.dataset.copy); label.textContent = "Copied ✓"; }
    catch { location.href = `mailto:${btn.dataset.copy}`; }
    setTimeout(() => (label.textContent = "Copy my email"), 2200);
  }));

  /* ---------------- Lahore clock ---------------- */
  const clock = $(".clock__time");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" });
    const tickClock = () => (clock.textContent = fmt.format(new Date()) + " PKT");
    tickClock(); setInterval(tickClock, 20000);
  }

  /* ---------------- cursor + magnetic buttons (mouse only) ---------------- */
  if (finePointer && !reduced) {
    root.classList.add("has-cursor");
    const cur = $(".cursor"), dot = $(".cursor__dot", cur), ring = $(".cursor__ring", cur);
    let cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy;
    addEventListener("pointermove", (e) => { cx = e.clientX; cy = e.clientY; dot.style.transform = `translate(${cx}px,${cy}px)`; }, { passive: true });
    (function loop() { rx += (cx - rx) * 0.18; ry += (cy - ry) * 0.18; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
    $$("a, button, .row, .chip, .card--globe").forEach((el) => {
      el.addEventListener("pointerenter", () => cur.classList.add("is-hover"));
      el.addEventListener("pointerleave", () => cur.classList.remove("is-hover"));
    });
    $$(".magnetic").forEach((el) => {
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
      $$(".step").forEach((s) => s.classList.add("is-on"));
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    // smooth scrolling, kept in step with ScrollTrigger
    let lenis = null;
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      document.addEventListener("click", (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (!a) return;
        const id = a.getAttribute("href");
        const target = id === "#main" ? 0 : $(id);
        if (target === null) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: id === "#main" ? 0 : -70, duration: 1.4 });
      });
    }

    // intro: a short counter on the first visit of a session
    const intro = gsap.timeline();
    let firstVisit = false;
    try { firstVisit = !sessionStorage.getItem("hs-intro"); sessionStorage.setItem("hs-intro", "1"); } catch { /* private mode */ }
    if (firstVisit) {
      const loader = document.createElement("div");
      loader.className = "loader"; loader.setAttribute("aria-hidden", "true");
      loader.innerHTML = '<div class="loader__inner"><span class="loader__count">0</span><span class="loader__name">Haris Shakeel</span></div><span class="loader__bar"></span>';
      document.body.appendChild(loader);
      lenis && lenis.stop();
      const o = { v: 0 }, num = $(".loader__count", loader);
      intro
        .to(o, { v: 100, duration: 1.1, ease: "power2.inOut", onUpdate: () => (num.textContent = Math.round(o.v)) }, 0)
        .to(".loader__bar", { scaleX: 1, duration: 1.1, ease: "power2.inOut" }, 0)
        .to(loader, { yPercent: -100, duration: 0.9, ease: "power4.inOut", onComplete: () => { loader.remove(); lenis && lenis.start(); } }, "+=0.1");
    }

    // hero entrance
    intro.from(".hero__title .word", { yPercent: 110, opacity: 0, duration: 1.1, ease: "power4.out", stagger: 0.06 }, firstVisit ? "-=0.45" : 0.15);
    intro.from([".hero__status", ".hero__lead", ".hero__actions"], { y: 24, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.12 }, "<0.4");
    intro.from([".hero__net", ".hero__aurora"], { opacity: 0, duration: 1.6, ease: "power2.out" }, "<-0.6");

    // hero parallax out
    gsap.to(".hero__inner", { yPercent: -18, opacity: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero__net", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

    // marquee speeds up with scroll velocity
    const track = $(".marquee__track");
    const anim = track.getAnimations ? track.getAnimations()[0] : null;
    if (anim) {
      ScrollTrigger.create({ onUpdate: (s) => { anim.playbackRate = 1 + Math.min(Math.abs(s.getVelocity()) / 400, 5); } });
      gsap.ticker.add(() => { anim.playbackRate += (1 - anim.playbackRate) * 0.05; });
    }

    // bento cards rise in a stagger
    gsap.fromTo(".bento .card", { y: 70, opacity: 0, rotateX: 8, transformOrigin: "50% 100%" }, { y: 0, opacity: 1, rotateX: 0, duration: 1, ease: "power3.out", stagger: 0.08, clearProps: "transform,opacity", scrollTrigger: { trigger: ".bento", start: "top 82%" } });

    const mm = gsap.matchMedia();

    // case studies: pinned horizontal scroll on desktop
    mm.add("(min-width: 1000px)", () => {
      document.body.classList.add("hscroll");
      const trackEl = $(".work__track");
      const dist = () => Math.max(0, trackEl.scrollWidth - innerWidth);
      const tween = gsap.to(trackEl, {
        x: () => -dist(), ease: "none",
        scrollTrigger: { trigger: ".work", pin: ".work__pin", start: "top top", end: () => "+=" + dist(), scrub: 0.8, invalidateOnRefresh: true },
      });
      gsap.utils.toArray(".case").forEach((c) => {
        gsap.from(c, { rotate: 3, y: 60, opacity: 0.3, ease: "none", scrollTrigger: { trigger: c, containerAnimation: tween, start: "left 100%", end: "left 55%", scrub: true } });
        const num = c.querySelector(".case__num");
        gsap.fromTo(num, { xPercent: 40 }, { xPercent: -40, ease: "none", scrollTrigger: { trigger: c, containerAnimation: tween, start: "left 100%", end: "right 0%", scrub: true } });
      });
      return () => document.body.classList.remove("hscroll");
    });
    mm.add("(max-width: 999px)", () => {
      gsap.utils.toArray(".case").forEach((c) => gsap.from(c, { y: 50, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: c, start: "top 88%" } }));
    });

    // release pipeline: pinned and scrubbed on wider screens
    const pipe = $(".pipe"), steps = $$(".step"), stops = $$(".pipe__stops li");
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
    const exp = $(".exp");
    gsap.fromTo(exp, { "--p": 0 }, { "--p": 1, ease: "none", scrollTrigger: { trigger: exp, start: "top 70%", end: "bottom 60%", scrub: true } });

    // big titles: words rise out of a mask
    gsap.utils.toArray(".big-title").forEach((t) => gsap.from(t, { y: 50, opacity: 0, duration: 1.1, ease: "power4.out", scrollTrigger: { trigger: t, start: "top 88%" } }));

    // toolkit chips pop in per group
    gsap.utils.toArray(".kit").forEach((k) => gsap.from(k.querySelectorAll(".chip"), { scale: 0.6, opacity: 0, duration: 0.6, ease: "back.out(2)", stagger: 0.035, clearProps: "transform,opacity", scrollTrigger: { trigger: k, start: "top 85%" } }));

    // contact headline grows in
    gsap.from(".contact__big", { scale: 0.85, opacity: 0, ease: "power3.out", duration: 1.2, scrollTrigger: { trigger: ".contact", start: "top 70%" } });

    addEventListener("load", () => ScrollTrigger.refresh());
    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  choreograph();
})();
