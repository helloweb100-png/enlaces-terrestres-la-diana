/* ==========================================================
   Enlaces Terrestres La Diana — script.js
   Vanilla JS. Todo degrada con elegancia si algo falla.
   ========================================================== */

// Número de WhatsApp (formato internacional sin "+"). Única fuente de verdad.
// Si se deja vacío, se ocultan el botón flotante, el formulario y los CTA de WhatsApp.
const WHATSAPP = "527443799131";

(function () {
  "use strict";

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const root = document.documentElement;
  const RM = root.classList.contains("rm") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HOVER = window.matchMedia("(hover: hover)").matches;
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const safe = (fn) => { try { fn(); } catch (e) { /* un efecto nunca debe romper la página */ } };

  /* ---------- Datos de salidas (minutos desde medianoche, hora CDMX) ---------- */
  const SAL = { am: [630, 780, 900, 1050, 1430], ma: [480, 1020, 1140, 1430] };
  const NOM = { am: ["Acapulco", "CDMX"], ma: ["CDMX", "Acapulco"] };
  const fmtMX = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  function minAhora() {
    const p = fmtMX.formatToParts(new Date());
    const g = (t) => parseInt(p.find((x) => x.type === t).value, 10);
    return (g("hour") % 24) * 60 + g("minute") + g("second") / 60;
  }
  function fmtHora(min) {
    const h = Math.floor(min / 60), m = min % 60;
    return (h % 12 || 12) + ":" + String(m).padStart(2, "0") + " " + (h >= 12 ? "pm" : "am");
  }
  function cuenta(diff) {
    const t = Math.max(1, Math.ceil(diff));
    const h = Math.floor(t / 60), m = t % 60;
    return "en " + (h ? h + " h " : "") + (m || !h ? m + " min" : "").trim();
  }

  /* ---------- WhatsApp ---------- */
  const waUrl = (msg) => "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
  if (!WHATSAPP) {
    root.classList.add("sin-wa");
  } else {
    $$("[data-wa]").forEach((a) => {
      a.href = waUrl(a.dataset.msg || "Hola, quiero reservar mi lugar.");
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  /* ---------- Titulares: palabras que suben ---------- */
  function dividir(el) {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((tok) => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span");
            w.className = "w";
            const s = document.createElement("span");
            s.textContent = tok;
            s.style.setProperty("--i", i++);
            w.appendChild(s);
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName.toLowerCase() !== "svg") {
          walk(n);
        }
      });
    };
    walk(el);
    el.classList.add("split");
  }
  safe(() => $$("[data-split]").forEach(dividir));

  /* ---------- Cargador ---------- */
  const loader = $("#loader");
  const hero = $("#inicio");
  const t0 = performance.now();
  let loaderListo = false;
  function iniciarHero() {
    if (hero) hero.classList.add("go");
    const h1 = $("#h1");
    if (h1) h1.classList.add("in");
  }
  function salirLoader() {
    if (loaderListo) return;
    loaderListo = true;
    safe(() => { const p = $("#ld-pct"); if (p) p.textContent = "100"; });
    if (loader) {
      loader.classList.add("out");
      setTimeout(() => loader.classList.add("hecho"), 800);
    }
    root.classList.remove("loading");
    iniciarHero();
  }
  safe(() => {
    const pctEl = $("#ld-pct");
    const paso = () => {
      if (loaderListo) return;
      const e = performance.now() - t0;
      if (pctEl) pctEl.textContent = String(Math.min(99, Math.round((e / 1800) * 100)));
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
  const programar = () => setTimeout(salirLoader, Math.max(0, 1400 - (performance.now() - t0)));
  if (document.readyState === "complete") programar(); else window.addEventListener("load", programar);
  setTimeout(salirLoader, 2000);
  setTimeout(iniciarHero, 3200);

  /* ---------- Menú móvil ---------- */
  const burger = $("#burger");
  const menu = $("#menu");
  function menuToggle(abrir) {
    const a = typeof abrir === "boolean" ? abrir : !menu.classList.contains("open");
    menu.classList.toggle("open", a);
    root.classList.toggle("menu-open", a);
    burger.setAttribute("aria-expanded", String(a));
    burger.setAttribute("aria-label", a ? "Cerrar menú" : "Abrir menú");
    menu.setAttribute("aria-hidden", String(!a));
    root.style.overflow = a ? "hidden" : "";
  }
  if (burger && menu) {
    burger.addEventListener("click", () => menuToggle());
    $$("a", menu).forEach((a) => a.addEventListener("click", () => menuToggle(false)));
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") menuToggle(false); });
  }

  /* ---------- Salidas: tarjeta del hero, tablero, reloj ---------- */
  function proxima(dir, now) {
    const l = SAL[dir];
    const s = l.find((m) => m > now);
    return s === undefined ? { min: l[0], manana: true } : { min: s, manana: false, diff: s - now };
  }
  function actualizarHero() {
    const now = minAhora();
    [["am", "px-a", "px-a2"], ["ma", "px-m", "px-m2"]].forEach((d) => {
      const r = proxima(d[0], now);
      const a = $("#" + d[1]), b = $("#" + d[2]);
      if (!a || !b) return;
      if (r.manana) { a.textContent = "mañana " + fmtHora(r.min); b.textContent = ""; }
      else { a.textContent = fmtHora(r.min); b.textContent = "· " + cuenta(r.diff); }
    });
  }
  function actualizarEstados() {
    const now = minAhora();
    ["am", "ma"].forEach((dir) => {
      const rows = $$('.fila-h[data-dir="' + dir + '"]');
      const idx = rows.findIndex((r) => +r.dataset.min > now);
      rows.forEach((r, i) => {
        const e = $(".estado", r);
        let cls, txt;
        if (idx === -1) { if (i === 0) { cls = "prox"; txt = "PRÓXIMA · mañana"; } else { cls = "disp"; txt = "Disponible"; } }
        else if (i < idx) { cls = "salio"; txt = "Salió"; }
        else if (i === idx) { cls = "prox"; txt = "PRÓXIMA · " + cuenta(+r.dataset.min - now); }
        else { cls = "disp"; txt = "Disponible"; }
        e.className = "estado est-" + cls;
        e.textContent = txt;
      });
    });
  }
  function actualizarReloj() {
    const el = $("#reloj");
    if (!el) return;
    const p = fmtMX.formatToParts(new Date());
    const g = (t) => p.find((x) => x.type === t).value;
    el.innerHTML = g("hour").replace("24", "00") + "<i>:</i>" + g("minute");
  }
  safe(() => { actualizarHero(); actualizarEstados(); actualizarReloj(); });
  setInterval(() => safe(() => { actualizarHero(); actualizarEstados(); }), 30000);
  setInterval(() => safe(actualizarReloj), 1000);

  /* Fichas split-flap */
  const CH = "0123456789ABCDEFGHJKLMNPRSTUVWXYZ";
  safe(() => $$(".hora").forEach((el) => {
    const t = el.dataset.t;
    el.textContent = "";
    el.setAttribute("aria-label", t);
    Array.from(t).forEach((c) => {
      const f = document.createElement("span");
      f.className = "ficha" + (c === " " || c === ":" ? " s" : "");
      f.textContent = c;
      f.dataset.c = c;
      f.setAttribute("aria-hidden", "true");
      el.appendChild(f);
    });
  }));
  function barajar(el, delay) {
    $$(".ficha", el).forEach((f, k) => {
      const fin = f.dataset.c;
      if (f.classList.contains("s")) return;
      setTimeout(() => {
        const ini = performance.now();
        const iv = setInterval(() => {
          if (performance.now() - ini > 500) {
            clearInterval(iv);
            f.textContent = fin;
            f.classList.remove("settle");
            void f.offsetWidth;
            f.classList.add("settle");
          } else {
            f.textContent = CH[Math.floor(Math.random() * CH.length)];
          }
        }, 55);
      }, delay + k * 40);
    });
  }
  function flaps() {
    if (RM) return;
    $$(".fila-h").forEach((row, i) => {
      const dirIdx = row.dataset.dir === "am" ? i : i - 5;
      barajar($(".hora", row), dirIdx * 70);
    });
  }
  /* Control segmentado del tablero */
  safe(() => {
    const seg = $(".seg");
    if (!seg) return;
    $$("button", seg).forEach((b) => b.addEventListener("click", () => {
      const c = b.dataset.col;
      seg.dataset.on = c;
      $$("button", seg).forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", String(on)); });
      $$(".col").forEach((col) => col.classList.toggle("on", col.dataset.col === c));
      $$(".fila-h", $('.col[data-col="' + c + '"]')).forEach((row, i) => barajar($(".hora", row), i * 70));
    }));
  });

  /* ---------- Odómetro ---------- */
  function odometro(el) {
    if (!el || el.dataset.ok) return;
    el.dataset.ok = "1";
    const v = el.dataset.val;
    el.textContent = "";
    el.setAttribute("aria-label", "$" + v + " pesos");
    const pre = document.createElement("span");
    pre.textContent = "$";
    pre.setAttribute("aria-hidden", "true");
    el.appendChild(pre);
    Array.from(v).forEach((ch, k) => {
      const d = document.createElement("span");
      d.className = "d";
      d.setAttribute("aria-hidden", "true");
      const col = document.createElement("span");
      col.className = "col";
      for (let n = 0; n < 10; n++) { const s = document.createElement("span"); s.textContent = n; col.appendChild(s); }
      col.style.setProperty("--n", ch);
      col.style.transitionDelay = k * 150 + "ms";
      d.appendChild(col);
      el.appendChild(d);
    });
    if (RM) { el.classList.add("on"); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
  }

  /* ---------- Sistema de revelado (con respaldos) ---------- */
  const items = $$("[data-reveal], .split").filter((el) => el.id !== "h1");
  function mostrar(el) {
    if (el.classList.contains("in")) return;
    el.classList.add("in");
    safe(() => {
      if (el.id === "tablero") flaps();
      if (el.classList.contains("boleto")) odometro($(".odo", el));
    });
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    items.forEach((el) => io.observe(el));
  }
  function revelarGeometria() {
    const vh = window.innerHeight;
    items.forEach((el) => {
      if (el.classList.contains("in")) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) mostrar(el);
    });
  }
  setTimeout(revelarGeometria, 2000);
  setTimeout(() => items.forEach(mostrar), 4500);

  /* ---------- Partículas «constelación de ruta» ---------- */
  safe(() => {
    const c = $("#particulas");
    if (!c || !c.getContext) return;
    const ctx = c.getContext("2d");
    let w = 0, h = 0, dpr = 1, P = [], vis = true, activo = false, flecha = null, prox = performance.now() + 3500;
    const cols = ["#0A5CC5", "#ffffff", "#FFC62E"];
    const mk = () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2, vy: 0.12 + Math.random() * 0.32, vx: (Math.random() - 0.5) * 0.12, c: cols[Math.floor(Math.random() * 3)] });
    function medir() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth; h = c.clientHeight;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 700 ? 28 : 60;
      P = Array.from({ length: n }, mk);
    }
    function cuadro(now) {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        if (!RM) { p.y -= p.vy; p.x += p.vx; }
        if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
        if (p.x < -5) p.x = w + 5; else if (p.x > w + 5) p.x = -5;
        for (let j = i + 1; j < P.length; j++) {
          const q = P[j], dx = p.x - q.x, dy = p.y - q.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 110) {
            ctx.strokeStyle = "rgba(10,92,197," + ((1 - d / 110) * 0.3).toFixed(3) + ")";
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        ctx.fillStyle = p.c;
        ctx.globalAlpha = p.c === "#ffffff" ? 0.95 : 0.75;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (!RM) {
        if (!flecha && now > prox) { flecha = { t: now }; prox = now + 5000 + Math.random() * 2000; }
        if (flecha) {
          const k = (now - flecha.t) / 900;
          if (k >= 1) { flecha = null; }
          else {
            const ang = (18 * Math.PI) / 180, len = Math.min(240, w * 0.4);
            const x = -100 + k * (w + 200), y = h * 0.78 - k * (h * 0.55);
            const x0 = x - Math.cos(ang) * len, y0 = y + Math.sin(ang) * len;
            const g = ctx.createLinearGradient(x0, y0, x, y);
            g.addColorStop(0, "rgba(255,106,0,0)"); g.addColorStop(1, "rgba(255,106,0,.95)");
            ctx.strokeStyle = g; ctx.lineWidth = 2.4; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
          }
        }
      }
    }
    function bucle(now) {
      if (!vis || document.hidden) { activo = false; return; }
      cuadro(now);
      requestAnimationFrame(bucle);
    }
    function arrancar() { if (RM || activo) return; activo = true; requestAnimationFrame(bucle); }
    medir();
    cuadro(performance.now());
    window.addEventListener("resize", () => { medir(); cuadro(performance.now()); });
    document.addEventListener("visibilitychange", arrancar);
    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis) arrancar(); }, { threshold: 0 }).observe(hero);
    }
    arrancar();
  });

  /* ---------- Referencias para el scroll ---------- */
  const header = $("#header");
  const heroTxt = $("#hero-txt");
  const heroSello = $("#hero-sello");
  const ruta = $("#ruta");
  const rutaProg = $("#ruta-prog");
  const marcador = $("#marcador");
  const estela = $("#estela");
  const viaje = $("#viaje");
  const marco = $("#marco");
  const viaH2 = $(".via-h2");
  const contadores = $("#contadores");
  const cartas = $$(".carta");
  const tiro = $("#tiro");
  const tiroRuta = $("#tiro-ruta");
  const punta = $("#punta");
  const dolar = $("#dolar");
  const tarifas = $("#tarifas");

  let L = 0;
  safe(() => {
    if (!rutaProg) return;
    L = rutaProg.getTotalLength();
    if (!RM) { rutaProg.style.strokeDasharray = L; rutaProg.style.strokeDashoffset = L; }
    const NS = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 12; i++) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", String(Math.max(1.5, 6 - i * 0.4)));
      c.setAttribute("fill", "#FFC62E");
      c.setAttribute("opacity", "0");
      estela.appendChild(c);
    }
  });
  const trail = [];
  let rTarget = RM ? 1 : 0, rCur = RM ? 1 : 0;
  let tiltX = 0, tiltY = 0, tiltTX = 0, tiltTY = 0;
  let lastY = window.scrollY, vel = 0, velCur = 0, dirty = true, lastScrollDir = 0;
  let contadoresHechos = false;
  let anims = null, animsT = 0;

  window.addEventListener("scroll", () => { dirty = true; }, { passive: true });
  window.addEventListener("resize", () => { dirty = true; cortes(); });

  /* Seguimiento del puntero: inclinación del sello */
  if (HOVER && !RM) {
    window.addEventListener("pointermove", (e) => {
      tiltTY = (e.clientX / window.innerWidth - 0.5) * 24;
      tiltTX = -(e.clientY / window.innerHeight - 0.5) * 24;
    }, { passive: true });
  }

  /* ---------- Contadores del viaje ---------- */
  function contar() {
    if (contadoresHechos) return;
    contadoresHechos = true;
    $$("b[data-n]", contadores).forEach((b) => {
      const fin = +b.dataset.n, suf = b.dataset.suf || "";
      if (RM) { b.textContent = fin + suf; return; }
      const ini = performance.now();
      const paso = (now) => {
        const k = clamp((now - ini) / 1400);
        b.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))) + suf;
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    });
  }

  /* ---------- Muescas de los boletos ---------- */
  function cortes() {
    $$(".boleto-in").forEach((b) => {
      const t = $(".b-talon", b);
      if (t) b.style.setProperty("--cy", t.offsetTop + "px");
    });
  }
  safe(cortes);
  window.addEventListener("load", () => setTimeout(cortes, 100));

  /* ---------- Actualización por scroll ---------- */
  const navLinks = $$(".nav a");
  const navSecs = navLinks.map((a) => $(a.getAttribute("href")));
  function actualizar() {
    const y = window.scrollY, vh = window.innerHeight, vw = window.innerWidth;
    const max = root.scrollHeight - vh;
    root.style.setProperty("--p", (max > 0 ? clamp(y / max) : 0).toFixed(4));

    /* Header */
    if (header) {
      header.classList.toggle("scrolled", y > 40);
      const dir = y > lastY ? 1 : y < lastY ? -1 : lastScrollDir;
      lastScrollDir = dir;
      header.classList.toggle("oculto", dir === 1 && y > 240 && !root.classList.contains("menu-open"));
    }
    navSecs.forEach((s, i) => {
      if (!s) return;
      const r = s.getBoundingClientRect();
      navLinks[i].classList.toggle("act", r.top < vh * 0.4 && r.bottom > vh * 0.4);
    });

    /* Hero */
    if (!RM && heroTxt) {
      const hp = clamp(y / (vh * 0.9));
      heroTxt.style.setProperty("--hy", (-y * 0.16).toFixed(1) + "px");
      heroTxt.style.setProperty("--ho", clamp(1 - hp * 1.15).toFixed(3));
      if (heroSello) heroSello.style.setProperty("--hy2", (-y * 0.08).toFixed(1) + "px");
      const st = $("#sello-tilt");
      if (st) st.style.setProperty("--ss", (1 - 0.1 * hp).toFixed(3));
      root.style.setProperty("--hp", hp.toFixed(3));
    }

    /* Ruta: progreso objetivo */
    if (ruta && !RM) {
      const r = ruta.getBoundingClientRect();
      const total = r.height - vh;
      rTarget = total > 0 ? clamp(-r.top / total) : 1;
    }

    /* Viaje */
    if (viaje && marco && !RM) {
      const r = viaje.getBoundingClientRect();
      const total = r.height - vh;
      const vp = total > 0 ? clamp(-r.top / total) : 0;
      const e = clamp(vp / 0.6);
      const ease = 1 - Math.pow(1 - e, 3);
      const movil = vw < 640;
      marco.style.width = lerp(72, 100, ease).toFixed(2) + "vw";
      marco.style.height = lerp(50, movil ? 62 : 100, ease).toFixed(2) + "svh";
      marco.style.borderRadius = lerp(36, 0, ease).toFixed(1) + "px";
      marco.style.setProperty("--sc", lerp(1.25, 1, ease).toFixed(3));
      marco.style.setProperty("--px", lerp(15, 60, ease).toFixed(1) + "%");
      if (viaH2) {
        viaH2.style.setProperty("--ho2", clamp(1 - e * 2.2).toFixed(3));
        viaH2.style.setProperty("--hy2", (-e * 60).toFixed(1) + "px");
      }
      if (contadores) {
        const on = vp > 0.65;
        contadores.classList.toggle("on", on);
        if (on) contar();
      }
    } else if (contadores) {
      contar();
    }

    /* Cartas apiladas */
    if (!RM) {
      cartas.forEach((c, i) => {
        if (i === cartas.length - 1) return;
        const nx = cartas[i + 1].getBoundingClientRect();
        const d = nx.top - (84 + (i + 1) * 18);
        const p = clamp(1 - d / Math.max(1, c.offsetHeight));
        c.style.transform = "scale(" + (1 - 0.06 * p).toFixed(4) + ")";
        c.style.filter = p > 0.01 ? "brightness(" + (1 - 0.25 * p).toFixed(3) + ")" : "";
      });
    }

    /* Flecha de la Diana */
    if (tiro && tiroRuta && punta && !RM) {
      const r = tiro.getBoundingClientRect();
      const p = clamp((vh * 0.95 - r.top) / (vh * 0.55));
      const TL = tiroRuta.getTotalLength();
      tiroRuta.style.strokeDasharray = TL;
      tiroRuta.style.strokeDashoffset = (TL * (1 - p)).toFixed(1);
      const pt = tiroRuta.getPointAtLength(p * TL);
      const p0 = tiroRuta.getPointAtLength(Math.max(0, p * TL - 3));
      const ang = Math.atan2(pt.y - p0.y, pt.x - p0.x || 0.001);
      punta.style.transform = "translate(" + pt.x.toFixed(1) + "px," + pt.y.toFixed(1) + "px) rotate(" + ang.toFixed(3) + "rad)";
      punta.style.opacity = p > 0.01 ? 1 : 0;
      tiro.classList.toggle("hit", p >= 0.99);
    }

    /* «$» gigante */
    if (dolar && tarifas && !RM) {
      const r = tarifas.getBoundingClientRect();
      dolar.style.setProperty("--py", (r.top * -0.18).toFixed(1) + "px");
    }

    vel = Math.abs(y - lastY);
    lastY = y;
    dirty = false;
  }

  /* ---------- Bucle principal ---------- */
  function tick() {
    if (dirty) actualizar();
    else { vel *= 0.9; }

    /* Sello 3D */
    const st = $("#sello-tilt");
    if (st && HOVER && !RM) {
      tiltX = lerp(tiltX, tiltTX, 0.08);
      tiltY = lerp(tiltY, tiltTY, 0.08);
      st.style.setProperty("--rx", tiltX.toFixed(2) + "deg");
      st.style.setProperty("--ry", tiltY.toFixed(2) + "deg");
    }

    /* Ruta */
    if (rutaProg && L) {
      rCur = RM ? 1 : (Math.abs(rTarget - rCur) < 0.0004 ? rTarget : lerp(rCur, rTarget, 0.12));
      rutaProg.style.strokeDashoffset = (L * (1 - rCur)).toFixed(1);
      const pt = rutaProg.getPointAtLength(rCur * L);
      marcador.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ")");
      const last = trail[0];
      if (!last || Math.hypot(last.x - pt.x, last.y - pt.y) > 4) {
        trail.unshift({ x: pt.x, y: pt.y });
        if (trail.length > 12) trail.pop();
      }
      const cs = estela.children;
      for (let i = 0; i < cs.length; i++) {
        const t = trail[i + 1];
        if (t && rCur > 0.005) {
          cs[i].setAttribute("cx", t.x.toFixed(1));
          cs[i].setAttribute("cy", t.y.toFixed(1));
          cs[i].setAttribute("opacity", ((1 - i / 12) * 0.7).toFixed(2));
        } else { cs[i].setAttribute("opacity", "0"); }
      }
      const pct = Math.round(rCur * 100);
      const hp = $("#hud-pct");
      if (hp) hp.textContent = pct + "%";
      const hf = $("#hud-fill");
      if (hf) hf.style.setProperty("--rp", rCur.toFixed(3));
      const hud = hf && hf.parentNode;
      if (hud) hud.style.setProperty("--rp", rCur.toFixed(3));
      const idx = rCur < 0.33 ? 0 : rCur < 0.66 ? 1 : 2;
      $$(".paso").forEach((p, i) => p.classList.toggle("on", RM ? true : i === idx));
    }

    /* Velocidad de cinta y paisaje según el scroll */
    if (!RM) {
      const now = performance.now();
      if (!anims || now - animsT > 3000) {
        anims = [];
        $$(".track, .capa, .linea").forEach((el) => el.getAnimations().forEach((a) => anims.push({ a: a, k: el.classList.contains("track") ? 1 : 0.5 })));
        animsT = now;
      }
      velCur = lerp(velCur, clamp(vel / 40, 0, 4), 0.08);
      anims.forEach((o) => { try { o.a.playbackRate = 1 + velCur * o.k; } catch (e) { /* noop */ } });
    }
    requestAnimationFrame(tick);
  }
  safe(() => { actualizar(); });
  requestAnimationFrame(tick);
  window.addEventListener("scroll", () => requestAnimationFrame(revelarGeometria), { passive: true });
  window.addEventListener("resize", () => requestAnimationFrame(revelarGeometria));

  /* ---------- Spotlight en tarjetas y tilt de boletos ---------- */
  if (HOVER) {
    $$(".spot").forEach((el) => el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    }));
    if (!RM) {
      $$("[data-tilt]").forEach((el) => {
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          el.style.setProperty("--ry", ((px - 0.5) * 16).toFixed(2) + "deg");
          el.style.setProperty("--rx", (-(py - 0.5) * 16).toFixed(2) + "deg");
          el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
          el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        });
        el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
      });
    }
  }

  /* ---------- Chat que se escribe ---------- */
  safe(() => {
    const el = $("#tecleo");
    if (!el || RM) return;
    const txt = el.textContent;
    let i = 0, dir = 1, espera = 0;
    el.textContent = "";
    setInterval(() => {
      if (espera > 0) { espera--; return; }
      i += dir;
      el.textContent = txt.slice(0, i);
      if (i >= txt.length) { dir = -1; espera = 40; i = txt.length; }
      else if (i <= 0) { dir = 1; espera = 8; }
      if (dir === -1) i = Math.max(0, i - 2);
    }, 55);
  });

  /* ---------- FAQ animado ---------- */
  safe(() => {
    $$(".faq").forEach((d) => {
      const s = $("summary", d);
      s.addEventListener("click", (e) => {
        e.preventDefault();
        if (d.classList.contains("abierto")) {
          d.classList.remove("abierto");
          setTimeout(() => { d.removeAttribute("open"); }, 460);
        } else {
          d.setAttribute("open", "");
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("abierto")));
        }
      });
    });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  safe(() => {
    const form = $("#form");
    if (!form) return;
    const fecha = $("#f-fecha"), hora = $("#f-hora"), nombre = $("#f-nombre");
    const pers = $("#personas");
    let n = 1;
    const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
    fecha.min = hoy;
    const dirActual = () => ($('input[name="ruta"]:checked', form) || { value: "am" }).value;
    function llenarHoras() {
      const d = dirActual();
      hora.innerHTML = "";
      SAL[d].forEach((m) => { const o = document.createElement("option"); o.value = fmtHora(m); o.textContent = fmtHora(m); hora.appendChild(o); });
    }
    llenarHoras();
    $$('input[name="ruta"]', form).forEach((r) => r.addEventListener("change", llenarHoras));
    $("#menos").addEventListener("click", () => { n = Math.max(1, n - 1); pers.textContent = n; });
    $("#mas").addEventListener("click", () => { n = Math.min(20, n + 1); pers.textContent = n; });
    const err = (id, msg) => {
      const e = $('.err[data-for="' + id + '"]');
      if (e) e.textContent = msg;
      const c = $("#" + id).closest(".campo");
      if (c) c.classList.toggle("invalido", !!msg);
    };
    nombre.addEventListener("input", () => err("f-nombre", ""));
    fecha.addEventListener("input", () => err("f-fecha", ""));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!WHATSAPP) return;
      let ok = true;
      const nom = nombre.value.trim();
      if (nom.length < 2) { err("f-nombre", "Escribe tu nombre para que Mónica sepa a quién responder."); ok = false; } else err("f-nombre", "");
      if (!fecha.value || fecha.value < hoy) { err("f-fecha", "Elige una fecha de hoy en adelante."); ok = false; } else err("f-fecha", "");
      if (!ok) { (nom.length < 2 ? nombre : fecha).focus(); return; }
      const d = dirActual();
      const partes = fecha.value.split("-").map(Number);
      const fTxt = new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(Date.UTC(partes[0], partes[1] - 1, partes[2])));
      const com = $("#f-com").value.trim();
      const msg = "Hola Mónica, soy " + nom + ". Quiero reservar " + n + " lugar" + (n > 1 ? "es" : "") + " de " + NOM[d][0] + " a " + NOM[d][1] + " el " + fTxt + " en la salida de las " + hora.value + "." + (com ? " " + com : "");
      const btn = $("#enviar");
      btn.classList.add("cargando");
      setTimeout(() => {
        const w = window.open(waUrl(msg), "_blank", "noopener");
        if (!w) window.location.href = waUrl(msg);
        btn.classList.remove("cargando");
      }, 600);
    });
  });

  /* ---------- Botón flotante: globo ---------- */
  safe(() => {
    const g = $("#wa-globo");
    if (!g || !WHATSAPP) return;
    setTimeout(() => {
      g.classList.add("show");
      setTimeout(() => g.classList.remove("show"), 5000);
    }, 6000);
  });

  /* ---------- Volver arriba ---------- */
  const arriba = $("#arriba");
  if (arriba) arriba.addEventListener("click", () => window.scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" }));
})();
