/* v65: scroll suave mais forte (inércia longa, estilo Lenis) — só roda
   do mouse/trackpad. Botão do meio (autoscroll nativo), barra de rolagem,
   toque e teclado mandam: o smooth cede na hora e sincroniza a posição. */
(() => {
  "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!matchMedia("(pointer: fine)").matches) return;
  const root = document.documentElement;
  root.style.scrollBehavior = "auto";
  const maxY = () => Math.max(0, root.scrollHeight - innerHeight);
  const clamp = y => Math.min(maxY(), Math.max(0, y));
  let target = scrollY, expected = scrollY, raf = 0, tween = 0;
  let autoscroll = false, middleDownAt = 0; // botão do meio: navegador no comando
  const cancelAll = () => {
    if (raf) cancelAnimationFrame(raf);
    if (tween) cancelAnimationFrame(tween);
    raf = tween = 0;
    target = expected = scrollY;
  };
  const step = () => {
    raf = 0;
    const diff = target - scrollY;
    if (Math.abs(diff) < 0.5) { expected = target; scrollTo(0, target); return; }
    expected = scrollY + diff * 0.042; // deslize longo e elegante
    scrollTo(0, expected);
    raf = requestAnimationFrame(step);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(step); };
  addEventListener("wheel", e => {
    if (autoscroll || e.ctrlKey || e.metaKey) return; // autoscroll/zoom nativos
    if (document.body.classList.contains("pw-open")) return; // janela de projetos aberta
    e.preventDefault();
    if (tween) { cancelAnimationFrame(tween); tween = 0; target = scrollY; }
    const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
    target = clamp(target + e.deltaY * unit * 1.24);
    go();
  }, { passive: false });
  /* botão do meio: nunca interceptar; alterna o modo autoscroll */
  addEventListener("mousedown", e => {
    if (e.button === 1) {
      autoscroll = !autoscroll;
      middleDownAt = performance.now();
      cancelAll();
      return;
    }
    if (autoscroll) { autoscroll = false; cancelAll(); }
  }, true);
  /* segurar o botão do meio e arrastar: ao soltar, volta o smooth */
  addEventListener("mouseup", e => {
    if (e.button === 1 && autoscroll && performance.now() - middleDownAt > 350) {
      autoscroll = false; cancelAll();
    }
  }, true);
  addEventListener("keydown", e => {
    if (e.key === "Escape" && autoscroll) { autoscroll = false; cancelAll(); }
  }, true);
  /* rolagem feita por fora (autoscroll, barra, teclado, toque):
     se a posição real fugir do esperado, cede e sincroniza */
  addEventListener("scroll", () => {
    if (autoscroll || (!raf && !tween)) { target = expected = scrollY; return; }
    if (Math.abs(scrollY - expected) > 4) cancelAll();
  }, { passive: true });
  addEventListener("resize", () => { target = clamp(target); }, { passive: true });
  /* âncoras: desliza até a seção e para no lugar exato */
  document.addEventListener("click", e => {
    if (e.button !== 0) return;
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    const el = id && document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    history.pushState(null, "", "#" + id);
    const from = scrollY, to = (id === "topo" || id === "inicio") ? 0 : clamp(el.getBoundingClientRect().top + scrollY);
    target = to;
    if (raf) cancelAnimationFrame(raf), raf = 0;
    if (tween) cancelAnimationFrame(tween);
    const t0 = performance.now(), dur = Math.min(1500, 650 + Math.abs(to - from) * 0.45);
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      expected = from + (to - from) * (1 - Math.pow(1 - p, 4));
      scrollTo(0, expected);
      tween = p < 1 ? requestAnimationFrame(tick) : 0;
      if (!tween) target = expected = scrollY;
    };
    tween = requestAnimationFrame(tick);
  });
})();

