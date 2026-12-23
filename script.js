/* ============================================================
   TEMPLATE PORTFÓLIO ROXO — interações
   EDITE AQUI: e-mail de contato e habilidades exibidas.
   ============================================================ */
const CONTACT_EMAIL = "rennanpenga@gmail.com";

const SKILLS = {
  dados: [
    ["Power BI", "DAX · dashboards · análise"],
    ["SQL", "consulta e organização de dados"],
    ["Python", "análise e automação"],
    ["Tableau", "visualização de dados"],
  ],
  web: [
    ["HTML", "estrutura das páginas"],
    ["CSS", "layout, responsividade e animação"],
    ["JavaScript", "interações · em estudo"],
    ["GitHub Pages", "publicação de sites"],
  ],
  ferramentas: [
    ["GitHub", "repositórios e versionamento"],
    ["SharePoint", "fontes e documentos corporativos"],
    ["ETL", "preparação de dados para BI"],
    ["Databricks", "estudos de Lakehouse e Spark"],
  ],
};

const header = document.querySelector(".site-header");
const menuOverlay = document.getElementById("menuOverlay");
const menuButton = document.getElementById("menuButton");
const menuClose = document.getElementById("menuClose");
const themeToggle = document.getElementById("themeToggle");

function updateHeader() {
  header.classList.toggle("compact", window.scrollY > window.innerHeight * 0.72);
}
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

function setMenu(open) {
  menuOverlay.classList.toggle("open", open);
  menuOverlay.setAttribute("aria-hidden", String(!open));
  menuButton.setAttribute("aria-expanded", String(open));
  document.body.style.overflow = open ? "hidden" : "";
}
menuButton.addEventListener("click", () => setMenu(true));
menuClose.addEventListener("click", () => setMenu(false));
menuOverlay.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});
document.querySelectorAll(".menu-group-title").forEach((button) => {
  button.addEventListener("click", () => button.closest(".menu-group").classList.toggle("open"));
});

const savedTheme = localStorage.getItem("portfolio-theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("portfolio-theme", next);
});

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.01, rootMargin: "0px 0px 80px 0px" });
document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

document.querySelectorAll("[data-count]").forEach((element) => {
  const target = Number(element.dataset.count);
  const started = performance.now();
  const duration = 1200;
  function tick(now) {
    const progress = Math.min((now - started) / duration, 1);
    element.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
});

const skillTable = document.getElementById("skillTable");
function renderSkills(area) {
  skillTable.innerHTML = SKILLS[area]
    .map(([name, detail], index) => `
      <div class="skill-row" style="animation-delay:${index * 70}ms">
        <strong>${name}</strong>
        <span><em>0${index + 1}</em> · ${detail}</span>
      </div>`)
    .join("");
}
document.querySelectorAll("[data-skill-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-skill-tab]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    renderSkills(button.dataset.skillTab);
  });
});
renderSkills("dados");

document.querySelectorAll(".faq-item > button").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".faq-item");
    const wasOpen = item.classList.contains("open");
    document.querySelectorAll(".faq-item").forEach((faq) => {
      faq.classList.remove("open");
      faq.querySelector("button span").textContent = "+";
    });
    if (!wasOpen) {
      item.classList.add("open");
      button.querySelector("span").textContent = "−";
    }
  });
});

document.getElementById("copyEmail").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(CONTACT_EMAIL);
    button.textContent = "E-mail copiado ✓";
  } catch {
    button.textContent = CONTACT_EMAIL;
  }
  setTimeout(() => { button.textContent = "Copiar e-mail"; }, 2200);
});

document.getElementById("contactForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const subject = encodeURIComponent(`Contato pelo portfólio — ${data.get("nome")}`);
  const body = encodeURIComponent(`${data.get("mensagem")}\n\n— ${data.get("nome")} (${data.get("email")})`);
  document.getElementById("formStatus").textContent = "Abrindo seu e-mail…";
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
});

document.getElementById("year").textContent = new Date().getFullYear();