/* Rennan Penga — Observatório Azul: sistema de animações próprio */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;

  /* Barra de progresso */
  const bar = document.createElement("div");
  bar.className = "progress-bar";
  document.body.appendChild(bar);

  /* Header v86: transparente com o nome durante o hero; depois dele
     some ao descer e reaparece grafite com o olho ao subir. */
  const header = $(".site-header");
  let lastY = scrollY;
  const showHeader = () => header.classList.remove("header-hidden");
  const hideHeader = () => {
    header.classList.add("header-hidden");
    $$(".nav-has-mega.mega-open").forEach(w => w.classList.remove("mega-open"));
    if (header.contains(document.activeElement)) document.activeElement.blur();
  };
  const heroEl = $(".hero-min");
  /* v119: geometria em cache (recalcula no resize) — ler offsetTop/
     offsetHeight a cada frame travava a rolagem no PC */
  let swapYCache = 0, finalTopCache = 0, finalHeightCache = 0;
  const measureHeader = () => {
    swapYCache = heroEl
      ? heroEl.offsetTop + heroEl.offsetHeight - header.offsetHeight
      : innerHeight * 0.9;
    const fe = document.querySelector(".final-art");
    if (fe) { const r = fe.getBoundingClientRect();
      finalTopCache = r.top + scrollY; finalHeightCache = r.height; }
  };
  measureHeader();
  addEventListener("resize", measureHeader, { passive: true });
  addEventListener("load", measureHeader);
  const headerSwapY = () => swapYCache;
  /* v98: máquina de estados do header, simétrica nos dois sentidos.
     Descendo ou subindo o ciclo é o mesmo: some no início do movimento
     (inversão confirmada com só 16px, igual nos dois sentidos) e
     reaparece ainda rolando após percorrer ~160px no mesmo sentido.
     Correções da assimetria anterior: a inversão não espera mais 90px
     para esconder; velocidade alta num sentido só não força mostrar
     nem entra em modo calmo; esconder adiado pela transição é tentado
     de novo em vez de ser descartado. Modo calmo só para alternância
     rápida de verdade (2 inversões com menos de 500ms entre elas),
     assentando visível sem oscilar. */
  const finalEl = document.querySelector(".final-art");
  let atFooter = false;
  const H = { y: scrollY, dir: 0, travel: 0, extreme: scrollY,
              hidden: false, lastMove: 0, pending: 0,
              shownAt: 0, hiddenAt: 0, calmUntil: 0,
              lastFlip: 0, rapidFlips: 0, wantHide: false };
  const tryHide = now => {
    if (H.hidden) { H.wantHide = false; return; }
    if (now < H.calmUntil) { H.wantHide = false; return; }
    if (now - H.shownAt < 420) { H.wantHide = true; return; }
    H.wantHide = false;
    H.hidden = true; H.hiddenAt = now; hideHeader();
  };
  const forceShow = now => {
    H.wantHide = false;
    if (!H.hidden) return;
    H.hidden = false; H.shownAt = now; showHeader();
  };
  const headerFrame = now => {
    requestAnimationFrame(headerFrame);
    const y = scrollY, swapY = headerSwapY();
    if (finalEl) {
      const frTop = finalTopCache - y;
      const was = atFooter;
      if (!atFooter && frTop < 90) atFooter = true;
      else if (atFooter && frTop > 220) atFooter = false;
      if (atFooter !== was) header.classList.toggle("at-footer", atFooter);
    }
    if (header.classList.contains("scrolled")) {
      if (y < swapY - 24) header.classList.remove("scrolled");
    } else if (y > swapY + 24) header.classList.add("scrolled");
    const menuOpen = document.querySelector(".menu-overlay.open");
    const delta = y - H.y;
    H.y = y;
    if (y <= swapY || menuOpen) {
      H.dir = 0; H.travel = 0; H.extreme = y; H.pending = 0;
      forceShow(now);
      H.lastMove = now;
      return;
    }
    /* reaparece após o percurso, igual nos dois sentidos */
    if (H.hidden && H.travel >= 160 && now - H.hiddenAt >= 300) forceShow(now);
    /* esconder adiado pela transição: tenta de novo, não descarta */
    if (H.wantHide && !H.hidden && H.travel < 140) tryHide(now);
    if (Math.abs(delta) < 0.4) return;
    const idle = now - H.lastMove > 220;
    H.lastMove = now;
    const dir = delta > 0 ? 1 : -1;
    if (H.dir === 0 || idle) {
      /* início de um movimento novo: some e conta o percurso */
      if (H.dir !== 0 && dir !== H.dir) {
        H.rapidFlips = now - H.lastFlip < 500 ? H.rapidFlips + 1 : 0;
        H.lastFlip = now;
        if (H.rapidFlips >= 2) { H.calmUntil = now + 1600; forceShow(now); }
      }
      H.dir = dir; H.travel = Math.abs(delta); H.extreme = y; H.pending = 0;
      tryHide(now);
      return;
    }
    if (dir === H.dir) {
      H.pending = 0;
      H.extreme = dir > 0 ? Math.max(H.extreme, y) : Math.min(H.extreme, y);
      H.travel += Math.abs(delta);
    } else {
      /* sentido contrário: confirma com 16px, igual subindo e descendo */
      H.pending = Math.abs(y - H.extreme);
      if (H.pending >= 16) {
        H.rapidFlips = now - H.lastFlip < 500 ? H.rapidFlips + 1 : 0;
        H.lastFlip = now;
        if (H.rapidFlips >= 2) {
          /* alternando rápido de verdade: assenta visível, sem oscilar */
          H.calmUntil = now + 1600;
          forceShow(now);
        }
        H.dir = dir; H.travel = H.pending; H.pending = 0; H.extreme = y;
        tryHide(now);
      }
    }
  };
  requestAnimationFrame(headerFrame);
  requestAnimationFrame(headerFrame);
  header.addEventListener("focusin", () => forceShow(performance.now()));

  /* Split-text do hero, palavra por palavra */
  const h1 = $(".hero h1");
  if (h1 && !reduced) {
    h1.innerHTML = h1.innerHTML.split("<br>").map(line =>
      line.trim().split(" ").map((w, i) =>
        `<span class="word"><span style="transition-delay:${i * 90}ms">${w}</span></span>`).join(" ")
    ).join("<br>");
    requestAnimationFrame(() => $(".hero").classList.add("in"));
  } else if (h1) $(".hero").classList.add("in");

  /* Reveal com variantes + stagger automático + saída suave */
  const variants = ["from-left", "from-right", "zoom", "tilt"];
  $$(".reveal").forEach((el, i) => {
    if (!el.closest(".hero")) el.classList.add(variants[i % variants.length]);
    el.style.setProperty("--rd", `${(i % 4) * 90}ms`);
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); e.target.classList.remove("out"); }
      
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal").forEach(el => io.observe(el));
  setTimeout(() => $$(".reveal:not(.in)").forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add("in"); }), 1200);

  /* Contadores animados nos KPIs */
  $$(".kpi-row strong").forEach(el => {
    const target = parseInt(el.textContent, 10);
    if (isNaN(target) || reduced) return;
    const suffix = el.textContent.replace(/[0-9]/g, "");
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const t0 = performance.now();
      const tick = t => {
        const p = Math.min((t - t0) / 1200, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }).observe(el);
  });

  /* Parallax: imagens, panoramas, watermark, footer — um rAF só */
  const px = [];
  $$("[data-speed]").forEach(el => px.push({ el, f: +el.dataset.speed / 1000, base: 1.18 }));
  $$(".trajectory-art img, .project-media img, .hero-god").forEach(el =>
    px.push({ el, f: 0.06, base: 1.14 }));
  $$('img[src*="imgs/gravura/"]').forEach(el => {
    if (el.classList.contains("panorama") || el.hasAttribute("data-speed") || el.closest(".final-art") || el.closest(".intro-art")) return;
    if (px.some(p => p.el === el)) return;
    px.push({ el, f: 0.06, base: 1.14 });
  });
  const watermark = $(".faq-watermark");
  /* Divisórias do tema (panorâmicas): parallax pelo object-position,
     a imagem desliza dentro da moldura ao descer a página. */
  /* v46: divisórias + imagem final — translateY forte dentro da moldura */
  const panoramas = $$(".divider .panorama").map(el => ({ el, amp: 0.14 }));
  const finalArt = $(".final-art");
  let ticking = false;
  /* v119: posições (topo/altura no documento) em cache — o parallax
     não lê mais layout de dezenas de elementos a cada rolagem */
  const introEl = document.querySelector(".intro-art");
  let geo = null;
  const measureParallax = () => {
    const pos = el => { if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: r.top + scrollY, height: r.height }; };
    geo = {
      docH: document.documentElement.scrollHeight,
      final: pos(finalArt), intro: pos(introEl),
      px: px.map(o => ({ ...o, ...pos(o.el) })),
      pan: panoramas.map(o => ({ ...o, ...pos(o.el.parentElement) })),
      wm: watermark ? pos(watermark.parentElement) : null
    };
  };
  const parallax = () => {
    ticking = false;
    if (!geo) measureParallax();
    const vh = innerHeight, y = scrollY;
    bar.style.width = (y / Math.max(1, geo.docH - vh) * 100) + "%";
    if (finalArt && geo.final) {
      const travel = Math.max(1, geo.final.height - vh);
      const p = reduced ? 0.5 : Math.max(0, Math.min(1, (y - geo.final.top) / travel));
      finalArt.style.setProperty("--final-p", p.toFixed(4));
      if (introEl && geo.intro) {
        const itravel = Math.max(1, geo.intro.height - vh);
        const ip = reduced ? 0.5 : Math.max(0, Math.min(1, (y - geo.intro.top) / itravel));
        introEl.style.setProperty("--intro-p", ip.toFixed(4));
        introEl.style.setProperty("--intro-e", Math.pow(ip, 1.65).toFixed(4));
      }
    }
    if (reduced) return;
    for (const { el, f, base, top, height } of geo.px) {
      const rel = top - y;
      if (rel + height < -80 || rel > vh + 80) continue;
      const off = (rel + height / 2 - vh / 2) * -f;
      el.style.transform = `translateY(${off.toFixed(1)}px) scale(${base})`;
    }
    for (const { el, amp, top, height } of geo.pan) {
      const rel = top - y;
      if (rel + height < -80 || rel > vh + 80) continue;
      const p = (rel + height / 2 - vh / 2) / (vh / 2 + height / 2); /* -1..1 */
      el.style.setProperty("--py", (-p * height * amp).toFixed(1) + "px");
    }
    if (watermark && geo.wm) {
      watermark.style.transform = `translateX(${((vh - (geo.wm.top - y)) * 0.06).toFixed(1)}px)`;
    }
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });
  addEventListener("resize", () => { geo = null; parallax(); }, { passive: true });
  addEventListener("load", () => { geo = null; parallax(); });
  parallax();

  /* Campo de estrelas no hero + estrela cadente ocasional */
  const hero = $(".hero");
  if (hero && !reduced) {
    const field = document.createElement("div");
    field.className = "starfield";
    for (let i = 0; i < 90; i++) {
      const s = document.createElement("i");
      s.className = "star";
      const size = Math.random() * 2.4 + 0.8;
      s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${size}px;height:${size}px;--d:${2 + Math.random() * 3.5}s;animation-delay:${Math.random() * 3}s`;
      field.appendChild(s);
    }
    hero.prepend(field);
    setInterval(() => {
      if (document.hidden || hero.getBoundingClientRect().bottom < 0) return;
      const sh = document.createElement("i");
      sh.className = "shooting";
      sh.style.cssText = `left:${55 + Math.random() * 40}%;top:${Math.random() * 35}%`;
      field.appendChild(sh);
      setTimeout(() => sh.remove(), 1200);
    }, 5200);
  }

  /* Canvas dither sutil atrás do hero */
  const canvas = $("#ditherCanvas");
  if (canvas && !reduced) {
    const ctx = canvas.getContext("2d");
    let w, h, t = 0;
    const resize = () => { w = canvas.width = canvas.offsetWidth; h = canvas.height = canvas.offsetHeight; };
    resize(); addEventListener("resize", resize);
    (function draw() {
      t += 0.008;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(140,162,255,.5)";
      const gap = 26;
      for (let x = gap; x < w; x += gap)
        for (let y = gap; y < h; y += gap) {
          const d = Math.sin(x * 0.008 + t) + Math.cos(y * 0.01 - t);
          if (d > 0.9) { ctx.beginPath(); ctx.arc(x, y, (d - 0.9) * 2.2, 0, 7); ctx.fill(); }
        }
      if (hero.getBoundingClientRect().bottom > 0 && !document.hidden) requestAnimationFrame(draw);
      else setTimeout(() => requestAnimationFrame(draw), 600);
    })();
  }

  /* Border spotlight: só o trecho da borda perto do mouse acende.
     Intensidade cai conforme o cursor afasta da borda mais próxima
     (encostado = 1, a ~130px para dentro = 0). Também acende ao se
     aproximar por fora, antes de entrar no card/botão. */
  if (!reduced) {
    const glowTargets = [
      ".feature-card", ".project", ".project-media", ".browser-frame",
      ".kpi-row article", ".skill-row", ".trajectory-list article",
      ".trajectory-art", ".command-box", ".cert-row", ".faq-item",
      ".contact-form", ".chips span", ".tags span", ".segmented",
      ".dropdown", ".button", "button", ".skill-table", ".cert-list",
      ".win-window", ".pw-actions a", ".pw-nav button", ".pw-btn",
      ".win-item", ".win-side", ".pw-bar", ".pw-nav", ".mega-item",
      ".mega-inner", ".final-art-frame", ".brand-icon", ".text-link",
      ".menu-links a", ".project-links a", ".win-back a",
      ".site-header .nav-cta", ".pw-window", ".pw-stage", ".win-stage"
    ].join(",");
    let glowRaf = 0, lastMove = null, glowRects = null;
    const glowEls = [...document.querySelectorAll(glowTargets)];
    /* v119: retângulos em coordenadas do documento, em cache —
       sem getBoundingClientRect em dezenas de elementos por movimento */
    const measureGlow = () => {
      glowRects = glowEls.map(el => {
        const r = el.getBoundingClientRect();
        /* header/menu são fixos: posição na tela, não no documento */
        const fixed = !!el.closest(".site-header,.menu-overlay");
        return { el, fixed, left: r.left + scrollX, top: r.top + scrollY,
                 width: r.width, height: r.height };
      });
    };
    addEventListener("resize", () => { glowRects = null; }, { passive: true });
    addEventListener("load", () => { glowRects = null; });
    const applyGlow = () => {
      glowRaf = 0;
      if (!lastMove) return;
      if (!glowRects) measureGlow();
      const x = lastMove.x + scrollX, y = lastMove.y + scrollY;
      glowRects.forEach(({ el, fixed, left, top, width, height }) => {
        if (fixed) { const r = el.getBoundingClientRect();
          left = r.left + scrollX; top = r.top + scrollY;
          width = r.width; height = r.height; }
        if (!width || x < left - 90 || x > left + width + 90 ||
            y < top - 90 || y > top + height + 90) {
          if (el.style.getPropertyValue("--glow-o") !== "0")
            el.style.setProperty("--glow-o", "0");
          return;
        }
        const lx = x - left, ly = y - top;
        /* distância até a borda: negativa fora, positiva dentro */
        const dist = Math.min(lx, ly, width - lx, height - ly);
        const o = Math.max(0, Math.min(1, 1 - Math.abs(dist) / 130));
        el.style.setProperty("--glow-x", lx + "px");
        el.style.setProperty("--glow-y", ly + "px");
        el.style.setProperty("--glow-o", o.toFixed(3));
      });
    };
    addEventListener("pointermove", e => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      lastMove = { x: e.clientX, y: e.clientY };
      if (!glowRaf) glowRaf = requestAnimationFrame(applyGlow);
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => {
      lastMove = null;
      glowEls.forEach(el => el.style.setProperty("--glow-o", "0"));
    });
  }

  /* v112: sem botão magnético — hover discreto, sem deslocar layout */

  /* Tilt 3D suave no mock do dashboard */
  const frame = $(".browser-frame");
  if (frame && fine && !reduced) {
    frame.addEventListener("pointermove", e => {
      const r = frame.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      frame.style.transform = `perspective(1400px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
    });
    frame.addEventListener("pointerleave", () => frame.style.transform = "");
  }


  /* Microinterações: tilt sutil nos cards */
  if (fine && !reduced) $$(".feature-card,.project").forEach(card => {
    card.addEventListener("pointermove", e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = `perspective(1100px) rotateY(${(x * 2.4).toFixed(2)}deg) rotateX(${(-y * 2.4).toFixed(2)}deg)`;
    });
    card.addEventListener("pointerleave", () => card.style.transform = "");
  });

  /* Menu mobile */
  const overlay = $("#menuOverlay"), menuBtn = $("#menuButton");
  const setMenu = open => {
    overlay.classList.toggle("open", open);
    overlay.setAttribute("aria-hidden", !open);
    menuBtn.setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  menuBtn.addEventListener("click", () => setMenu(!overlay.classList.contains("open")));
  $("#menuClose").addEventListener("click", () => setMenu(false));
  $$(".menu-links a").forEach(a => a.addEventListener("click", () => setMenu(false)));
  $$(".menu-group-title").forEach(t =>
    t.addEventListener("click", () => {
      const wasOpen = t.parentElement.classList.contains("open");
      $$(".menu-group.open").forEach(g => g.classList.remove("open"));
      if (!wasOpen) t.parentElement.classList.add("open");
    }));
  addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

  /* Scroll-spy na navegação: a linha acompanha a seção visível */
  const spyIds = ["sobre", "projetos", "habilidades", "trajetoria", "certificados", "contato"];
  const spyLinks = $$(".desktop-nav > a, .nav-item > a, .header-actions a[href^='#']");
  let spyTops = null, spyTicking = false, spyCurrent = null;
  const updateSpy = () => {
    spyTicking = false;
    if (!spyTops) spyTops = spyIds.map(id => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + scrollY : Infinity;
    });
    const mark = scrollY + innerHeight * 0.4;
    let current = "";
    spyIds.forEach((id, i) => { if (spyTops[i] <= mark) current = id; });
    if (current === spyCurrent) return;
    spyCurrent = current;
    spyLinks.forEach(a =>
      a.classList.toggle("active", a.getAttribute("href") === "#" + current));
  };
  addEventListener("scroll", () => {
    if (!spyTicking) { spyTicking = true; requestAnimationFrame(updateSpy); }
  }, { passive: true });
  addEventListener("resize", () => { spyTops = null; updateSpy(); }, { passive: true });
  addEventListener("load", () => { spyTops = null; updateSpy(); });
  updateSpy();

  /* Abas de habilidades */
  const skills = {
    dados: [
      ["Power BI", "Dashboards executivos e de conformidade, com modelagem e indicadores.", 92],
      ["DAX + ETL", "Medidas, tratamento e integração de fontes como SharePoint.", 85],
      ["SQL", "Consultas, limpeza e análise exploratória de dados.", 78],
      ["Python", "Automação e análise no ecossistema do certificado Google.", 68],
      ["Tableau", "Visualização e storytelling com dados.", 70]
    ],
    web: [
      ["HTML + CSS", "Sites responsivos, layout editorial e interfaces acessíveis.", 90],
      ["JavaScript", "Interações, animações e aplicações no navegador — em evolução.", 72],
      ["UI / Produto", "Do catálogo ao checkout: telas pensadas para uso real.", 80]
    ],
    ferramentas: [
      ["GitHub", "Versionamento, portfólio e publicação de projetos.", 86],
      ["SharePoint", "Fonte e organização documental no ambiente corporativo.", 74],
      ["Planilhas", "Organização, limpeza e análise rápida de dados.", 88]
    ]
  };
  const table = $("#skillTable");
  const renderSkills = key => {
    table.innerHTML = skills[key].map(([name, desc, pct], i) =>
      `<div class="skill-row" style="animation-delay:${i * 80}ms"><strong>${name}</strong><p>${desc}</p>
       <span class="skill-bar"><i data-w="${pct}" style="width:${pct}%"></i></span></div>`).join("");
    requestAnimationFrame(() => requestAnimationFrame(() =>
      $$(".skill-bar i", table).forEach(b => b.style.width = b.dataset.w + "%")));
  };
  $$("[data-skill-tab]").forEach(btn => btn.addEventListener("click", () => {
    $$("[data-skill-tab]").forEach(b => { b.classList.toggle("active", b === btn); b.setAttribute("aria-selected", b === btn); });
    renderSkills(btn.dataset.skillTab);
  }));
  renderSkills("dados");

  /* FAQ accordion (um aberto por vez) */
  $$(".faq-item button").forEach(btn => btn.addEventListener("click", () => {
    const item = btn.parentElement, wasOpen = item.classList.contains("open");
    $$(".faq-item").forEach(i => {
      i.classList.remove("open");
      i.querySelector("button span").textContent = "+";
    });
    if (!wasOpen) { item.classList.add("open"); btn.querySelector("span").textContent = "−"; }
  }));

  /* Copiar e-mail com feedback */
  const copyBtn = $("#copyEmail");
  copyBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("#emailCommand").textContent.trim()); }
    catch { /* clipboard indisponível: mantém o texto visível para copiar manual */ }
    const old = copyBtn.textContent;
    copyBtn.textContent = "Copiado ✓";
    setTimeout(() => copyBtn.textContent = old, 2000);
  });

  /* Formulário -> mailto */
  $("#contactForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const subject = encodeURIComponent(`Contato pelo portfólio — ${f.get("nome")}`);
    const body = encodeURIComponent(`${f.get("mensagem")}\n\n— ${f.get("nome")} (${f.get("email")})`);
    $("#formStatus").textContent = "Abrindo seu aplicativo de e-mail…";
    location.href = `mailto:rennanpenga@gmail.com?subject=${subject}&body=${body}`;
  });

  $("#year").textContent = new Date().getFullYear();
})();