/* Fundo dither animado do hero: pontos que respiram em ondas. */
const canvas = document.getElementById("ditherCanvas");
const context = canvas.getContext("2d");
let width = 0;
let height = 0;
let mouseX = 0.5;
let mouseY = 0.35;

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

canvas.parentElement.addEventListener("pointermove", (event) => {
  const rect = canvas.parentElement.getBoundingClientRect();
  mouseX = (event.clientX - rect.left) / rect.width;
  mouseY = (event.clientY - rect.top) / rect.height;
});

function drawDither(time) {
  context.clearRect(0, 0, width, height);
  const gap = width < 640 ? 13 : 16;
  for (let y = gap; y < height; y += gap) {
    for (let x = gap; x < width; x += gap) {
      const nx = x / width;
      const ny = y / height;
      const edge = Math.pow(Math.abs(nx - 0.5) * 2, 2.2) + Math.pow(ny, 2.4);
      const mouseDistance = Math.hypot(nx - mouseX, ny - mouseY);
      const wave = Math.sin(nx * 9 + ny * 5 + time * 0.0011) * 0.5 + 0.5;
      const strength = Math.max(0, edge * 0.72 + wave * 0.22 + Math.max(0, 0.32 - mouseDistance) * 0.8 - 0.18);
      if (strength <= 0.02) continue;
      context.beginPath();
      context.fillStyle = `rgba(255,255,255,${Math.min(strength, 0.78)})`;
      context.arc(x, y, 0.7 + strength * 2.1, 0, Math.PI * 2);
      context.fill();
    }
  }
  requestAnimationFrame(drawDither);
}
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  requestAnimationFrame(drawDither);
} else {
  drawDither(0);
}

/* ============================================================
   Animações enquanto rola a página:
   - entradas alternadas da esquerda/direita com atraso em cascata
   - imagens reveladas com recorte (clip) subindo
   - parallax suave no deus do hero, dashboard, imagens e rodapé
   ============================================================ */
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  document.querySelectorAll(".feature-card, .project").forEach((card, index) => {
    card.classList.add(index % 2 ? "reveal-right" : "reveal-left");
    card.style.transitionDelay = `${(index % 3) * 110}ms`;
  });
  document.querySelectorAll(".feature-card img, .project-media, .panorama, .trajectory-art")
    .forEach((element) => element.classList.add("reveal", "reveal-clip"));
  document.querySelectorAll(".reveal-clip").forEach((element) => revealObserver.observe(element));

  const parallaxItems = [
    { element: document.querySelector(".hero-god"), speed: 0.08, base: "scale(1.08)" },
    { element: document.querySelector(".browser-frame"), speed: -0.045, base: "" },
    { element: document.querySelector(".panorama"), speed: 0.05, base: "" },
    { element: document.querySelector(".trajectory-art img"), speed: 0.07, base: "" },
    { element: document.querySelector(".footer-art span"), speed: -0.06, base: "translateX(-50%)" },
  ].filter((item) => item.element);

  const innerImages = document.querySelectorAll(".feature-card img, .project-media img");
  let ticking = false;

  function updateParallax() {
    const viewportCenter = window.innerHeight / 2;
    parallaxItems.forEach(({ element, speed, base }) => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > window.innerHeight + 100) return;
      const offset = (rect.top + rect.height / 2 - viewportCenter) * speed;
      element.style.transform = `${base} translateY(${offset.toFixed(1)}px)`.trim();
    });
    innerImages.forEach((image) => {
      const rect = image.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const progress = (rect.top + rect.height / 2 - viewportCenter) / window.innerHeight;
      image.style.transform = `scale(1.08) translateY(${(progress * -18).toFixed(1)}px)`;
    });
    ticking = false;
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateParallax);
    }
  }, { passive: true });
  window.addEventListener("resize", updateParallax);
  updateParallax();
})();

/* Segurança: nenhum conteúdo pode ficar preso invisível por animação. */
setTimeout(() => {
  document.querySelectorAll(".reveal:not(.visible)").forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight * 1.5) element.classList.add("visible");
  });
}, 2500);