/* v62: parallax forte do hero minimalista — fundo bem mais lento que o texto */
(() => {
  const bg = document.querySelector(".hero-min-bg");
  const inner = document.querySelector(".hero-min-inner");
  if (!bg || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    if (y > vh * 1.2) return;
    bg.style.transform = `translateY(${(y * 0.62).toFixed(1)}px)`;
    if (inner) {
      inner.style.transform = `translateY(${(-y * 0.14).toFixed(1)}px)`; /* v98b: título sobe um pouco menos, sem colidir com o nome */
      inner.style.opacity = Math.max(0, 1 - y / (vh * 0.85)).toFixed(3);
    }
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();

/* v72: janela interna de projetos — passar pelos projetos sem sair do site.
   Sites públicos sem bloqueio de incorporação abrem ao vivo em iframe
   preguiçoso; os demais mostram o print grande e os links originais. */
(() => {
  "use strict";
  const cards = [...document.querySelectorAll(".project")];
  if (!cards.length) return;
  const data = cards.map(card => {
    const copy = card.querySelector(".project-copy");
    const img = card.querySelector(".project-media img");
    const links = [...copy.querySelectorAll("a")].map(a => ({ href: a.href, label: a.textContent.trim() }));
    const live = links.find(l => /ver site/i.test(l.label));
    return {
      title: copy.querySelector("h3")?.textContent.trim() || "Projeto",
      kicker: copy.querySelector(".feature-number")?.textContent.trim() || "",
      desc: copy.querySelector("p")?.textContent.trim() || "",
      tags: [...copy.querySelectorAll(".tags span")].map(s => s.textContent.trim()),
      img: img ? { src: img.src, alt: img.alt } : null,
      generated: !img ? card.querySelector(".project-media")?.innerHTML || "" : "",
      links, live: live ? live.href : null
    };
  });
  let idx = 0, backdrop = null, lastFocus = null, showLive = true;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  function render() {
    const p = data[idx];
    backdrop.querySelector(".pw-title").textContent = p.title;
    backdrop.querySelector(".pw-count").textContent = (idx + 1) + " / " + data.length;
    const stage = backdrop.querySelector(".pw-stage");
    stage.innerHTML = "";
    if (p.live && showLive) {
      const loading = el("div", "pw-loading", "Carregando site…");
      const frame = document.createElement("iframe");
      frame.title = p.title + " — visualização ao vivo";
      frame.loading = "lazy";
      frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups");
      frame.addEventListener("load", () => loading.remove());
      frame.src = p.live;
      stage.append(loading, frame);
    } else if (p.img) {
      const img = el("img", "pw-print");
      img.src = p.img.src; img.alt = p.img.alt;
      stage.append(img);
    } else {
      const gen = el("div", "pw-generated project-generated");
      gen.innerHTML = p.generated;
      stage.append(gen);
    }
    const info = backdrop.querySelector(".pw-info");
    info.innerHTML = "";
    info.append(el("span", "feature-number", p.kicker), el("h3", null, p.title), el("p", null, p.desc));
    const tags = el("div", "tags");
    p.tags.forEach(t => tags.append(el("span", null, t)));
    info.append(tags);
    const actions = el("div", "pw-actions");
    p.links.forEach(l => {
      const a = el("a", null, l.label);
      a.href = l.href; a.target = "_blank"; a.rel = "noreferrer";
      actions.append(a);
    });
    info.append(actions);
    backdrop.querySelector(".pw-body").scrollTop = 0;
  }

  function step(dir) {
    idx = (idx + dir + data.length) % data.length;
    showLive = true;
    render();
  }

  function close() {
    if (!backdrop) return;
    backdrop.classList.remove("pw-show");
    document.body.classList.remove("pw-open");
    const node = backdrop; backdrop = null;
    setTimeout(() => node.remove(), 320);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  function open(i) {
    idx = i; showLive = true;
    lastFocus = document.activeElement;
    backdrop = el("div", "pw-backdrop");
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "Janela de projetos");
    const win = el("div", "pw-window");
    const bar = el("div", "pw-bar");
    const dots = el("div", "pw-dots");
    dots.append(el("i"), el("i"), el("i"));
    const prev = el("button", "pw-btn", "←"); prev.type = "button"; prev.setAttribute("aria-label", "Projeto anterior");
    const next = el("button", "pw-btn", "→"); next.type = "button"; next.setAttribute("aria-label", "Próximo projeto");
    const closeBtn = el("button", "pw-btn", "✕"); closeBtn.type = "button"; closeBtn.setAttribute("aria-label", "Fechar janela");
    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    closeBtn.addEventListener("click", close);
    bar.append(dots, el("div", "pw-title"), el("span", "pw-count"), prev, next, closeBtn);
    const body = el("div", "pw-body");
    body.append(el("div", "pw-stage"), el("div", "pw-info"));
    const nav = el("div", "pw-nav");
    const navPrev = el("button", null, "← Anterior"); navPrev.type = "button";
    const navNext = el("button", null, "Próximo →"); navNext.type = "button";
    navPrev.addEventListener("click", () => step(-1));
    navNext.addEventListener("click", () => step(1));
    nav.append(navPrev, navNext);
    win.append(bar, body, nav);
    backdrop.append(win);
    backdrop.addEventListener("click", e => { if (e.target === backdrop) close(); });
    let touchX = null;
    win.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; }, { passive: true });
    win.addEventListener("touchend", e => {
      if (touchX == null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 70) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.body.append(backdrop);
    document.body.classList.add("pw-open");
    render();
    requestAnimationFrame(() => backdrop.classList.add("pw-show"));
    closeBtn.focus({ preventScroll: true });
  }

  cards.forEach((card, i) => {
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "Abrir " + data[i].title + " na janela de projetos");
    card.addEventListener("click", e => {
      if (e.target.closest("a")) return; // links do card continuam normais
      open(i);
    });
    card.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && !e.target.closest("a")) {
        e.preventDefault(); open(i);
      }
    });
  });

  addEventListener("keydown", e => {
    if (!backdrop) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
  });
})();

/* v84: mega menu desktop (hover com tolerância, foco, Esc) +
   itens de habilidade trocam a aba; acordeão mobile único. */
(() => {
  "use strict";
  const wraps = [...document.querySelectorAll(".nav-has-mega")];
  let closeTimer = 0, openTimer = 0, openWrap = null, pendingWrap = null;
  const OPEN_DELAY = 500; // v127: metade do tempo (0,5s) segurando o mouse
  const closeAll = () => {
    clearTimeout(openTimer); pendingWrap = null;
    wraps.forEach(w => w.classList.remove("mega-pending"));
    wraps.forEach(w => w.classList.remove("mega-open"));
    openWrap = null;
  };
  const open = w => {
    clearTimeout(closeTimer); clearTimeout(openTimer); pendingWrap = null;
    wraps.forEach(x => x.classList.remove("mega-pending"));
    const prev = openWrap && openWrap !== w ? openWrap : null;
    if (prev) {
      prev.classList.remove("mega-open");
      // v127: aba já aberta troca na hora, deslizando da categoria
      // anterior para perto da nova (sem carregar de novo).
      const panel = w.querySelector(".mega-panel");
      if (panel) {
        const c = el => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
        panel.style.setProperty("--mega-from", (c(prev) - c(w)) + "px");
        w.classList.add("mega-switch");
        requestAnimationFrame(() => requestAnimationFrame(() =>
          w.classList.remove("mega-switch")));
      }
    }
    w.classList.add("mega-open");
    openWrap = w;
  };
  const scheduleOpen = w => {
    clearTimeout(closeTimer); // painel atual não pisca ao trocar de categoria
    if (openWrap === w) return;
    if (openWrap) { open(w); return; } // v127: já aberta, troca sem carregar
    clearTimeout(openTimer);
    wraps.forEach(x => x.classList.remove("mega-pending"));
    pendingWrap = w;
    void w.offsetWidth; // reinicia a barra de carregamento na nova categoria
    w.classList.add("mega-pending");
    openTimer = setTimeout(() => { if (pendingWrap === w) open(w); }, OPEN_DELAY);
  };
  const scheduleClose = () => {
    clearTimeout(openTimer); pendingWrap = null; // saiu antes do atraso: não abre
    wraps.forEach(w => w.classList.remove("mega-pending"));
    clearTimeout(closeTimer);
    closeTimer = setTimeout(closeAll, 260); // tolerância ao ir do item ao painel
  };
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
    wraps.forEach(w => {
      w.addEventListener("mouseenter", () => scheduleOpen(w));
      w.addEventListener("mouseleave", scheduleClose);
    });
  }
  wraps.forEach(w => {
    w.addEventListener("focusin", () => open(w)); // teclado abre sem atraso
    w.addEventListener("focusout", e => {
      if (!w.contains(e.relatedTarget)) scheduleClose();
    });
  });
  addEventListener("keydown", e => { if (e.key === "Escape") closeAll(); });
  document.addEventListener("click", e => {
    if (!e.target.closest(".nav-has-mega")) closeAll();
    const skill = e.target.closest("[data-mega-skill]");
    if (skill) {
      const tab = document.querySelector(
        `[data-skill-tab="${skill.dataset.megaSkill}"]`);
      if (tab) tab.click();
    }
    if (e.target.closest(".mega-item")) closeAll();
  });
})();


/* v116: filetes das bordas só animam na tela (performance) */
(() => {
  const els = document.querySelectorAll(".project,.feature-card,.skill-table,.cert-list,.command-box,.contact-form,.win-window,.pw-window,.pw-stage,.win-stage");
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("inview")); return; }
  const io = new IntersectionObserver(es => es.forEach(e =>
    e.target.classList.toggle("inview", e.isIntersecting)), { rootMargin: "80px" });
  els.forEach(e => io.observe(e));
})();

/* v120: sem pausa de animações durante a rolagem (pedido dele) */
